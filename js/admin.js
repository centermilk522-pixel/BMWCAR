const adminUI = {
  activeTab: 'overview',

  async open() {
    document.getElementById('admin-modal').classList.add('open');
    if (store.state.isAdmin) {
      await store.loadAdminData();
    }
    this.render();
  },

  render() {
    const body = document.getElementById('admin-modal-body');
    if (!store.state.isAdmin) {
      body.innerHTML = `
        <div style="max-width:420px;margin:16px auto;text-align:center;">
          <h3 style="margin-bottom:8px;">Admin Dashboard Login</h3>
          <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px;">
            Manage BMW inventory, customer orders, delivery status, and trade-in requests.
          </p>
          <form id="admin-login-form" style="display:flex;flex-direction:column;gap:12px;text-align:left;">
            <div class="form-group">
              <label>Admin PIN / Password</label>
              <input type="password" id="admin-pin" class="input" placeholder="Enter PIN (default: admin123)" required />
            </div>
            <button type="submit" class="btn btn-primary">Unlock Admin Dashboard</button>
            <button type="button" class="btn btn-ghost" onclick="adminUI.demoLogin()">⚡ 1-Click Demo Admin Login</button>
          </form>
        </div>
      `;
      document.getElementById('admin-login-form').onsubmit = async (e) => {
        e.preventDefault();
        const pin = document.getElementById('admin-pin').value.trim();
        let ok = false;
        try {
          await store.api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'admin-login', pin }) });
          ok = true;
        } catch (err) {
          if (!store.dbConnected && pin === 'admin123') ok = true;
        }
        if (ok) {
          store.state.isAdmin = true;
          store.save();
          await store.loadAdminData();
          this.render();
        } else {
          app.toast('Invalid Admin PIN! Default: admin123');
        }
      };
      return;
    }

    const totalRevenue = store.state.orders.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalCars = store.state.cars.reduce((s, c) => s + Number(c.stock || 0), 0);
    const pendingSell = store.state.sellRequests.filter(r => r.status === 'Pending Review').length;
    const dbBadge = store.dbConnected
      ? '<span class="pill pill-new">● MongoDB Atlas Connected</span>'
      : '<span class="pill pill-used">● Local Fallback Mode</span>';
    const dbErrorBanner = (!store.dbConnected && store.lastDbError)
      ? `<div style="padding:10px 14px;margin-bottom:14px;border-radius:8px;background:rgba(234,179,8,0.12);border:1px solid rgba(234,179,8,0.35);color:#fde047;font-size:0.85rem;">
           <strong>Database Notice:</strong> ${store.lastDbError}. (Orders abhi browser localStorage mein save ho rahe hain. Vercel par <code>MONGODB_URI</code> set karein aur MongoDB Atlas mein <code>0.0.0.0/0</code> allow karein.)
         </div>`
      : '';

    body.innerHTML = `
      ${dbErrorBanner}
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div class="tabs" style="margin-bottom:0;border-bottom:none;">
          <button class="tab-btn ${this.activeTab === 'overview' ? 'active' : ''}" onclick="adminUI.setTab('overview')">Overview</button>
          <button class="tab-btn ${this.activeTab === 'orders' ? 'active' : ''}" onclick="adminUI.setTab('orders')">Orders &amp; Delivery (${store.state.orders.length})</button>
          <button class="tab-btn ${this.activeTab === 'inventory' ? 'active' : ''}" onclick="adminUI.setTab('inventory')">Inventory (${store.state.cars.length})</button>
          <button class="tab-btn ${this.activeTab === 'sell' ? 'active' : ''}" onclick="adminUI.setTab('sell')">Purchase Requests (${store.state.sellRequests.length})</button>
          <button class="tab-btn ${this.activeTab === 'settings' ? 'active' : ''}" onclick="adminUI.setTab('settings')">Settings</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${dbBadge}
          <button class="btn btn-ghost btn-sm" onclick="adminUI.refresh()">🔄 Refresh</button>
          <button class="btn btn-danger btn-sm" onclick="adminUI.logout()">Logout</button>
        </div>
      </div>
      <hr style="border:none;border-top:1px solid var(--border-subtle);margin-bottom:20px;" />
      <div id="admin-tab-content"></div>
    `;

    const content = document.getElementById('admin-tab-content');
    if (this.activeTab === 'overview') {
      content.innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><span>Total Revenue</span><strong>${store.formatPrice(totalRevenue)}</strong></div>
          <div class="kpi-card"><span>Total Orders</span><strong>${store.state.orders.length}</strong></div>
          <div class="kpi-card"><span>Cars in Stock</span><strong>${totalCars}</strong></div>
          <div class="kpi-card"><span>Pending Trade-Ins</span><strong>${pendingSell}</strong></div>
        </div>
        <h4 style="margin-bottom:10px;">Recent Incoming Orders</h4>
        ${this.renderOrdersTable(store.state.orders.slice(0, 8))}
      `;
    } else if (this.activeTab === 'inventory') {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h4>Manage BMW Inventory</h4>
          <button class="btn btn-primary btn-sm" onclick="adminUI.toggleAddCar()">+ Add New BMW</button>
        </div>
        <div id="add-car-box" style="display:none;background:var(--bg-card);padding:16px;border-radius:10px;border:1px solid var(--border-subtle);margin-bottom:16px;">
          <form id="admin-add-car-form" class="form-grid">
            <div class="form-group"><label>Model Name</label><input class="input" id="ac-name" required placeholder="2025 BMW M3 Touring" /></div>
            <div class="form-group"><label>Series</label>
              <select class="select" id="ac-series">
                <option value="M Series">M Series</option>
                <option value="X Series">X Series</option>
                <option value="i Series">i Series</option>
                <option value="Sedan">Sedan</option>
              </select>
            </div>
            <div class="form-group"><label>Condition</label>
              <select class="select" id="ac-cond"><option value="New">New</option><option value="Pre-Owned">Pre-Owned</option></select>
            </div>
            <div class="form-group"><label>Price (PKR)</label><input type="number" class="input" id="ac-price" required value="35000000" /></div>
            <div class="form-group"><label>Horsepower (HP)</label><input type="number" class="input" id="ac-hp" required value="503" /></div>
            <div class="form-group"><label>Stock Qty</label><input type="number" class="input" id="ac-stock" required value="1" min="0" /></div>
            <div class="form-group full"><label>Image</label>
              <select class="select" id="ac-img">
                <option value="assets/images/bmw-m4.jpg">BMW M4 Competition</option>
                <option value="assets/images/bmw-m3.jpg">BMW M3 Green</option>
                <option value="assets/images/bmw-m5.jpg">BMW M5 Black Sedan</option>
                <option value="assets/images/bmw-x5m.jpg">BMW X5 M SUV</option>
                <option value="assets/images/bmw-x7.jpg">BMW X7 Blue SUV</option>
                <option value="assets/images/bmw-z4.jpg">BMW Z4 Red Roadster</option>
                <option value="assets/images/bmw-i7.jpg">BMW i7 Electric Luxury</option>
                <option value="assets/images/bmw-i8.jpg">BMW i8 Hybrid Supercar</option>
              </select>
            </div>
            <div class="form-group full"><button type="submit" class="btn btn-primary btn-sm">Save Car to Showroom</button></div>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Model</th><th>Series</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
            <tbody>
              ${store.state.cars.map(c => `
                <tr>
                  <td><strong>${c.name}</strong><br><small style="color:var(--text-muted)">${c.condition} • ${c.hp} HP</small></td>
                  <td>${c.series}</td>
                  <td>${store.formatPrice(c.price)}</td>
                  <td>
                    <input type="number" min="0" value="${c.stock}" style="width:64px;" class="input"
                      onchange="adminUI.updateStock('${c.id}', this.value)" />
                  </td>
                  <td><button class="btn btn-danger btn-sm" onclick="adminUI.deleteCar('${c.id}')">Delete</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      const addForm = document.getElementById('admin-add-car-form');
      if (addForm) {
        addForm.onsubmit = async (e) => {
          e.preventDefault();
          const newCar = {
            id: 'bmw-' + Date.now(),
            name: document.getElementById('ac-name').value.trim(),
            series: document.getElementById('ac-series').value,
            condition: document.getElementById('ac-cond').value,
            price: Number(document.getElementById('ac-price').value),
            year: 2025,
            hp: Number(document.getElementById('ac-hp').value),
            acceleration: '3.6s',
            transmission: '8-Speed M Steptronic',
            fuel: 'Petrol',
            mileage: '0 km',
            stock: Number(document.getElementById('ac-stock').value),
            image: document.getElementById('ac-img').value,
            description: 'Added via BMWCAR Admin Dashboard.'
          };
          try {
            await store.api('/api/cars', { method: 'POST', body: JSON.stringify(newCar) });
          } catch (err) { /* fallback */ }
          store.state.cars.unshift(newCar);
          store.save();
          app.renderCars();
          app.toast('New BMW added to showroom!');
          this.render();
        };
      }
    } else if (this.activeTab === 'orders') {
      content.innerHTML = this.renderOrdersTable(store.state.orders);
    } else if (this.activeTab === 'sell') {
      content.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Seller</th><th>BMW Model</th><th>Asking Price</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${store.state.sellRequests.length ? store.state.sellRequests.map(r => `
                <tr>
                  <td><code>${r.id}</code></td>
                  <td>${r.name}<br><small style="color:var(--text-muted)">${r.phone}</small></td>
                  <td>${r.model} (${r.year})<br><small style="color:var(--text-muted)">${Number(r.mileage).toLocaleString()} km</small></td>
                  <td>${store.formatPrice(r.askingPrice)}</td>
                  <td><strong>${r.status}</strong></td>
                  <td style="display:flex;gap:6px;">
                    <button class="btn btn-primary btn-sm" onclick="adminUI.updateSellStatus('${r.id}','Approved')">Approve</button>
                    <button class="btn btn-danger btn-sm" onclick="adminUI.updateSellStatus('${r.id}','Rejected')">Reject</button>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="6" style="color:var(--text-muted);">No purchase requests yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    } else if (this.activeTab === 'settings') {
      content.innerHTML = `
        <form id="admin-settings-form" class="form-grid" style="max-width:540px;">
          <div class="form-group full">
            <label>WhatsApp Number (with country code, no +)</label>
            <input class="input" id="set-wa" value="${store.state.settings.whatsappNumber}" required />
          </div>
          <div class="form-group full">
            <label>Dealership Name</label>
            <input class="input" id="set-name" value="${store.state.settings.dealershipName}" required />
          </div>
          <div class="form-group full">
            <label>Dealership Address</label>
            <input class="input" id="set-addr" value="${store.state.settings.dealershipAddress}" required />
          </div>
          <div class="form-group full">
            <button type="submit" class="btn btn-primary">Save Settings</button>
          </div>
        </form>
      `;
      document.getElementById('admin-settings-form').onsubmit = async (e) => {
        e.preventDefault();
        const updated = {
          whatsappNumber: document.getElementById('set-wa').value.trim(),
          dealershipName: document.getElementById('set-name').value.trim(),
          dealershipAddress: document.getElementById('set-addr').value.trim()
        };
        try {
          await store.api('/api/settings', { method: 'PUT', body: JSON.stringify(updated) });
        } catch (err) { /* fallback */ }
        store.state.settings = updated;
        store.save();
        app.syncWhatsAppLinks();
        app.toast('Settings updated!');
      };
    }
  },

  renderOrdersTable(orders) {
    if (!orders.length) return '<p style="color:var(--text-muted);">No orders yet.</p>';
    const statuses = ['Order Placed', 'Inspection & Paperwork', 'In Transit', 'Delivered'];
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Delivery</th><th>Status</th></tr></thead>
          <tbody>
            ${orders.map(o => `
              <tr>
                <td><code>${o.id}</code><br><small style="color:var(--text-muted)">${o.createdAt}</small></td>
                <td>${o.customerName}<br><small style="color:var(--text-muted)">${o.phone}</small></td>
                <td><small>${(o.items || []).map(i => `${i.name} (×${i.qty})`).join(', ')}</small></td>
                <td><strong>${store.formatPrice(o.total)}</strong><br><small style="color:var(--text-muted)">${o.paymentMethod}</small></td>
                <td>${o.deliveryType}<br><small style="color:var(--text-muted)">${o.address}</small></td>
                <td>
                  <select class="select" style="min-width:170px;" onchange="adminUI.updateOrderStatus('${o.id}', this.value)">
                    ${statuses.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  async demoLogin() {
    store.state.isAdmin = true;
    store.save();
    await store.loadAdminData();
    this.render();
  },

  async refresh() {
    await store.loadAdminData();
    this.render();
    app.toast('Synced latest orders & data!');
  },

  logout() {
    store.state.isAdmin = false;
    store.save();
    this.render();
  },

  setTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  toggleAddCar() {
    const box = document.getElementById('add-car-box');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
  },

  async updateStock(carId, val) {
    const stock = Math.max(0, Number(val) || 0);
    try {
      await store.api('/api/cars', { method: 'PATCH', body: JSON.stringify({ id: carId, stock }) });
    } catch (err) { /* fallback */ }
    const car = store.state.cars.find(c => c.id === carId);
    if (car) {
      car.stock = stock;
      store.save();
      app.renderCars();
      app.toast('Stock updated!');
    }
  },

  async deleteCar(carId) {
    try {
      await store.api(`/api/cars?id=${encodeURIComponent(carId)}`, { method: 'DELETE' });
    } catch (err) { /* fallback */ }
    store.state.cars = store.state.cars.filter(c => c.id !== carId);
    store.save();
    app.renderCars();
    this.render();
    app.toast('Car removed from inventory.');
  },

  async updateOrderStatus(orderId, status) {
    try {
      await store.api('/api/orders', { method: 'PATCH', body: JSON.stringify({ id: orderId, status }) });
    } catch (err) { /* fallback */ }
    const order = store.state.orders.find(o => o.id === orderId);
    if (order) {
      order.status = status;
      const notes = {
        'Order Placed': 'Payment verified. Preparing vehicle inspection & paperwork.',
        'Inspection & Paperwork': '150-point BMW inspection & registration transfer in progress.',
        'In Transit': 'Loaded on enclosed flatbed carrier — out for delivery.',
        'Delivered': 'Vehicle handed over to customer. Enjoy your BMW!'
      };
      order.trackingNote = notes[status] || order.trackingNote;
      store.save();
      app.toast(`Order ${orderId} updated to "${status}"`);
    }
  },

  async updateSellStatus(reqId, status) {
    try {
      await store.api('/api/sell', { method: 'PATCH', body: JSON.stringify({ id: reqId, status }) });
    } catch (err) { /* fallback */ }
    const req = store.state.sellRequests.find(r => r.id === reqId);
    if (req) {
      req.status = status;
      store.save();
      this.render();
      app.toast(`Trade-in ${reqId} marked as ${status}`);
    }
  }
};
