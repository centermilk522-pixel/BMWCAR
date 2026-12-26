const STORAGE_KEY = 'bmwcar_state_v3';

const store = {
  state: null,
  dbConnected: false,
  lastDbError: '',

  async api(path, options = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch (e) {
      throw new Error(`Non-JSON response (${res.status})`);
    }
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `API error (${res.status})`);
    }
    this.lastDbError = '';
    return data;
  },

  async init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    let local = null;
    if (saved) {
      try { local = JSON.parse(saved); } catch (e) { /* ignore */ }
    }

    this.state = local || {
      cars: [...INITIAL_CARS],
      cart: [],
      orders: [...INITIAL_ORDERS],
      sellRequests: [],
      users: [{ name: 'Zain Raza', email: 'demo@bmwcar.com', password: 'demo123', phone: '+92 300 5551234', wishlist: ['bmw-m5'] }],
      currentUser: null,
      isAdmin: false,
      settings: { ...INITIAL_SETTINGS }
    };

    try {
      const [carsRes, settingsRes] = await Promise.all([
        this.api('/api/cars'),
        this.api('/api/settings')
      ]);
      this.state.cars = carsRes.cars;
      if (settingsRes.settings) this.state.settings = settingsRes.settings;
      this.dbConnected = true;
      this.save();
    } catch (err) {
      console.warn('MongoDB API unavailable, using local fallback:', err.message);
      this.dbConnected = false;
      this.lastDbError = err.message;
      this.save();
    }
  },

  async loadAdminData() {
    try {
      const [ordersRes, sellRes, carsRes] = await Promise.all([
        this.api('/api/orders'),
        this.api('/api/sell'),
        this.api('/api/cars')
      ]);
      this.state.orders = ordersRes.orders;
      this.state.sellRequests = sellRes.requests;
      this.state.cars = carsRes.cars;
      this.dbConnected = true;
      this.save();
    } catch (err) {
      console.warn('Admin sync fallback:', err.message);
      this.dbConnected = false;
      this.lastDbError = err.message;
    }
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  },

  formatPrice(num) {
    return 'PKR ' + Number(num || 0).toLocaleString('en-US');
  },

  addToCart(carId) {
    const car = this.state.cars.find(c => c.id === carId);
    if (!car || car.stock <= 0) return { ok: false, msg: 'Car is out of stock!' };

    const existing = this.state.cart.find(item => item.id === carId);
    if (existing) {
      if (existing.qty >= car.stock) {
        return { ok: false, msg: `Only ${car.stock} unit(s) available.` };
      }
      existing.qty += 1;
    } else {
      this.state.cart.push({
        id: car.id,
        name: car.name,
        price: car.price,
        image: car.image,
        qty: 1
      });
    }
    this.save();
    return { ok: true, msg: `${car.name} added to cart!` };
  },

  removeFromCart(carId) {
    this.state.cart = this.state.cart.filter(i => i.id !== carId);
    this.save();
  },

  cartTotal() {
    return this.state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  },

  async placeOrder(details) {
    if (this.state.cart.length === 0) return null;
    const total = this.cartTotal();
    const payload = {
      customerEmail: this.state.currentUser ? this.state.currentUser.email : 'guest@bmwcar.com',
      customerName: details.name,
      phone: details.phone,
      address: details.address,
      deliveryType: details.deliveryType,
      paymentMethod: details.paymentMethod,
      items: [...this.state.cart],
      total
    };

    try {
      const res = await this.api('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      this.state.orders.unshift(res.order);
      // Sync updated stock locally
      payload.items.forEach(item => {
        const car = this.state.cars.find(c => c.id === item.id);
        if (car) car.stock = Math.max(0, car.stock - item.qty);
      });
      this.state.cart = [];
      this.dbConnected = true;
      this.save();
      return res.order;
    } catch (err) {
      this.dbConnected = false;
      this.lastDbError = err.message;
      // Local fallback
      const orderId = 'BMW-' + (1000 + this.state.orders.length + 1);
      const newOrder = {
        id: orderId,
        ...payload,
        status: 'Order Placed',
        trackingNote: 'Payment verified. Preparing vehicle inspection & paperwork.',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      this.state.cart.forEach(item => {
        const car = this.state.cars.find(c => c.id === item.id);
        if (car) car.stock = Math.max(0, car.stock - item.qty);
      });
      this.state.orders.unshift(newOrder);
      this.state.cart = [];
      this.save();
      return newOrder;
    }
  },

  async findOrder(orderId) {
    try {
      const res = await this.api(`/api/orders?id=${encodeURIComponent(orderId)}`);
      return res.order;
    } catch (err) {
      return this.state.orders.find(o => o.id.toUpperCase() === orderId.toUpperCase()) || null;
    }
  },

  async getCustomerOrders(email) {
    try {
      const res = await this.api(`/api/orders?email=${encodeURIComponent(email)}`);
      return res.orders;
    } catch (err) {
      return this.state.orders.filter(o => o.customerEmail.toLowerCase() === email.toLowerCase());
    }
  },

  async submitSellRequest(req) {
    try {
      const res = await this.api('/api/sell', {
        method: 'POST',
        body: JSON.stringify(req)
      });
      this.state.sellRequests.unshift(res.request);
      this.save();
      return res.request;
    } catch (err) {
      const newReq = {
        id: 'SELL-' + (200 + this.state.sellRequests.length + 1),
        ...req,
        status: 'Pending Review',
        createdAt: new Date().toISOString().slice(0, 10)
      };
      this.state.sellRequests.unshift(newReq);
      this.save();
      return newReq;
    }
  },

  async toggleWishlist(carId) {
    if (!this.state.currentUser) return { ok: false, msg: 'Please login to save cars to wishlist.' };
    try {
      const res = await this.api('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'wishlist', email: this.state.currentUser.email, carId })
      });
      this.state.currentUser.wishlist = res.wishlist;
      this.save();
      return { ok: true, added: res.added };
    } catch (err) {
      const user = this.state.users.find(u => u.email === this.state.currentUser.email) || this.state.currentUser;
      if (!user.wishlist) user.wishlist = [];
      const idx = user.wishlist.indexOf(carId);
      let added = false;
      if (idx >= 0) user.wishlist.splice(idx, 1);
      else { user.wishlist.push(carId); added = true; }
      this.state.currentUser = user;
      this.save();
      return { ok: true, added };
    }
  }
};
