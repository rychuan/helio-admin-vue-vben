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
  const companies = () => A.db.logisticsCompanies.filter(c => c.enabled).map(c => ({ value: c.name, label: c.name }));
  const defaultCompany = () => { const list = companies(); return list.length ? list[0].value : ''; };
  const NO_COMPANY = '暂无已启用的物流公司，请先在「物流管理」中启用后再发货';

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="reveal d1">${A.pageHeader('订单管理', '<span id="page-desc">数据加载中…</span>', `<button class="btn" id="btn-export">${A.icon('download', 14)}导出订单</button>`)}</div>
      <div class="toolbar-card reveal d2">
        <div class="toolbar">
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="kw" placeholder="订单号 / 会员 / 收货人"></label></div>
          <div class="toolbar-item"><label>下单日期</label><input type="date" class="input" id="date-from" aria-label="下单开始日期"><span class="text-ter">至</span><input type="date" class="input" id="date-to" aria-label="下单结束日期"></div>
          <button class="btn btn-primary" id="btn-search">${A.icon('search', 14)}查询</button>
          <button class="btn" id="btn-reset">重置</button>
          <div class="spacer"></div>
          <button class="btn" id="btn-batch-ship" disabled>${A.icon('truck', 14)}批量发货</button>
        </div>
      </div>
      <div class="table-card tabs-card reveal d3">
        <div id="order-tabs"></div>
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
        { title: '商品', render: o => { const it = o.items[0]; const n = o.items.length; return `<div class="cell-flex">${A.thumb(it.image)}<div style="min-width:0"><div class="cell-ellipsis" title="${A.esc(it.name)}">${A.esc(it.name)} <span class="text-sub">×${it.qty}</span></div>${n > 1 ? `<div class="row-sub">+${n - 1} 件</div>` : ''}</div></div>`; } },
        { title: '实付金额', align: 'right', render: o => `<div class="num strong">${A.fmt.money(o.payAmount)}</div><div class="row-sub">${o.freight ? '含运费 ' + A.fmt.money(o.freight) : '免运费'}</div>` },
        { title: '支付方式', render: o => A.esc(dict.payMethod[o.payMethod] || '-') },
        { title: '状态', render: o => A.orderTag(o.status) },
        { title: '备注', render: o => o.remark ? `<span class="cell-flex" title="${A.esc(o.remark)}">${A.icon('message-square', 14)}<span class="fs-12 text-sub cell-ellipsis" style="max-width:120px">${A.esc(o.remark)}</span></span>` : '<span class="text-ter">-</span>' },
        { title: '操作', render: o => `<div class="cell-actions">${o.status === 'pending_ship' ? `<button class="btn btn-link" data-act="ship" data-id="${o.id}">发货</button>` : ''}${o.status === 'pending_pay' ? `<button class="btn btn-link text-danger" data-act="close" data-id="${o.id}">关闭</button>` : ''}<a class="btn btn-link" href="order-detail.html?id=${o.id}">详情</a></div>` }
      ],
      rows: state.rows, rowKey: 'id', selectable: true, selected: state.selected, onSelect: onselect, rowSelectable: shippable,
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

  /* 导出当前筛选条件下的全部订单（而非仅当前页） */
  async function exportCSV() {
    const f = state.filters;
    const r = await A.api.fetchOrders({ page: 1, pageSize: Math.max(state.total, 1), status: state.status, keyword: f.keyword, dateFrom: f.dateFrom, dateTo: f.dateTo });
    if (r.code !== 0) { A.toast.error(r.message || '订单导出失败'); return; }
    const list = r.data.list;
    if (!list.length) { A.toast.warning('当前筛选条件下没有可导出的订单'); return; }
    A.downloadCSV(`订单_${today()}.csv`,
      ['订单号', '会员', '收货人', '商品件数', '实付金额（元）', '运费（元）', '支付方式', '状态', '下单时间', '备注'],
      list.map(o => [o.id, o.memberName, o.address.name, o.items.reduce((s, it) => s + it.qty, 0), o.payAmount, o.freight, dict.payMethod[o.payMethod] || '', dict.orderStatus[o.status], o.createdAt, o.remark || '']));
    A.toast.success(`已导出 ${list.length} 条订单`);
  }

  function openShipModal(o) {
    const list = companies();
    A.formModal({
      title: '订单发货', width: 520, okText: '确认发货',
      extraHtml: `<div class="alert-bar" style="margin-bottom:20px">${A.icon('info', 16)}<span>订单 <b class="num">${o.id}</b> · 收货人 ${A.esc(o.address.name)} · ${A.esc(o.address.full)}</span></div>`,
      fields: [
        { name: 'company', label: '物流公司', type: 'select', required: true, options: list, tip: list.length ? '' : NO_COMPANY },
        { name: 'no', label: '运单号', required: true, placeholder: '请输入物流运单号', tip: '仅支持数字与字母，长度不少于 10 位', validator: v => /^[A-Za-z0-9]{10,}$/.test(v) ? true : '运单号仅支持数字与字母，且不少于 10 位' }
      ],
      values: { company: defaultCompany() },
      onOk: async v => {
        const r = await A.api.shipOrder(o.id, { company: v.company, no: v.no });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success('发货成功，物流信息已同步');
        state.selected = state.selected.filter(x => x !== o.id);
        load();
      }
    });
  }

  function batchShip() {
    const ids = state.selected.slice(); if (!ids.length) return;
    const list = companies();
    if (!list.length) { A.toast.warning(NO_COMPANY); return; }
    A.formModal({
      title: `批量发货（${ids.length} 笔订单）`, width: 480, okText: '确认发货',
      extraHtml: `<div class="text-sub mb-16">将为以下待发货订单统一使用所选物流公司发货，系统自动生成运单号：<div class="num fs-12 mt-8">${ids.map(id => `<div>${A.esc(id)}</div>`).join('')}</div></div>`,
      fields: [{ name: 'company', label: '物流公司', type: 'select', required: true, options: list }],
      values: { company: defaultCompany() },
      onOk: async v => {
        const r = await A.api.batchShip(ids, { company: v.company });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(`批量发货完成，成功发货 ${r.data.shipped} 笔订单`);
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
