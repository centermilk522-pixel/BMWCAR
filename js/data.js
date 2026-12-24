const INITIAL_CARS = [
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
  }
];

const INITIAL_ORDERS = [
  {
    id: 'BMW-1001',
    customerEmail: 'demo@bmwcar.com',
    customerName: 'Zain Raza',
    phone: '+92 300 5551234',
    address: 'DHA Phase 6, Lahore',
    deliveryType: 'Home Flatbed Delivery',
    paymentMethod: 'Credit/Debit Card',
    items: [{ id: 'bmw-m4', name: '2025 BMW M4 Competition', price: 45000000, qty: 1, image: 'assets/images/bmw-m4.jpg' }],
    total: 45000000,
    status: 'In Transit',
    trackingNote: 'Loaded on enclosed flatbed carrier — ETA tomorrow 2:00 PM',
    createdAt: '2026-12-14'
  }
];

const INITIAL_SETTINGS = {
  whatsappNumber: '923001234567',
  dealershipName: 'BMWCAR Flagship Showroom',
  dealershipAddress: 'Main Boulevard, Gulberg III, Lahore'
};
