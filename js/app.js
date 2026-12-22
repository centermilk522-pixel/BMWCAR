const app = {
  selectedPayment: 'Credit/Debit Card',

  async init() {
    await store.init();
    this.bindEvents();
    this.renderCars();
    this.renderCart();
    this.syncAccountNav();
    this.syncWhatsAppLinks();
  },

  bindEvents() {
    ['search-input', 'filter-series', 'filter-condition', 'sort-by'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.renderCars());
      document.getElementById(id).addEventListener('change', () => this.renderCars());
    });

    document.getElementById('btn-reset-filters').onclick = () => {
      document.getElementById('search-input').value = '';
      document.getElementById('filter-series').value = 'all';
      document.getElementById('filter-condition').value = 'all';
      document.getElementById('sort-by').value = 'featured';
      this.renderCars();
    };

    document.getElementById('btn-cart').onclick = () => this.openCart();
    document.getElementById('btn-account').onclick = () => this.openAccountModal();
    document.getElementById('btn-admin').onclick = () => adminUI.open();

    document.getElementById('btn-checkout').onclick = () => {
      if (store.state.cart.length === 0) {
        this.toast('Your cart is empty! Add a BMW first.');
        return;
      }
      this.closeDrawers();
      this.openCheckoutModal();
    };

    document.querySelectorAll('.pay-option').forEach(opt => {
      opt.onclick = () => {
        document.querySelectorAll('.pay-option').forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        this.selectedPayment = opt.dataset.method;
        const isCard = this.selectedPayment === 'Credit/Debit Card';
        document.getElementById('card-fields').style.display = isCard ? 'block' : 'none';
        document.getElementById('alt-payment-info').style.display = isCard ? 'none' : 'block';
      };
    });

    document.getElementById('checkout-form').onsubmit = async (e) => {
      e.preventDefault();
      const order = await store.placeOrder({
        name: document.getElementById('chk-name').value.trim(),
        phone: document.getElementById('chk-phone').value.trim(),
        address: document.getElementById('chk-address').value.trim(),
        deliveryType: document.getElementById('chk-delivery-type').value,
        paymentMethod: this.selectedPayment
      });
      if (order) {
        this.closeModals();
        this.renderCart();
        this.renderCars();
        document.getElementById('track-input').value = order.id;
        await this.trackOrder(order.id);
        this.toast(`Order ${order.id} saved! Check Order & Delivery section.`);
        document.getElementById('track-order').scrollIntoView({ behavior: 'smooth' });
      }
    };

    document.getElementById('sell-form').onsubmit = async (e) => {
      e.preventDefault();
      const req = await store.submitSellRequest({
        name: document.getElementById('sell-name').value.trim(),
        phone: document.getElementById('sell-phone').value.trim(),
        model: document.getElementById('sell-model').value.trim(),
        year: Number(document.getElementById('sell-year').value),
        mileage: Number(document.getElementById('sell-mileage').value),
        askingPrice: Number(document.getElementById('sell-price').value),
        notes: document.getElementById('sell-notes').value.trim()
      });
      e.target.reset();
      this.toast(`Valuation request ${req.id} submitted! Our team will contact you.`);
    };

    document.getElementById('btn-track').onclick = () => {
      const id = document.getElementById('track-input').value.trim().toUpperCase();
      this.trackOrder(id);
    };

    document.querySelectorAll('.modal-backdrop, .drawer-backdrop').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target === el) {
          this.closeModals();
          this.closeDrawers();
        }
      });
    });
  },

  getWhatsAppUrl(message) {
    const num = (store.state.settings.whatsappNumber || '923001234567').replace(/[^0-9]/g, '');
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
  },

  syncWhatsAppLinks() {
    const defaultMsg = 'Assalam-o-Alaikum BMWCAR! Mujhe BMW car ke baare mein maloomat chahiye.';
    const url = this.getWhatsAppUrl(defaultMsg);
    document.getElementById('whatsapp-fab').href = url;
    document.getElementById('whatsapp-direct-link').href = url;
  },

  renderCars() {
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    const series = document.getElementById('filter-series').value;
    const cond = document.getElementById('filter-condition').value;
    const sort = document.getElementById('sort-by').value;

    let list = store.state.cars.filter(c => {
      const matchQ = !q || c.name.toLowerCase().includes(q) || c.series.toLowerCase().includes(q) || c.fuel.toLowerCase().includes(q);
      const matchS = series === 'all' || c.series === series;
      const matchC = cond === 'all' || c.condition === cond;
      return matchQ && matchS && matchC;
    });

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'hp-desc') list.sort((a, b) => b.hp - a.hp);

    document.getElementById('results-count').textContent = `Showing ${list.length} BMW vehicle(s)`;
    document.getElementById('stat-cars').textContent = `${store.state.cars.length}+`;

    const grid = document.getElementById('cars-grid');
    if (list.length === 0) {
      grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;">No BMW models matched your search. Try resetting filters.</div>`;
      return;
    }

    grid.innerHTML = list.map(car => {
      const soldOut = car.stock <= 0;
      const waLink = this.getWhatsAppUrl(`Hi BMWCAR, I am interested in ${car.name} (${store.formatPrice(car.price)}).`);
      return `
        <article class="car-card">
          <div class="car-img-wrap">
            <img src="${car.image}" alt="${car.name}" />
            <div class="car-badges">
              <span class="pill pill-series">${car.series}</span>
              <span class="pill ${soldOut ? 'pill-sold' : (car.condition === 'New' ? 'pill-new' : 'pill-used')}">
                ${soldOut ? 'Sold Out' : car.condition}
              </span>
            </div>
          </div>
          <div class="car-body">
            <h3 class="car-title">${car.name}</h3>
            <div class="car-price">${store.formatPrice(car.price)}</div>
            <div class="car-specs">
              <span>⚡ ${car.hp} HP</span>
              <span>⏱️ 0-100: ${car.acceleration}</span>
              <span>⛽ ${car.fuel}</span>
              <span>📍 ${car.mileage}</span>
            </div>
            <div class="car-actions">
              <button class="btn btn-primary btn-sm" ${soldOut ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}
                onclick="app.addCar('${car.id}')">
                ${soldOut ? 'Out of Stock' : '🛒 Add to Cart'}
              </button>
              <button class="btn btn-ghost btn-sm" onclick="app.openCarModal('${car.id}')">Specs</button>
              <a href="${waLink}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm" title="Chat on WhatsApp">💬</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  },

  addCar(carId) {
    const res = store.addToCart(carId);
    this.toast(res.msg);
    if (res.ok) this.renderCart();
  },

  openCarModal(carId) {
    const car = store.state.cars.find(c => c.id === carId);
    if (!car) return;
    const waLink = this.getWhatsAppUrl(`Hi BMWCAR, please share more details about ${car.name}.`);
    const isSaved = store.state.currentUser?.wishlist?.includes(car.id);

    document.getElementById('car-modal-title').textContent = car.name;
    document.getElementById('car-modal-body').innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;align-items:start;">
        <img src="${car.image}" alt="${car.name}" style="width:100%;border-radius:12px;border:1px solid var(--border-subtle);" />
        <div>
          <div style="font-size:1.7rem;font-weight:800;color:#7eb5ff;margin-bottom:8px;">${store.formatPrice(car.price)}</div>
          <p style="color:var(--text-secondary);margin-bottom:16px;">${car.description}</p>
          <div class="car-specs" style="margin-bottom:18px;">
            <span><strong>Year:</strong> ${car.year}</span>
            <span><strong>Condition:</strong> ${car.condition}</span>
            <span><strong>Horsepower:</strong> ${car.hp} HP</span>
            <span><strong>0-100 km/h:</strong> ${car.acceleration}</span>
            <span><strong>Transmission:</strong> ${car.transmission}</span>
            <span><strong>Stock:</strong> ${car.stock} unit(s)</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button class="btn btn-primary" ${car.stock <= 0 ? 'disabled' : ''} onclick="app.addCar('${car.id}');app.closeModals();">🛒 Add to Cart</button>
            <button class="btn btn-outline" onclick="app.toggleWish('${car.id}')">${isSaved ? '❤️ Saved' : '🤍 Save'}</button>
            <a href="${waLink}" target="_blank" rel="noopener" class="btn btn-whatsapp">💬 WhatsApp</a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('car-modal').classList.add('open');
  },

  async toggleWish(carId) {
    const res = await store.toggleWishlist(carId);
    if (!res.ok) {
      this.toast(res.msg);
      return;
    }
    this.toast(res.added ? 'Saved to your wishlist!' : 'Removed from wishlist.');
    this.openCarModal(carId);
  },

  renderCart() {
    const count = store.state.cart.reduce((s, i) => s + i.qty, 0);
    document.getElementById('cart-count').textContent = count;
    const container = document.getElementById('cart-items');
    const total = store.cartTotal();
    document.getElementById('cart-total').textContent = store.formatPrice(total);

    if (store.state.cart.length === 0) {
      container.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:40px;">Your cart is empty. Browse the BMW showroom to add a vehicle.</p>`;
      return;
    }

    container.innerHTML = store.state.cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div style="flex:1;">
          <strong>${item.name}</strong>
          <div style="color:#7eb5ff;font-weight:700;margin:4px 0;">${store.formatPrice(item.price)} × ${item.qty}</div>
          <button class="btn btn-danger btn-sm" onclick="store.removeFromCart('${item.id}');app.renderCart();">Remove</button>
        </div>
      </div>
    `).join('');
  },

  openCart() {
    this.renderCart();
    document.getElementById('cart-drawer').classList.add('open');
  },

  openCheckoutModal() {
    const total = store.cartTotal();
    document.getElementById('chk-total-btn').textContent = store.formatPrice(total);
    if (store.state.currentUser) {
      document.getElementById('chk-name').value = store.state.currentUser.name || '';
      document.getElementById('chk-phone').value = store.state.currentUser.phone || '';
    }
    document.getElementById('checkout-modal').classList.add('open');
  },

  async trackOrder(orderId) {
    const box = document.getElementById('track-result');
    box.innerHTML = `<p style="color:var(--text-secondary);">Searching order...</p>`;
    const order = await store.findOrder(orderId);
    if (!order) {
      box.innerHTML = `<div style="color:#fca5a5;">Order ID <code>${orderId}</code> not found.</div>`;
      return;
    }

    const steps = ['Order Placed', 'Inspection & Paperwork', 'In Transit', 'Delivered'];
    const currentIdx = steps.indexOf(order.status);

    box.innerHTML = `
      <div style="padding:14px;background:var(--bg-primary);border:1px solid var(--border-subtle);border-radius:10px;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <strong>Order ${order.id} — ${order.customerName}</strong>
          <span style="color:#7eb5ff;font-weight:700;">${store.formatPrice(order.total)}</span>
        </div>
        <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:4px;">
          ${order.deliveryType} • ${order.address} • Paid via ${order.paymentMethod}
        </div>
        <div style="font-size:0.84rem;color:#93c5fd;margin-top:6px;">ℹ️ ${order.trackingNote}</div>
        <div class="timeline">
          ${steps.map((s, idx) => {
            const cls = idx < currentIdx ? 'done' : (idx === currentIdx ? 'active' : '');
            return `<div class="timeline-step ${cls}"><div class="step-dot"></div><span>${s}</span></div>`;
          }).join('')}
        </div>
      </div>
    `;
  },

  syncAccountNav() {
    const label = document.getElementById('nav-account-label');
    label.textContent = store.state.currentUser ? store.state.currentUser.name.split(' ')[0] : 'Account';
  },

  async openAccountModal() {
    const body = document.getElementById('account-modal-body');
    const user = store.state.currentUser;

    if (!user) {
      body.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;">
          <form id="login-form" style="display:flex;flex-direction:column;gap:12px;">
            <h4>Customer Login</h4>
            <input type="email" id="log-email" class="input" placeholder="Email (demo@bmwcar.com)" required />
            <input type="password" id="log-pass" class="input" placeholder="Password (demo123)" required />
            <button type="submit" class="btn btn-primary">Login</button>
            <button type="button" class="btn btn-ghost" onclick="app.demoCustomerLogin()">⚡ 1-Click Demo Customer</button>
          </form>
          <form id="reg-form" style="display:flex;flex-direction:column;gap:12px;">
            <h4>Create Account</h4>
            <input type="text" id="reg-name" class="input" placeholder="Full Name" required />
            <input type="email" id="reg-email" class="input" placeholder="Email Address" required />
            <input type="tel" id="reg-phone" class="input" placeholder="WhatsApp / Phone" required />
            <input type="password" id="reg-pass" class="input" placeholder="Password" required />
            <button type="submit" class="btn btn-outline">Register</button>
          </form>
        </div>
      `;

      document.getElementById('login-form').onsubmit = async (e) => {
        e.preventDefault();
        const email = document.getElementById('log-email').value.trim().toLowerCase();
        const password = document.getElementById('log-pass').value;
        try {
          const res = await store.api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'login', email, password }) });
          store.state.currentUser = res.user;
        } catch (err) {
          if (store.dbConnected) return this.toast(err.message);
          const found = store.state.users.find(u => u.email.toLowerCase() === email && u.password === password);
          if (!found) return this.toast('Invalid email or password!');
          store.state.currentUser = found;
        }
        store.save();
        this.syncAccountNav();
        this.openAccountModal();
        this.toast(`Welcome back, ${store.state.currentUser.name}!`);
      };

      document.getElementById('reg-form').onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim().toLowerCase();
        const phone = document.getElementById('reg-phone').value.trim();
        const password = document.getElementById('reg-pass').value;
        try {
          const res = await store.api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'register', name, email, phone, password }) });
          store.state.currentUser = res.user;
        } catch (err) {
          if (store.dbConnected) return this.toast(err.message);
          if (store.state.users.some(u => u.email.toLowerCase() === email)) {
            return this.toast('Account with this email already exists!');
          }
          const newUser = { name, email, phone, password, wishlist: [] };
          store.state.users.push(newUser);
          store.state.currentUser = newUser;
        }
        store.save();
        this.syncAccountNav();
        this.openAccountModal();
        this.toast('Account created & logged in!');
      };
    } else {
      const myOrders = await store.getCustomerOrders(user.email);
      const wishCars = store.state.cars.filter(c => (user.wishlist || []).includes(c.id));

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
          <div>
            <h3>${user.name}</h3>
            <p style="color:var(--text-secondary);font-size:0.9rem;">${user.email} • ${user.phone}</p>
          </div>
          <button class="btn btn-danger btn-sm" onclick="app.logoutCustomer()">Logout</button>
        </div>

        <h4 style="margin-bottom:10px;">My Orders (${myOrders.length})</h4>
        ${myOrders.length ? myOrders.map(o => `
          <div style="padding:12px;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <strong>${o.id}</strong> — ${store.formatPrice(o.total)}
              <div style="font-size:0.82rem;color:var(--text-secondary);">${o.status} • ${o.deliveryType}</div>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="app.closeModals();document.getElementById('track-input').value='${o.id}';app.trackOrder('${o.id}');document.getElementById('track-order').scrollIntoView({behavior:'smooth'});">Track</button>
          </div>
        `).join('') : '<p style="color:var(--text-muted);margin-bottom:16px;">No orders placed yet.</p>'}

        <h4 style="margin:18px 0 10px;">Saved Wishlist (${wishCars.length})</h4>
        ${wishCars.length ? wishCars.map(c => `
          <div style="padding:10px;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
            <span><strong>${c.name}</strong> — ${store.formatPrice(c.price)}</span>
            <button class="btn btn-primary btn-sm" onclick="app.addCar('${c.id}')">Add to Cart</button>
          </div>
        `).join('') : '<p style="color:var(--text-muted);">No saved BMWs yet.</p>'}
      `;
    }

    document.getElementById('account-modal').classList.add('open');
  },

  demoCustomerLogin() {
    store.state.currentUser = store.state.users[0];
    store.save();
    this.syncAccountNav();
    this.openAccountModal();
    this.toast('Logged in as Zain Raza (Demo Customer)');
  },

  logoutCustomer() {
    store.state.currentUser = null;
    store.save();
    this.syncAccountNav();
    this.openAccountModal();
    this.toast('Logged out.');
  },

  closeModals() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  },

  closeDrawers() {
    document.querySelectorAll('.drawer-backdrop').forEach(d => d.classList.remove('open'));
  },

  toast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }
};

window.addEventListener('DOMContentLoaded', () => app.init());
