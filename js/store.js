const STORAGE_KEY = 'bmwcar_state_v1';

const store = {
  state: null,

  init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        this.state = JSON.parse(saved);
        return;
      } catch (e) {
        console.warn('Resetting corrupted state');
      }
    }
    this.state = {
      cars: [...INITIAL_CARS],
      cart: [],
      orders: [...INITIAL_ORDERS],
      sellRequests: [
        {
          id: 'SELL-201',
          name: 'Hamza Tariq',
          phone: '+92 321 9876543',
          model: '2021 BMW 530i M Sport',
          year: 2021,
          mileage: 31000,
          askingPrice: 54000,
          notes: 'Single owner, dealership maintained, Pearl White.',
          status: 'Pending Review',
          createdAt: '2026-12-15'
        }
      ],
      users: [
        {
          name: 'Zain Raza',
          email: 'demo@bmwcar.com',
          password: 'demo123',
          phone: '+92 300 5551234',
          wishlist: ['bmw-m5']
        }
      ],
      currentUser: null,
      isAdmin: false,
      settings: { ...INITIAL_SETTINGS }
    };
    this.save();
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  },

  formatPrice(num) {
    return '$' + Number(num || 0).toLocaleString('en-US');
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

  placeOrder(details) {
    if (this.state.cart.length === 0) return null;
    const orderId = 'BMW-' + (1000 + this.state.orders.length + 1);
    const total = this.cartTotal();

    // Decrement stock
    this.state.cart.forEach(item => {
      const car = this.state.cars.find(c => c.id === item.id);
      if (car) {
        car.stock = Math.max(0, car.stock - item.qty);
      }
    });

    const newOrder = {
      id: orderId,
      customerEmail: this.state.currentUser ? this.state.currentUser.email : 'guest@bmwcar.com',
      customerName: details.name,
      phone: details.phone,
      address: details.address,
      deliveryType: details.deliveryType,
      paymentMethod: details.paymentMethod,
      items: [...this.state.cart],
      total,
      status: 'Order Placed',
      trackingNote: 'Payment verified. Preparing vehicle inspection & paperwork.',
      createdAt: new Date().toISOString().slice(0, 10)
    };

    this.state.orders.unshift(newOrder);
    this.state.cart = [];
    this.save();
    return newOrder;
  },

  submitSellRequest(req) {
    const newReq = {
      id: 'SELL-' + (200 + this.state.sellRequests.length + 1),
      ...req,
      status: 'Pending Review',
      createdAt: new Date().toISOString().slice(0, 10)
    };
    this.state.sellRequests.unshift(newReq);
    this.save();
    return newReq;
  },

  toggleWishlist(carId) {
    if (!this.state.currentUser) return { ok: false, msg: 'Please login to save cars to wishlist.' };
    const user = this.state.users.find(u => u.email === this.state.currentUser.email);
    if (!user) return { ok: false, msg: 'User not found.' };
    if (!user.wishlist) user.wishlist = [];
    const idx = user.wishlist.indexOf(carId);
    let added = false;
    if (idx >= 0) {
      user.wishlist.splice(idx, 1);
    } else {
      user.wishlist.push(carId);
      added = true;
    }
    this.state.currentUser = user;
    this.save();
    return { ok: true, added };
  }
};
