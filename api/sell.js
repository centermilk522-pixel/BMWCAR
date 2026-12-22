const { connectToDatabase, sendJson, readBody } = require('./_db');

module.exports = async (req, res) => {
  try {
    const { db } = await connectToDatabase();
    const col = db.collection('sell_requests');

    if (req.method === 'GET') {
      const requests = await col.find({}, { projection: { _id: 0 } }).sort({ createdTimestamp: -1 }).toArray();
      return sendJson(res, 200, { ok: true, requests });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const count = await col.countDocuments();
      const request = {
        id: 'SELL-' + (201 + count),
        name: body.name,
        phone: body.phone,
        model: body.model,
        year: Number(body.year),
        mileage: Number(body.mileage),
        askingPrice: Number(body.askingPrice),
        notes: body.notes || '',
        status: 'Pending Review',
        createdAt: new Date().toISOString().slice(0, 10),
        createdTimestamp: Date.now()
      };
      await col.insertOne(request);
      return sendJson(res, 201, { ok: true, request });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      if (!body.id || !body.status) {
        return sendJson(res, 400, { ok: false, error: 'Request id and status are required' });
      }
      await col.updateOne({ id: body.id }, { $set: { status: body.status } });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
