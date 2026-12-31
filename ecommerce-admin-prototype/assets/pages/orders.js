/* orders.js —— 订单管理：状态页签、关键字/日期筛选、单笔与批量发货、关闭订单、备注提示、CSV 导出 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const STATUS_KEYS = ['all', 'pending_pay', 'pending_ship', 'shipped', 'completed', 'closed'];
  const qsStatus = A.qs('status');
  const state = {
    status: STATUS_KEYS.indexOf(qsStatus) >= 0 ? qsStatus : 'all',
    page: 1, pageSize: 10,
    filters: { keyword: '', dateFrom: '', dateTo: '' },
    rows: [], total: 0, counts: null, todayCount: 0, selected: [], loading: true
  };
  const shippable = o => o.status === 'pending_ship';
  const byId = id => state.rows.find(r => r.id === id);
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  /* 发货公司下拉：仅列出已启用的物流公司 */
  const companies = () => { const enabled = A.db.logisticsCompanies.filter(c => c.enabled !== false); return (enabled.length ? enabled : A.db.logisticsCompanies).map(c => ({ value: c.name, label: c.name })); };
  const defaultCompany = () => companies()[0].value;

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      ${A.pageHeader('订单管理', '<span id="page-desc">数据加载中…</span>', `<button class="btn" id="btn-export">${A.icon('download', 14)}导出订单</button>`)}
      <div class="table-card tabs-card reveal d2">
        <div id="order-tabs"></div>
        <div class="toolbar">
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="kw" placeholder="订单号 / 会员 / 收货人"></label></div>
          <div class="toolbar-item"><label>下单日期</label><input type="date" class="input" id="date-from"><span class="text-ter">至</span><input type="date" class="input" id="date-to"></div>
          <button class="btn btn-primary" id="btn-search">${A.icon('search', 14)}查询</button>
          <button class="btn" id="btn-reset">重置</button>
          <div class="spacer"></div>
          <button class="btn" id="btn-batch-ship" disabled>${A.icon('truck', 14)}批量发货</button>
        </div>
        <div id="order-table"></div>
        <div class="table-footer"><span class="text-ter fs-12" id="sel-hint"></span><div id="order-pager"></div></div>
      </div>`;
    renderTabs(); renderTable(); renderPager(); renderBatch(); renderHint();
    bind();
  }

  function renderTabs() {
    const c = state.counts || {};
    const tabs = [{ key: 'all', label: '全部', count: c.all }]
      .concat(STATUS_KEYS.slice(1).map(k => ({ key: k, label: dict.orderStatus[k], count: c[k] })));
    A.tabs(A.$('#order-tabs'), tabs, state.status, k => { state.status = k; state.page = 1; state.selected = []; load(); });
  }

  function renderTable() {
    const el = A.$('#order-table');
    A.table(el, {
      columns: [
        { title: '订单信息', render: o => `<div><a class="cell-link strong num" href="order-detail.html?id=${o.id}">${o.id}</a></div><div class="row-sub num">${A.fmt.date(o.createdAt)}</div><div class="cell-flex" style="margin-top:4px">${A.avatar(o.memberName, 'avatar-sm')}<span class="fs-12">${A.esc(o.memberName)}</span></div>` },
        { title: '商品', render: o => { const it = o.items[0]; const qty = o.items.reduce((s, x) => s + x.qty, 0); return `<div class="cell-flex">${A.thumb(it.image)}<div style="min-width:0"><div class="cell-ellipsis" title="${A.esc(it.name)}">${A.esc(it.name)} <span class="text-sub">×${it.qty}</span></div>${o.items.length > 1 ? `<div class="row-sub">等 ${qty} 件商品</div>` : ''}</div></div>`; } },
        { title: '实付金额', align: 'right', render: o => `<div class="num strong">${A.fmt.money(o.payAmount)}</div><div class="row-sub">${o.freight ? '含运费 ' + A.fmt.money(o.freight) : '免运费'}</div>` },
        { title: '支付方式', render: o => A.esc(dict.payMethod[o.payMethod] || '-') },
        { title: '状态', render: o => A.orderTag(o.status) },
        { title: '备注', render: o => o.remark ? `<span class="cell-flex" title="${A.esc(o.remark)}">${A.icon('message-square', 14)}<span class="fs-12 text-sub cell-ellipsis" style="max-width:120px">${A.esc(o.remark)}</span></span>` : '<span class="text-ter">-</span>' },
        { title: '操作', render: o => `<div class="cell-actions">${o.status === 'pending_ship' ? `<button class="btn btn-link" data-act="ship" data-id="${o.id}">发货</button>` : ''}${o.status === 'pending_pay' ? `<button class="btn btn-link text-danger" data-act="close" data-id="${o.id}">关闭</button>` : ''}<a class="btn btn-link" href="order-detail.html?id=${o.id}">详情</a></div>` }
      ],
      rows: state.rows, rowKey: 'id', selectable: true, selected: state.selected, onSelect: onselect,
      loading: state.loading, emptyText: '暂无订单', emptyIcon: 'shopping-cart'
    });
    /* 仅「待发货」行可勾选，其它行复选框禁用 */
    A.$$('tbody input[data-check]', el).forEach(cb => { const row = byId(cb.dataset.check); if (!row || !shippable(row)) cb.disabled = true; });
    const all = A.$('[data-check-all]', el); if (all && !state.rows.some(shippable)) all.disabled = true;
  }

  function onselect(keys) {
    state.selected = keys.filter(id => { const r = byId(id); return r && shippable(r); });
    renderTable(); renderBatch(); renderHint();
  }
  function renderBatch() {
    const n = state.selected.length; const b = A.$('#btn-batch-ship');
    b.disabled = n === 0; b.innerHTML = `${A.icon('truck', 14)}批量发货${n ? `（${n}）` : ''}`;
  }
  function renderHint() { A.$('#sel-hint').textContent = state.selected.length ? `已勾选 ${state.selected.length} 笔待发货订单，可执行批量发货` : '仅「待发货」状态的订单可勾选并批量发货'; }
  function renderPager() { A.pagination(A.$('#order-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; state.selected = []; load(); } }); }
  function renderDesc() {
    const c = state.counts || {};
    A.$('#page-desc').textContent = `今日新增 ${A.fmt.num(state.todayCount)} 笔，待发货 ${c.pending_ship === undefined ? '—' : A.fmt.num(c.pending_ship)} 笔`;
  }

  async function load() {
    state.loading = true; renderTable();
    const f = state.filters;
    const day = today();
    const [res, todayRes] = await Promise.all([
      A.api.fetchOrders({ page: state.page, pageSize: state.pageSize, status: state.status, keyword: f.keyword, dateFrom: f.dateFrom, dateTo: f.dateTo }),
      A.api.fetchOrders({ page: 1, pageSize: 1, dateFrom: day, dateTo: day })
    ]);
    if (res.code !== 0) { state.loading = false; state.rows = []; renderTable(); A.toast.error(res.message || '订单加载失败'); return; }
    state.rows = res.data.list; state.total = res.data.total; state.counts = res.data.counts;
    state.todayCount = todayRes.code === 0 ? todayRes.data.total : 0;
    state.selected = state.selected.filter(id => { const r = byId(id); return r && shippable(r); });
    state.loading = false;
    renderDesc(); renderTabs(); renderTable(); renderPager(); renderBatch(); renderHint();
  }

  /* ---------- 交互 ---------- */
  function applyFilters() {
    const from = A.$('#date-from').value, to = A.$('#date-to').value;
    if (from && to && from > to) { A.toast.warning('开始日期不能晚于结束日期'); return; }
    state.filters = { keyword: A.$('#kw').value.trim(), dateFrom: from, dateTo: to };
    state.page = 1; state.selected = []; load();
  }

  function exportCSV() {
    if (!state.rows.length) { A.toast.warning('当前页没有可导出的订单'); return; }
    A.downloadCSV(`订单_${today()}.csv`, ['订单号', '会员', '实付金额', '状态', '下单时间'],
      state.rows.map(o => [o.id, o.memberName, o.payAmount, dict.orderStatus[o.status], o.createdAt]));
    A.toast.success(`已导出当前页 ${state.rows.length} 条订单`);
  }

  function openShipModal(o) {
    A.formModal({
      title: '订单发货', width: 520, okText: '确认发货',
      extraHtml: `<div class="alert-bar" style="margin-bottom:20px">${A.icon('info', 16)}<span>订单 <b class="num">${o.id}</b>，收货人 ${A.esc(o.address.name)}，${A.esc(o.address.full)}</span></div>`,
      fields: [
        { name: 'company', label: '物流公司', type: 'select', required: true, options: companies() },
        { name: 'no', label: '运单号', required: true, placeholder: '请输入物流运单号', validator: v => /^[A-Za-z0-9]{10,}$/.test(v) ? true : '运单号至少 10 位数字或字母' }
      ],
      values: { company: defaultCompany() },
      onOk: async v => {
        const r = await A.api.shipOrder(o.id, { company: v.company, no: v.no });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success('发货成功，物流信息已更新');
        state.selected = state.selected.filter(x => x !== o.id);
        load();
      }
    });
  }

  async function batchShip() {
    const ids = state.selected.slice(); if (!ids.length) return;
    const yes = await A.confirm({ title: `确认批量发货 ${ids.length} 笔订单？`, content: '将为已勾选的待发货订单统一发货，系统将自动生成运单号。', okText: '选择物流公司', okType: 'primary' });
    if (!yes) return;
    A.formModal({
      title: `批量发货（${ids.length} 笔）`, width: 480, okText: '确认发货',
      fields: [{ name: 'company', label: '物流公司', type: 'select', required: true, options: companies() }],
      values: { company: defaultCompany() },
      onOk: async v => {
        const r = await A.api.batchShip(ids, { company: v.company });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(`已成功发货 ${r.data.shipped} 笔订单`);
        state.selected = []; load();
      }
    });
  }

  async function closeOrder(o) {
    const yes = await A.confirm({ title: '确认关闭该订单？', content: `订单 <b class="num">${o.id}</b> 尚未付款，关闭后订单不可恢复。`, okText: '关闭订单', okType: 'danger' });
    if (!yes) return;
    const r = await A.api.closeOrder(o.id);
    if (r.code !== 0) { A.toast.error(r.message); return; }
    A.toast.success('订单已关闭'); load();
  }

  function bind() {
    A.on('#btn-search', 'click', applyFilters);
    A.on('#kw', 'keydown', e => { if (e.key === 'Enter') applyFilters(); });
    A.on('#btn-reset', 'click', () => { A.$('#kw').value = ''; A.$('#date-from').value = ''; A.$('#date-to').value = ''; applyFilters(); });
    A.on('#btn-batch-ship', 'click', batchShip);
    A.on('#btn-export', 'click', exportCSV);
    A.delegate(page, '[data-act="ship"]', 'click', (e, el) => { const o = byId(el.dataset.id); if (o) openShipModal(o); });
    A.delegate(page, '[data-act="close"]', 'click', (e, el) => { const o = byId(el.dataset.id); if (o) closeOrder(o); });
  }

  renderShell();
  load();
})();
