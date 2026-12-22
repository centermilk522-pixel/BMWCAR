const { connectToDatabase, sendJson, readBody } = require('./_db');

const DEFAULT_SETTINGS = {
  key: 'store_settings',
  whatsappNumber: '923001234567',
  dealershipName: 'BMWCAR Flagship Showroom',
  dealershipAddress: 'Main Boulevard, Gulberg III, Lahore'
};

module.exports = async (req, res) => {
  try {
    const { db } = await connectToDatabase();
    const col = db.collection('settings');

    if (req.method === 'GET') {
      let settings = await col.findOne({ key: 'store_settings' }, { projection: { _id: 0 } });
      if (!settings) {
        await col.insertOne(DEFAULT_SETTINGS);
        settings = DEFAULT_SETTINGS;
      }
      return sendJson(res, 200, { ok: true, settings });
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const update = {
        key: 'store_settings',
        whatsappNumber: (body.whatsappNumber || '923001234567').trim(),
        dealershipName: (body.dealershipName || 'BMWCAR Flagship Showroom').trim(),
        dealershipAddress: (body.dealershipAddress || '').trim()
      };
      await col.updateOne({ key: 'store_settings' }, { $set: update }, { upsert: true });
      return sendJson(res, 200, { ok: true, settings: update });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
