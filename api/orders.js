const { connectToDatabase, sendJson, readBody } = require('./_db');

module.exports = async (req, res) => {
  try {
    const { db } = await connectToDatabase();
    const ordersCol = db.collection('orders');
    const carsCol = db.collection('cars');

    if (req.method === 'GET') {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const id = url.searchParams.get('id');
      const email = url.searchParams.get('email');

      if (id) {
        const order = await ordersCol.findOne(
          { id: { $regex: new RegExp(`^${id}$`, 'i') } },
          { projection: { _id: 0 } }
        );
        if (!order) return sendJson(res, 404, { ok: false, error: 'Order not found' });
        return sendJson(res, 200, { ok: true, order });
      }

      const query = email ? { customerEmail: email.toLowerCase() } : {};
      const orders = await ordersCol.find(query, { projection: { _id: 0 } }).sort({ createdTimestamp: -1 }).toArray();
      return sendJson(res, 200, { ok: true, orders });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      if (!body.items || !body.items.length) {
        return sendJson(res, 400, { ok: false, error: 'Cart is empty' });
      }

      const count = await ordersCol.countDocuments();
      const orderId = 'BMW-' + (1001 + count);

      // Decrement stock in MongoDB
      for (const item of body.items) {
        const car = await carsCol.findOne({ id: item.id });
        if (car) {
          const newStock = Math.max(0, (car.stock || 0) - (item.qty || 1));
          await carsCol.updateOne({ id: item.id }, { $set: { stock: newStock } });
        }
      }

      const order = {
        id: orderId,
        customerEmail: (body.customerEmail || 'guest@bmwcar.com').toLowerCase(),
        customerName: body.customerName || 'Guest Customer',
        phone: body.phone || '',
        address: body.address || '',
        deliveryType: body.deliveryType || 'Home Flatbed Delivery',
        paymentMethod: body.paymentMethod || 'Credit/Debit Card',
        items: body.items,
        total: Number(body.total) || 0,
        status: 'Order Placed',
        trackingNote: 'Payment verified. Preparing vehicle inspection & paperwork.',
        createdAt: new Date().toISOString().slice(0, 10),
        createdTimestamp: Date.now()
      };

      await ordersCol.insertOne(order);
      return sendJson(res, 201, { ok: true, order });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      if (!body.id || !body.status) {
        return sendJson(res, 400, { ok: false, error: 'Order id and status are required' });
      }

      const notes = {
        'Order Placed': 'Payment verified. Preparing vehicle inspection & paperwork.',
        'Inspection & Paperwork': '150-point BMW inspection & registration transfer in progress.',
        'In Transit': 'Loaded on enclosed flatbed carrier — out for delivery.',
        'Delivered': 'Vehicle handed over to customer. Enjoy your BMW!'
      };

      await ordersCol.updateOne(
        { id: body.id },
        {
          $set: {
            status: body.status,
            trackingNote: body.trackingNote || notes[body.status] || 'Order status updated.'
          }
        }
      );

      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
