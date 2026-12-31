/* api.js —— API 桩层（签名即未来真实接口；内部返回 mock，不连接任何后端）
   约定：所有接口 async，返回 { code: 0, data, message }；带 delay() 模拟网络延迟，便于呈现 loading 态。
   数据可变：A.db 为当前库（首次取自 mock.js 的 DB，之后持久化于 localStorage）。 */
(function () {
  const A = window.A = window.A || {};
  const KEY = 'ysop_db_v1', SESSION_KEY = 'ysop_session_v1';
  const delay = (ms) => new Promise(r => setTimeout(r, ms));
  const ok = (data) => ({ code: 0, data, message: 'ok' });
  const fail = (message, code = 1) => ({ code, data: null, message });
  const clone = o => JSON.parse(JSON.stringify(o));

  let storageOK = true;
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { storageOK = false; }
  A.storageOK = storageOK;

  function loadDB() {
    if (storageOK) { try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d && d.version === DB.version) return d; } } catch (e) { } }
    return clone(DB);
  }
  A.db = loadDB();
  A.saveDB = function () { if (!storageOK) return; try { localStorage.setItem(KEY, JSON.stringify(A.db)); } catch (e) { } };
  A.resetDB = function () { try { localStorage.removeItem(KEY); } catch (e) { } A.db = clone(DB); };

  A.session = {
    get() { if (!storageOK) return A.__memSession || null; try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } },
    set(user) { const s = { user, token: 'mock-token-' + Date.now(), loginAt: Date.now() }; if (storageOK) { try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { } } else A.__memSession = s; return s; },
    clear() { if (storageOK) { try { localStorage.removeItem(SESSION_KEY); } catch (e) { } } A.__memSession = null; }
  };

  const paginate = (list, page = 1, pageSize = 10) => ({ list: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize });
  const kw = (s) => String(s || '').toLowerCase();
  const nextId = (arr, prefix, pad = 4) => `${prefix}${String((arr.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1)).padStart(pad, '0')}`;

  const api = A.api = {
    /* ---------- 认证 ---------- */
    /** POST /api/auth/login  body: {username, password}  → {user, token} */
    async login({ username, password }) {
      await delay(700);
      // TODO: replace with fetch('/api/auth/login', {method:'POST', body: JSON.stringify({username, password})})
      if (username === 'admin' && password === '123456') return ok({ user: clone(A.db.user), token: 'mock-token-' + Date.now() });
      return fail('用户名或密码错误，演示账号：admin / 123456');
    },
    /** POST /api/auth/logout → {} */
    async logout() { await delay(200); return ok({}); },

    /* ---------- 看板 ---------- */
    /** GET /api/dashboard → dashboard 对象 */
    async fetchDashboard() { await delay(400); return ok(clone(A.db.dashboard)); },
    /** GET /api/notices → Notice[] */
    async fetchNotices() { await delay(200); return ok(clone(A.db.notices)); },
    /** PUT /api/notices/read-all → {} */
    async markNoticesRead() { await delay(200); A.db.notices.forEach(n => n.read = true); A.saveDB(); return ok({}); },

    /* ---------- 商品 ---------- */
    /** GET /api/products?keyword&categoryId&status&page&pageSize&sort → {list,total,page,pageSize} */
    async fetchProducts({ page = 1, pageSize = 10, keyword = '', categoryId = '', status = '', sort = '' } = {}) {
      await delay(400);
      let list = A.db.products.slice();
      if (keyword) list = list.filter(p => kw(p.name + p.sn).includes(kw(keyword)));
      if (categoryId) list = list.filter(p => p.categoryId === categoryId || p.categoryId.startsWith(categoryId + '-'));
      if (status) list = list.filter(p => p.status === status);
      if (sort === 'sales') list.sort((a, b) => b.sales - a.sales);
      if (sort === 'price') list.sort((a, b) => b.price - a.price);
      if (sort === 'stock') list.sort((a, b) => a.stock - b.stock);
      return ok(paginate(list, page, pageSize));
    },
    /** GET /api/products/:id → {product, stats} */
    async fetchProduct(id) { await delay(350); const p = A.db.products.find(x => x.id === Number(id)); if (!p) return fail('商品不存在'); return ok({ product: clone(p), stats: { views: p.sales * 23, conversion: 4.2, cartRate: 11.8, refundRate: 1.6 } }); },
    /** POST /api/products  body: Product  → Product */
    async saveProduct(data) {
      await delay(500);
      const list = A.db.products;
      if (data.id) { const idx = list.findIndex(p => p.id === Number(data.id)); if (idx < 0) return fail('商品不存在'); list[idx] = Object.assign({}, list[idx], data); A.saveDB(); return ok(clone(list[idx])); }
      const id = Math.max(0, ...list.map(p => p.id)) + 1;
      const cat = A.db.categories.flatMap(c => [c, ...c.children]).find(c => c.id === data.categoryId);
      const product = Object.assign({ id, sn: `SP-2026-${String(id).padStart(4, '0')}`, categoryName: cat ? (cat.children ? cat.name : (A.db.categories.find(c => c.id === cat.id.split('-')[0]) || {}).name) : '', subCategoryName: cat && !cat.children ? cat.name : '', sales: 0, cover: { from: '#4f7cf0', to: '#6f98ff', label: (data.name || '').slice(0, 2) }, weight: 500, createdAt: new Date().toISOString().slice(0, 19).replace('T', ' '), skus: [{ id: `sku-${id}-1`, spec: data.spec || '默认规格', price: Number(data.price) || 0, stock: Number(data.stock) || 0, sales: 0 }] }, data);
      list.unshift(product); A.saveDB(); return ok(clone(product));
    },
    /** PUT /api/products/:id/status  body: {status} → {} */
    async updateProductStatus(id, status) { await delay(300); const p = A.db.products.find(x => x.id === Number(id)); if (p) { p.status = status; A.saveDB(); } return ok({}); },
    /** DELETE /api/products  body: {ids:number[]} → {deleted:number} */
    async deleteProducts(ids) { await delay(400); const before = A.db.products.length; A.db.products = A.db.products.filter(p => !ids.includes(p.id)); A.saveDB(); return ok({ deleted: before - A.db.products.length }); },

    /* ---------- 分类 ---------- */
    /** GET /api/categories → Category[]（树） */
    async fetchCategories() { await delay(300); return ok(clone(A.db.categories)); },
    /** POST /api/categories  body: {id?, parentId?, name, icon, sort, status} → {} */
    async saveCategory(data) {
      await delay(400);
      if (data.parentId) {
        const parent = A.db.categories.find(c => c.id === data.parentId); if (!parent) return fail('父分类不存在');
        if (data.id) { const c = parent.children.find(x => x.id === data.id); Object.assign(c, { name: data.name, icon: data.icon, sort: data.sort, status: data.status }); }
        else { const n = Math.max(0, ...parent.children.map(c => Number(String(c.id).split('-').pop()) || 0)) + 1; parent.children.push({ id: `${parent.id}-${n}`, name: data.name, icon: data.icon || 'tag', sort: data.sort || parent.children.length + 1, status: data.status ?? 1, productCount: 0 }); }
      } else if (data.id) {
        const c = A.db.categories.find(x => x.id === data.id); if (c) Object.assign(c, { name: data.name, icon: data.icon, sort: data.sort, status: data.status });
      } else {
        const n = A.db.categories.length + 1;
        A.db.categories.push({ id: `c${n}`, name: data.name, icon: data.icon || 'tag', sort: data.sort || n, status: data.status ?? 1, children: [] });
      }
      A.db.categories.sort((a, b) => a.sort - b.sort); A.saveDB(); return ok({});
    },
    /** PUT /api/categories/:id/toggle body:{status} → {} */
    async toggleCategory(id, status) { await delay(250); const c = A.db.categories.flatMap(c => [c, ...c.children]).find(c => c.id === id); if (c) { c.status = status ? 1 : 0; A.saveDB(); } return ok({}); },
    /** DELETE /api/categories/:id → {} */
    async deleteCategory(id) { await delay(300); A.db.categories.forEach(c => { c.children = c.children.filter(s => s.id !== id); }); A.db.categories = A.db.categories.filter(c => c.id !== id); A.saveDB(); return ok({}); },

    /* ---------- 订单 ---------- */
    /** GET /api/orders?status&keyword&memberId&dateFrom&dateTo&page&pageSize → {list,total,page,pageSize,counts:{status:count}} */
    async fetchOrders({ page = 1, pageSize = 10, status = 'all', keyword = '', dateFrom = '', dateTo = '', sort = '' } = {}) {
      await delay(450);
      let list = A.db.orders.slice();
      const counts = { all: list.length }; Object.keys(A.db.dict.orderStatus).forEach(k => counts[k] = list.filter(o => o.status === k).length);
      if (status && status !== 'all') list = list.filter(o => o.status === status);
      if (keyword) list = list.filter(o => kw(o.id + o.memberName + o.address.name).includes(kw(keyword)));
      if (dateFrom) list = list.filter(o => o.createdAt >= dateFrom);
      if (dateTo) list = list.filter(o => o.createdAt.slice(0, 10) <= dateTo);
      if (sort === 'amount') list.sort((a, b) => b.payAmount - a.payAmount);
      list.sort((a, b) => (sort ? 0 : b.createdAt.localeCompare(a.createdAt)));
      return ok(Object.assign(paginate(list, page, pageSize), { counts }));
    },
    /** GET /api/orders/:id → Order */
    async fetchOrder(id) { await delay(350); const o = A.db.orders.find(x => x.id === id); return o ? ok(clone(o)) : fail('订单不存在'); },
    /** POST /api/orders/:id/ship  body:{company, no} → Order */
    async shipOrder(id, { company, no }) {
      await delay(600);
      const o = A.db.orders.find(x => x.id === id); if (!o) return fail('订单不存在');
      if (o.status !== 'pending_ship') return fail('仅「待发货」状态的订单可以发货');
      o.status = 'shipped';
      o.logistics = { company, code: (A.db.logisticsCompanies.find(c => c.name === company) || {}).code || '', no, traces: [{ time: now(), text: `${company} 已揽收快件，揽件员：王师傅` }] };
      if (!A.db.shipments.some(s => s.orderId === id)) A.db.shipments.unshift({ id: nextId(A.db.shipments, 'SH'), orderId: id, company, no, status: 'pickup', updatedAt: now(), traces: o.logistics.traces, receiver: o.address.name, phone: o.address.phone });
      A.db.dashboard.pendingShip = A.db.orders.filter(x => x.status === 'pending_ship').length; A.saveDB(); return ok(clone(o));
    },
    /** POST /api/orders/batch-ship body:{ids:string[], company} → {shipped:number} */
    async batchShip(ids, { company }) { await delay(800); let n = 0; for (const id of ids) { const r = await api.shipOrder(id, { company, no: `${(A.db.logisticsCompanies.find(c => c.name === company) || {}).code || 'SF'}${Math.floor(Math.random() * 1e12)}` }); if (r.code === 0) n++; } return ok({ shipped: n }); },
    /** POST /api/orders/:id/close → Order */
    async closeOrder(id) { await delay(400); const o = A.db.orders.find(x => x.id === id); if (!o) return fail('订单不存在'); if (o.status !== 'pending_pay') return fail('仅「待付款」状态的订单可以关闭'); o.status = 'closed'; A.saveDB(); return ok(clone(o)); },
    /** PUT /api/orders/:id/remark body:{remark} → {} */
    async updateOrderRemark(id, remark) { await delay(300); const o = A.db.orders.find(x => x.id === id); if (o) { o.remark = remark; A.saveDB(); } return ok({}); },

    /* ---------- 售后 ---------- */
    /** GET /api/after-sales?type&status&keyword&page&pageSize → {list,total,page,pageSize,counts} */
    async fetchAfterSales({ page = 1, pageSize = 10, type = 'all', status = 'all', keyword = '' } = {}) {
      await delay(400);
      let list = A.db.afterSales.slice();
      const counts = { all: list.length }; Object.keys(A.db.dict.afterSaleStatus).forEach(k => counts[k] = list.filter(a => a.status === k).length);
      if (status !== 'all') list = list.filter(a => a.status === status);
      if (type !== 'all') list = list.filter(a => a.type === type);
      if (keyword) list = list.filter(a => kw(a.id + a.orderId + a.productName + a.memberName).includes(kw(keyword)));
      return ok(Object.assign(paginate(list, page, pageSize), { counts }));
    },
    /** GET /api/after-sales/:id → AfterSale */
    async fetchAfterSale(id) { await delay(300); const a = A.db.afterSales.find(x => x.id === id); return a ? ok(clone(a)) : fail('记录不存在'); },
    /** POST /api/after-sales/:id/process body:{action:'approve'|'reject', note} → AfterSale */
    async processAfterSale(id, { action, note }) { await delay(500); const a = A.db.afterSales.find(x => x.id === id); if (!a) return fail('记录不存在'); a.status = action === 'approve' ? 'approved' : 'rejected'; a.note = note || a.note; A.db.dashboard.pendingAfterSale = A.db.afterSales.filter(x => x.status === 'pending').length; A.saveDB(); return ok(clone(a)); },

    /* ---------- 库存 ---------- */
    /** GET /api/inventory/stocks?warehouseId&keyword&alertOnly → {list, stats:{totalQty, skuCount, alertCount, warehouseCount}} */
    async fetchStocks({ warehouseId = '', keyword = '', alertOnly = false } = {}) {
      await delay(400);
      let list = A.db.stocks.slice();
      if (warehouseId) list = list.filter(s => s.warehouseId === warehouseId);
      if (keyword) list = list.filter(s => kw(s.productName + s.spec).includes(kw(keyword)));
      if (alertOnly) list = list.filter(s => s.qty <= s.alertQty);
      const all = A.db.stocks;
      return ok({ list: clone(list), stats: { totalQty: all.reduce((s, x) => s + x.qty, 0), skuCount: all.length, alertCount: all.filter(x => x.qty <= x.alertQty).length, warehouseCount: A.db.warehouses.length } });
    },
    /** GET /api/inventory/flows?type&page&pageSize → {list,total,page,pageSize} */
    async fetchStockFlows({ page = 1, pageSize = 10, type = 'all' } = {}) { await delay(350); let list = A.db.stockFlows.slice().sort((a, b) => b.time.localeCompare(a.time)); if (type !== 'all') list = list.filter(f => f.type === type); return ok(paginate(list, page, pageSize)); },
    /** POST /api/inventory/adjust body:{productId, warehouseId, type:'in'|'out', qty, remark} → Stock */
    async adjustStock({ productId, warehouseId, type, qty, remark }) {
      await delay(500);
      qty = Number(qty);
      const p = A.db.products.find(x => x.id === Number(productId));
      if (!p) return fail('商品不存在');
      let s = A.db.stocks.find(x => x.productId === Number(productId) && x.warehouseId === warehouseId);
      if (!s) { s = { skuId: p.skus[0].id, productId: p.id, productName: p.name, spec: p.skus[0].spec, warehouseId, qty: 0, locked: 0, alertQty: 50, image: p.cover }; A.db.stocks.push(s); }
      if (type === 'out' && s.qty < qty) return fail(`库存不足，当前可用 ${s.qty} 件`);
      s.qty += type === 'in' ? qty : -qty;
      A.db.stockFlows.unshift({ id: nextId(A.db.stockFlows, 'FL'), time: now(), type, productName: p.name, spec: s.spec, qty, operator: A.db.user.name, warehouseId, remark: remark || (type === 'in' ? '手动入库' : '手动出库') });
      const total = A.db.stocks.filter(x => x.productId === p.id).reduce((t, x) => t + x.qty, 0); p.stock = total; if (total === 0 && p.status === 'on') p.status = 'out'; else if (total > 0 && p.status === 'out') p.status = 'on';
      A.saveDB(); return ok(clone(s));
    },
    /** PUT /api/inventory/alert-qty body:{qty} → {} */
    async setAlertQty(qty) { await delay(250); A.db.stocks.forEach(s => s.alertQty = Number(qty)); A.db.settings.notify.stockAlertQty = Number(qty); A.saveDB(); return ok({}); },

    /* ---------- 物流 ---------- */
    /** GET /api/logistics → {companies, templates} */
    async fetchLogistics() { await delay(300); return ok({ companies: clone(A.db.logisticsCompanies), templates: clone(A.db.freightTemplates) }); },
    /** GET /api/logistics/shipments?keyword&status&page&pageSize → {list,total,page,pageSize,counts} */
    async fetchShipments({ page = 1, pageSize = 10, keyword = '', status = 'all' } = {}) {
      await delay(400);
      let list = A.db.shipments.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      const counts = { all: list.length }; Object.keys(A.db.dict.shipmentStatus).forEach(k => counts[k] = list.filter(s => s.status === k).length);
      if (status !== 'all') list = list.filter(s => s.status === status);
      if (keyword) list = list.filter(s => kw(s.no + s.orderId + s.receiver).includes(kw(keyword)));
      return ok(Object.assign(paginate(list, page, pageSize), { counts }));
    },
    /** POST /api/logistics/templates body:FreightTemplate → FreightTemplate */
    async saveFreightTemplate(data) { await delay(400); if (data.id) { const t = A.db.freightTemplates.find(x => x.id === data.id); Object.assign(t, data); A.saveDB(); return ok(clone(t)); } const t = Object.assign({ id: nextId(A.db.freightTemplates, 'ft', 0), enabled: true }, data); A.db.freightTemplates.push(t); A.saveDB(); return ok(clone(t)); },
    /** DELETE /api/logistics/templates/:id → {} */
    async deleteFreightTemplate(id) { await delay(300); A.db.freightTemplates = A.db.freightTemplates.filter(t => t.id !== id); A.saveDB(); return ok({}); },
    /** PUT /api/logistics/companies/:id/toggle body:{enabled} → {} */
    async toggleLogisticsCompany(id, enabled) { await delay(250); const c = A.db.logisticsCompanies.find(x => x.id === id); if (c) { c.enabled = !!enabled; A.saveDB(); } return ok({}); },
    /** PUT /api/logistics/templates/:id/toggle body:{enabled} → {} */
    async toggleFreightTemplate(id, enabled) { await delay(250); const t = A.db.freightTemplates.find(x => x.id === id); if (t) { t.enabled = !!enabled; A.saveDB(); } return ok({}); },

    /* ---------- 会员 ---------- */
    /** GET /api/members?keyword&level&status&page&pageSize → {list,total,page,pageSize,stats:{total,newThisMonth,vipCount,avgSpend}} */
    async fetchMembers({ page = 1, pageSize = 10, keyword = '', level = '', status = '' } = {}) {
      await delay(400);
      let list = A.db.members.slice();
      if (keyword) list = list.filter(m => kw(m.nickname + m.realName + m.phone + m.id).includes(kw(keyword)));
      if (level) list = list.filter(m => m.level === Number(level));
      if (status) list = list.filter(m => m.status === status);
      const all = A.db.members;
      return ok(Object.assign(paginate(list, page, pageSize), { stats: { total: all.length, newThisMonth: 386, vipCount: all.filter(m => m.level >= 3).length * 120, avgSpend: Math.round(all.reduce((s, m) => s + m.totalSpend, 0) / all.length) } }));
    },
    /** GET /api/members/:id → {member, orders, stats} */
    async fetchMember(id) { await delay(350); const m = A.db.members.find(x => x.id === Number(id)); if (!m) return fail('会员不存在'); const orders = A.db.orders.filter(o => o.memberId === m.id); return ok({ member: clone(m), orders: clone(orders), stats: { couponCount: 3, points: m.points, favoriteCount: 12 } }); },
    /** PUT /api/members/:id/level body:{level} → Member */
    async updateMemberLevel(id, level) { await delay(300); const m = A.db.members.find(x => x.id === Number(id)); if (m) { m.level = Number(level); A.saveDB(); } return ok(clone(m)); },
    /** PUT /api/members/:id/toggle body:{status} → Member */
    async updateMemberStatus(id, status) { await delay(300); const m = A.db.members.find(x => x.id === Number(id)); if (m) { m.status = status; A.saveDB(); } return ok(clone(m)); },

    /* ---------- 营销 ---------- */
    /** GET /api/marketing/coupons → Coupon[] */
    async fetchCoupons() { await delay(350); return ok(clone(A.db.coupons)); },
    /** POST /api/marketing/coupons body:Coupon → Coupon */
    async saveCoupon(data) { await delay(450); if (data.id) { const c = A.db.coupons.find(x => x.id === data.id); Object.assign(c, data); A.saveDB(); return ok(clone(c)); } const c = Object.assign({ id: nextId(A.db.coupons, 'cp', 0), total: 0, received: 0, used: 0, status: 'enabled' }, data); A.db.coupons.unshift(c); A.saveDB(); return ok(clone(c)); },
    /** PUT /api/marketing/coupons/:id/toggle body:{status} → {} */
    async toggleCoupon(id, status) { await delay(250); const c = A.db.coupons.find(x => x.id === id); if (c) { c.status = status; A.saveDB(); } return ok({}); },
    /** DELETE /api/marketing/coupons/:id → {} */
    async deleteCoupon(id) { await delay(300); A.db.coupons = A.db.coupons.filter(c => c.id !== id); A.saveDB(); return ok({}); },
    /** GET /api/marketing/campaigns → Campaign[] */
    async fetchCampaigns() { await delay(300); return ok(clone(A.db.campaigns)); },
    /** PUT /api/marketing/campaigns/:id/toggle body:{status} → {} */
    async toggleCampaign(id, status) { await delay(250); const c = A.db.campaigns.find(x => x.id === id); if (c) { c.status = status; A.saveDB(); } return ok({}); },
    /** GET /api/marketing/banners → Banner[] */
    async fetchBanners() { await delay(300); return ok(clone(A.db.banners).sort((a, b) => a.sort - b.sort)); },
    /** POST /api/marketing/banners body:Banner → Banner */
    async saveBanner(data) { await delay(400); if (data.id) { const b = A.db.banners.find(x => x.id === data.id); Object.assign(b, data); A.saveDB(); return ok(clone(b)); } const b = Object.assign({ id: nextId(A.db.banners, 'bn', 0), sort: A.db.banners.length + 1, enabled: true }, data); A.db.banners.push(b); A.saveDB(); return ok(clone(b)); },
    /** PUT /api/marketing/banners/:id/toggle body:{enabled} → {} */
    async toggleBanner(id, enabled) { await delay(250); const b = A.db.banners.find(x => x.id === id); if (b) { b.enabled = !!enabled; A.saveDB(); } return ok({}); },
    /** PUT /api/marketing/banners/sort body:{id, dir:'up'|'down'} → {} */
    async sortBanner(id, dir) { await delay(250); const list = A.db.banners.slice().sort((a, b) => a.sort - b.sort); const i = list.findIndex(b => b.id === id); const j = dir === 'up' ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < list.length) { const a = list[i], b = list[j]; [a.sort, b.sort] = [b.sort, a.sort]; A.saveDB(); } return ok({}); },

    /* ---------- 数据 ---------- */
    /** GET /api/analytics?range=7d|30d|90d → {summary, trend, categorySales, funnel, topProducts, memberGrowth, regionSales, devices} */
    async fetchAnalytics({ range = '30d' } = {}) { await delay(500); const a = A.db.analytics; return ok({ summary: clone(a.ranges[range] || a.ranges['30d']), trend: clone(a.trend[range] || a.trend['30d']), categorySales: clone(a.categorySales), funnel: clone(a.funnel), topProducts: clone(a.topProducts), memberGrowth: clone(a.memberGrowth), regionSales: clone(a.regionSales), devices: clone(a.devices) }); },

    /* ---------- 财务 ---------- */
    /** GET /api/finance/transactions?type&status&page&pageSize → {list,total,page,pageSize,summary} */
    async fetchTransactions({ page = 1, pageSize = 10, type = 'all', status = '' } = {}) { await delay(400); let list = A.db.finance.transactions.slice().sort((a, b) => b.time.localeCompare(a.time)); if (type !== 'all') list = list.filter(t => t.type === type); if (status) list = list.filter(t => t.status === status); return ok(Object.assign(paginate(list, page, pageSize), { summary: clone(A.db.finance.summary) })); },
    /** GET /api/finance/withdrawals → Withdrawal[] */
    async fetchWithdrawals() { await delay(350); return ok(clone(A.db.finance.withdrawals)); },
    /** POST /api/finance/withdrawals body:{amount, account} → Withdrawal */
    async requestWithdraw({ amount, account }) { await delay(600); const n = Number(amount); if (!n || n <= 0) return fail('提现金额必须大于 0'); if (n > A.db.finance.summary.balance) return fail(`可提现余额不足（当前 ${A.db.finance.summary.balance.toLocaleString()} 元）`); const w = { id: nextId(A.db.finance.withdrawals, 'WD', 8), amount: n, account, status: 'pending', appliedAt: now(), doneAt: null }; A.db.finance.withdrawals.unshift(w); A.db.finance.summary.balance -= n; A.db.finance.summary.withdraw += n; A.saveDB(); return ok(clone(w)); },
    /** GET /api/finance/statements → Statement[] */
    async fetchStatements() { await delay(350); return ok(clone(A.db.finance.statements)); },

    /* ---------- 设置 / 个人 ---------- */
    /** GET /api/settings → Settings */
    async fetchSettings() { await delay(300); return ok(clone(A.db.settings)); },
    /** PUT /api/settings/:section body:object → {} */
    async saveSettings(section, data) { await delay(450); A.db.settings[section] = Object.assign({}, A.db.settings[section], data); A.saveDB(); return ok({}); },
    /** GET /api/profile → Profile */
    async fetchProfile() { await delay(300); return ok(clone(A.db.profile)); },
    /** PUT /api/profile body:Profile → {} */
    async updateProfile(data) { await delay(450); Object.assign(A.db.profile, data); A.db.user.name = data.name || A.db.user.name; A.saveDB(); return ok({}); },
    /** PUT /api/profile/password body:{oldPassword,newPassword} → {} */
    async changePassword({ oldPassword, newPassword }) { await delay(500); if (oldPassword !== '123456') return fail('原密码不正确（演示密码 123456）'); if (!newPassword || newPassword.length < 6) return fail('新密码至少 6 位'); return ok({}); }
  };

  function now() { const d = new Date(); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }
})();
