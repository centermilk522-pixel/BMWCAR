const { connectToDatabase, sendJson, readBody } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const { db } = await connectToDatabase();
    const usersCol = db.collection('users');
    const body = await readBody(req);

    if (body.action === 'admin-login') {
      const expected = process.env.ADMIN_PIN || 'admin123';
      if (body.pin === expected) {
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 401, { ok: false, error: 'Invalid Admin PIN' });
    }

    if (body.action === 'register') {
      const email = (body.email || '').trim().toLowerCase();
      if (!email || !body.password || !body.name) {
        return sendJson(res, 400, { ok: false, error: 'Name, email, and password required' });
      }
      const existing = await usersCol.findOne({ email });
      if (existing) {
        return sendJson(res, 409, { ok: false, error: 'Account with this email already exists' });
      }
      const user = {
        name: body.name.trim(),
        email,
        phone: (body.phone || '').trim(),
        password: body.password,
        wishlist: [],
        createdAt: new Date().toISOString().slice(0, 10)
      };
      await usersCol.insertOne(user);
      const { password, _id, ...safeUser } = user;
      return sendJson(res, 201, { ok: true, user: safeUser });
    }

    if (body.action === 'login') {
      const email = (body.email || '').trim().toLowerCase();
      const user = await usersCol.findOne({ email, password: body.password });
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Invalid email or password' });
      }
      const { password, _id, ...safeUser } = user;
      return sendJson(res, 200, { ok: true, user: safeUser });
    }

    if (body.action === 'wishlist') {
      const email = (body.email || '').trim().toLowerCase();
      const user = await usersCol.findOne({ email });
      if (!user) return sendJson(res, 404, { ok: false, error: 'User not found' });
      const wishlist = user.wishlist || [];
      const idx = wishlist.indexOf(body.carId);
      let added = false;
      if (idx >= 0) wishlist.splice(idx, 1);
      else {
        wishlist.push(body.carId);
        added = true;
      }
      await usersCol.updateOne({ email }, { $set: { wishlist } });
      return sendJson(res, 200, { ok: true, added, wishlist });
    }

    return sendJson(res, 400, { ok: false, error: 'Unknown action' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
