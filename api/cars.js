const { connectToDatabase, sendJson, readBody } = require('./_db');

const DEFAULT_CARS = [
  {
    id: 'bmw-m4',
    name: '2025 BMW M4 Competition',
    series: 'M Series',
    condition: 'New',
    price: 45000000,
    year: 2025,
    hp: 503,
    acceleration: '3.5s',
    transmission: '8-Speed M Steptronic',
    fuel: 'Petrol',
    mileage: '0 km',
    stock: 2,
    image: 'assets/images/bmw-m4.jpg',
    description: 'TwinPower Turbo inline-6 engine with M xDrive all-wheel drive, carbon bucket seats, and track-ready precision.'
  },
  {
    id: 'bmw-m5',
    name: '2024 BMW M5 CS',
    series: 'M Series',
    condition: 'Pre-Owned',
    price: 68000000,
    year: 2024,
    hp: 627,
    acceleration: '3.0s',
    transmission: '8-Speed M Steptronic',
    fuel: 'Petrol',
    mileage: '4,200 km',
    stock: 1,
    image: 'assets/images/bmw-m5.jpg',
    description: 'The fastest production BMW sedan ever built. Lightweight carbon fiber hood, gold-bronze forged wheels, and V8 power.'
  },
  {
    id: 'bmw-x5m',
    name: '2025 BMW X5 M Competition',
    series: 'X Series',
    condition: 'New',
    price: 65000000,
    year: 2025,
    hp: 617,
    acceleration: '3.8s',
    transmission: '8-Speed M Steptronic',
    fuel: 'Mild-Hybrid V8',
    mileage: '0 km',
    stock: 3,
    image: 'assets/images/bmw-x5m.jpg',
    description: 'Commanding luxury SUV with 4.4L V8 TwinTurbo performance, panoramic sky lounge, and Bowers & Wilkins audio.'
  },
  {
    id: 'bmw-i7',
    name: '2025 BMW i7 xDrive60',
    series: 'i Series',
    condition: 'New',
    price: 62000000,
    year: 2025,
    hp: 536,
    acceleration: '4.5s',
    transmission: 'Single-Speed Direct',
    fuel: 'All-Electric',
    mileage: '0 km',
    stock: 2,
    image: 'assets/images/bmw-i7.jpg',
    description: 'Flagship all-electric luxury sedan featuring 31-inch BMW Theatre Screen, executive lounge seating, and 510 km range.'
  },
  {
    id: 'bmw-330i',
    name: '2023 BMW 330i M Sport',
    series: 'Sedan',
    condition: 'Pre-Owned',
    price: 24500000,
    year: 2023,
    hp: 255,
    acceleration: '5.6s',
    transmission: '8-Speed Sport Auto',
    fuel: 'Petrol',
    mileage: '18,500 km',
    stock: 2,
    image: 'assets/images/bmw-m4.jpg',
    description: 'Certified Pre-Owned sport sedan with full service history, curved iDrive 8 display, and M Aerodynamics package.'
  },
  {
    id: 'bmw-ix',
    name: '2024 BMW iX M60',
    series: 'i Series',
    condition: 'Pre-Owned',
    price: 49000000,
    year: 2024,
    hp: 610,
    acceleration: '3.6s',
    transmission: 'Dual-Motor AWD',
    fuel: 'All-Electric',
    mileage: '6,800 km',
    stock: 1,
    image: 'assets/images/bmw-x5m.jpg',
    description: 'High-performance electric SAV with Shy Tech interior, electrochromic panoramic roof, and rapid DC charging.'
  },
  {
    id: 'bmw-m3',
    name: '2025 BMW M3 Competition',
    series: 'M Series',
    condition: 'New',
    price: 43500000,
    year: 2025,
    hp: 503,
    acceleration: '3.4s',
    transmission: '8-Speed M Steptronic',
    fuel: 'Petrol',
    mileage: '0 km',
    stock: 2,
    image: 'assets/images/bmw-m3.jpg',
    description: 'Isle of Man Green Metallic M3 Competition Sedan with M Carbon exterior package and drift analyzer.'
  },
  {
    id: 'bmw-x7',
    name: '2025 BMW X7 M60i',
    series: 'X Series',
    condition: 'New',
    price: 74000000,
    year: 2025,
    hp: 523,
    acceleration: '4.5s',
    transmission: '8-Speed Sport Auto',
    fuel: 'Mild-Hybrid V8',
    mileage: '0 km',
    stock: 2,
    image: 'assets/images/bmw-x7.jpg',
    description: 'Tanzanite Blue 7-seater flagship luxury SUV with crystal headlights, air suspension, and executive captain chairs.'
  },
  {
    id: 'bmw-z4',
    name: '2024 BMW Z4 M40i Roadster',
    series: 'M Series',
    condition: 'Pre-Owned',
    price: 34500000,
    year: 2024,
    hp: 382,
    acceleration: '3.9s',
    transmission: '8-Speed Steptronic',
    fuel: 'Petrol',
    mileage: '3,100 km',
    stock: 1,
    image: 'assets/images/bmw-z4.jpg',
    description: 'San Francisco Red open-top roadster with inline-6 turbo power, M Sport differential, and Vernasca leather.'
  },
  {
    id: 'bmw-i8',
    name: '2023 BMW i8 Roadster',
    series: 'i Series',
    condition: 'Pre-Owned',
    price: 54000000,
    year: 2023,
    hp: 369,
    acceleration: '4.4s',
    transmission: '6-Speed Automatic',
    fuel: 'Plug-in Hybrid',
    mileage: '7,400 km',
    stock: 1,
    image: 'assets/images/bmw-i8.jpg',
    description: 'Iconic butterfly-door plug-in hybrid supercar with carbon-fiber reinforced chassis and laser headlights.'
  }
];

module.exports = async (req, res) => {
  try {
    const { db } = await connectToDatabase();
    const col = db.collection('cars');

    if (req.method === 'GET') {
      const count = await col.countDocuments();
      if (count === 0) {
        await col.insertMany(DEFAULT_CARS);
      } else {
        // Auto-migrate legacy USD prices & ensure all default models exist
        for (const def of DEFAULT_CARS) {
          await col.updateOne({ id: def.id, price: { $lt: 1000000 } }, { $set: { price: def.price } });
          const exists = await col.findOne({ id: def.id }, { projection: { _id: 1 } });
          if (!exists) await col.insertOne(def);
        }
      }
      const cars = await col.find({}, { projection: { _id: 0 } }).sort({ year: -1 }).toArray();
      return sendJson(res, 200, { ok: true, cars });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const car = {
        id: body.id || 'bmw-' + Date.now(),
        name: body.name,
        series: body.series || 'M Series',
        condition: body.condition || 'New',
        price: Number(body.price) || 0,
        year: Number(body.year) || 2025,
        hp: Number(body.hp) || 400,
        acceleration: body.acceleration || '3.8s',
        transmission: body.transmission || '8-Speed M Steptronic',
        fuel: body.fuel || 'Petrol',
        mileage: body.mileage || '0 km',
        stock: Math.max(0, Number(body.stock) || 1),
        image: body.image || 'assets/images/bmw-m4.jpg',
        description: body.description || 'Added via BMWCAR Admin Dashboard.'
      };
      await col.insertOne(car);
      return sendJson(res, 201, { ok: true, car });
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);
      if (!body.id) return sendJson(res, 400, { ok: false, error: 'Car id is required' });
      const update = {};
      if (body.stock !== undefined) update.stock = Math.max(0, Number(body.stock));
      if (body.price !== undefined) update.price = Number(body.price);
      await col.updateOne({ id: body.id }, { $set: update });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const id = url.searchParams.get('id');
      if (!id) return sendJson(res, 400, { ok: false, error: 'Car id is required' });
      await col.deleteOne({ id });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
