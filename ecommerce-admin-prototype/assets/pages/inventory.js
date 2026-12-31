/* inventory.js —— 库存管理：库存概览（仓库/关键字/仅看预警筛选、入库/出库）、预警阈值设置、出入库流水 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = {
    tab: 'overview', warehouseId: '', keyword: A.qs('keyword') || '', alertOnly: A.qs('alert') === '1', list: [], stats: null,
    flowType: 'all', flowPage: 1, flowPageSize: 10, flowList: [], flowTotal: 0
  };
  const whName = id => (A.db.warehouses.find(w => w.id === id) || {}).name || id;
  const isAlert = s => s.qty <= s.alertQty;
  const positiveInt = v => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 1);

  /* ---------- 骨架 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div id="iv-ph" class="reveal d1"></div>
      <div class="kpi-grid reveal d2" id="iv-stats"></div>
      <div class="reveal d3"><div id="iv-tabs"></div></div>
      <div id="iv-panel"></div>`;
    A.tabs(A.$('#iv-tabs'), [{ key: 'overview', label: '库存概览' }, { key: 'flows', label: '出入库流水' }], state.tab, k => { state.tab = k; renderPanel(); });
    renderHeader(); renderStats();
  }
  function renderHeader() {
    const st = state.stats;
    const desc = st
      ? `多仓库存与出入库流水 · 共 <b class="num">${A.fmt.num(st.skuCount)}</b> 个 SKU，<b class="num${st.alertCount ? ' text-danger' : ''}">${A.fmt.num(st.alertCount)}</b> 个低于预警`
      : '多仓库存与出入库流水';
    A.$('#iv-ph').innerHTML = A.pageHeader('库存管理', desc, `
      <button class="btn" data-act="alert-qty">${A.icon('alert-triangle', 14)}设置预警阈值</button>
      <button class="btn btn-primary" data-act="in">${A.icon('download', 14)}入库</button>
      <button class="btn" data-act="out">${A.icon('upload', 14)}出库</button>`);
  }
  function renderStats() {
    const el = A.$('#iv-stats');
    if (!state.stats) { el.innerHTML = '<div class="skeleton-line skeleton-card" style="height:118px"></div>'.repeat(4); return; }
    const st = state.stats;
    const kpis = [
      { title: 'SKU 数', value: A.fmt.num(st.skuCount), icon: 'package', tone: '', foot: `${A.db.warehouses.length} 个仓库的在库 SKU 记录` },
      { title: '总库存', value: A.fmt.num(st.totalQty), unit: '件', icon: 'archive', tone: 'green', foot: '所有仓库现存商品总量' },
      { title: '预警数', value: A.fmt.num(st.alertCount), unit: '个', icon: 'alert-triangle', tone: 'red', foot: st.alertCount ? '库存低于预警阈值，请及时补货' : '库存充足，暂无预警' },
      { title: '仓库数', value: A.fmt.num(st.warehouseCount), unit: '个', icon: 'truck', tone: 'orange', foot: A.db.warehouses.map(w => w.name).join(' · ') }
    ];
    el.innerHTML = kpis.map(k => `<div class="kpi"><div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div><div class="kpi-value">${k.value}${k.unit ? `<small>${k.unit}</small>` : ''}</div><div class="kpi-foot"><span>${k.foot}</span></div></div>`).join('');
  }
  function renderPanel() {
    const el = A.$('#iv-panel');
    if (state.tab === 'overview') {
      el.innerHTML = `
        <div class="toolbar-card reveal d4"><div class="toolbar">
          <div class="toolbar-item"><label>仓库</label><select class="select" id="ov-warehouse" aria-label="仓库"><option value="">全部仓库</option>${A.db.warehouses.map(w => `<option value="${w.id}"${state.warehouseId === w.id ? ' selected' : ''}>${A.esc(w.name)}</option>`).join('')}</select></div>
          <label class="input-wrap">${A.icon('search', 14)}<input class="input" id="ov-keyword" placeholder="商品名称 / 规格" value="${A.esc(state.keyword)}"></label>
          <label class="checkbox-label"><input type="checkbox" id="ov-alert"${state.alertOnly ? ' checked' : ''}>仅看预警</label>
          <button class="btn btn-primary" data-act="ov-search">${A.icon('search', 14)}查询</button>
          <button class="btn" data-act="ov-reset">重置</button>
        </div></div>
        <div class="table-card reveal d4"><div id="ov-table"></div><div class="table-footer"><span class="text-sub fs-12" id="ov-summary"></span></div></div>`;
      loadOverview();
    } else {
      el.innerHTML = `
        <div class="toolbar-card reveal d4"><div class="toolbar"><div class="toolbar-item"><label>类型</label><div id="flow-seg"></div></div><span class="text-ter fs-12">入库、出库操作都会自动生成流水记录</span></div></div>
        <div class="table-card reveal d4"><div id="flow-table"></div><div class="table-footer"><div id="flow-pager"></div></div></div>`;
      A.segmented(A.$('#flow-seg'), [{ key: 'all', label: '全部' }, { key: 'in', label: '入库' }, { key: 'out', label: '出库' }], state.flowType, k => { state.flowType = k; state.flowPage = 1; loadFlows(); });
      loadFlows();
    }
  }

  /* ---------- 库存概览 ---------- */
  function overviewOpts(extra) {
    return Object.assign({
      columns: [
        { title: '商品', render: s => `<div class="cell-flex">${A.thumb(s.image)}<div style="min-width:0"><div class="cell-ellipsis" style="max-width:240px"><a class="strong" style="color:var(--text)" href="product-detail.html?id=${s.productId}">${A.esc(s.productName)}</a></div><div class="row-sub">${A.esc(s.spec)}</div></div>${isAlert(s) ? A.tag('orange', '预警') : ''}</div>` },
        { title: '仓库', render: s => A.esc(whName(s.warehouseId)) },
        { title: '库存', align: 'right', render: s => `<span class="num strong">${A.fmt.num(s.qty)}</span>` },
        { title: '锁定', align: 'right', render: s => `<span class="num text-ter">${A.fmt.num(s.locked)}</span>` },
        { title: '可用', align: 'right', render: s => `<span class="num${s.qty - s.locked <= s.alertQty ? ' text-danger' : ''}">${A.fmt.num(s.qty - s.locked)}</span>` },
        { title: '预警', render: s => isAlert(s) ? A.tag('red', '低于预警', 'alert-triangle') : A.tag('green', '正常', 'check-circle') },
        { title: '操作', render: s => `<div class="cell-actions"><button class="btn btn-link" data-act="in" data-product="${s.productId}" data-wh="${s.warehouseId}">入库</button><span class="cell-divider">|</span><button class="btn btn-link" data-act="out" data-product="${s.productId}" data-wh="${s.warehouseId}">出库</button></div>` }
      ],
      rows: state.list.map(s => Object.assign({}, s, { key: s.skuId + '|' + s.warehouseId })), rowKey: 'key',
      emptyText: state.alertOnly ? '当前没有低于预警值的库存' : '暂无库存记录，试试调整筛选条件', emptyIcon: 'archive'
    }, extra || {});
  }
  async function loadOverview() {
    const tbl = A.$('#ov-table'); if (!tbl) return;
    if (!state.list.length) tbl.innerHTML = A.skeleton(6, { widths: [80, 60, 40, 50, 60, 40] });
    else A.table(tbl, overviewOpts({ loading: true }));
    const res = await A.api.fetchStocks({ warehouseId: state.warehouseId, keyword: state.keyword, alertOnly: state.alertOnly });
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.list = res.data.list; state.stats = res.data.stats;
    renderHeader(); renderStats();
    if (!tbl.isConnected) return; // 请求期间已切换到其它页签
    A.table(tbl, overviewOpts());
    const alerts = state.list.filter(isAlert).length;
    A.$('#ov-summary').innerHTML = `共 <b class="num">${A.fmt.num(state.list.length)}</b> 条库存记录${alerts ? `，其中 <b class="num text-danger">${A.fmt.num(alerts)}</b> 条低于预警` : ''}`;
  }

  /* ---------- 入库 / 出库 ---------- */
  function openAdjust(type, preset) {
    const isIn = type === 'in';
    const products = A.db.products;
    const m = A.formModal({
      title: isIn ? '商品入库' : '商品出库', width: 560, okText: isIn ? '确认入库' : '确认出库',
      fields: [
        { name: 'productId', label: '商品', type: 'select', required: true, placeholder: '请选择商品', options: products.map(p => ({ value: p.id, label: `${p.name}（${(p.skus[0] || {}).spec || '默认规格'}）` })) },
        { name: 'warehouseId', label: '仓库', type: 'select', required: true, placeholder: '请选择仓库', options: A.db.warehouses.map(w => ({ value: w.id, label: w.name })) },
        { name: 'qty', label: isIn ? '入库数量（件）' : '出库数量（件）', type: 'number', required: true, min: 1, placeholder: '请输入数量', validator: v => positiveInt(v) || '数量必须为大于 0 的整数' },
        { name: 'remark', label: '备注', type: 'textarea', rows: 2, placeholder: isIn ? '如：采购入库 PO20261201' : '如：订单出库、报损出库' }
      ],
      values: { productId: preset.productId || '', warehouseId: preset.warehouseId || '', qty: '' },
      extraHtml: `<div class="alert-bar ${isIn ? 'success' : 'warning'}" id="adj-hint" style="margin-bottom:16px">${A.icon('info', 14)}<span>请选择商品与仓库</span></div>`,
      onOk: async v => {
        const res = await A.api.adjustStock({ productId: v.productId, warehouseId: v.warehouseId, type, qty: v.qty, remark: v.remark });
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(`${isIn ? '入库' : '出库'}成功，「${res.data.productName}」在${whName(res.data.warehouseId)}的库存为 ${A.fmt.num(res.data.qty)} 件`);
        if (state.tab === 'overview') loadOverview(); else loadFlows();
      }
    });
    const form = A.$('form', m.body); const hint = A.$('#adj-hint', m.body);
    const updateHint = () => {
      const pid = form.querySelector('[name="productId"]').value; const wid = form.querySelector('[name="warehouseId"]').value; const qty = Number(form.querySelector('[name="qty"]').value) || 0;
      const set = (cls, icon, html) => { hint.className = 'alert-bar ' + cls; hint.innerHTML = `${A.icon(icon, 14)}<span>${html}</span>`; };
      if (!pid || !wid) { set(isIn ? 'success' : 'warning', 'info', '请选择商品与仓库'); return; }
      const s = A.db.stocks.find(x => x.productId === Number(pid) && x.warehouseId === wid);
      if (!s) { set(isIn ? 'success' : 'danger', 'alert-circle', '该商品在此仓库暂无库存记录，入库后将自动创建'); return; }
      const avail = s.qty - s.locked;
      if (!isIn && qty > avail) { set('danger', 'alert-triangle', `可用库存不足：当前可用 <b class="num">${A.fmt.num(avail)}</b> 件，本次出库 <b class="num">${A.fmt.num(qty)}</b> 件`); return; }
      set(isIn ? 'success' : 'warning', 'info', `当前库存 <b class="num">${A.fmt.num(s.qty)}</b> 件，锁定 <b class="num">${A.fmt.num(s.locked)}</b> 件，可用 <b class="num">${A.fmt.num(avail)}</b> 件${isAlert(s) ? '，已低于预警值' : ''}`);
    };
    form.addEventListener('change', updateHint); form.addEventListener('input', updateHint);
    updateHint();
  }
  function openAlertQty() {
    A.formModal({
      title: '设置库存预警阈值', width: 440, okText: '保存',
      fields: [{ name: 'qty', label: '预警阈值（件）', type: 'number', required: true, min: 0, placeholder: '如 50', validator: v => v === '' || Number.isInteger(Number(v)) || '阈值必须为整数', tip: '任一仓库的 SKU 库存不高于该值时标记为预警，保存后对所有 SKU 生效' }],
      values: { qty: (A.db.settings.notify && A.db.settings.notify.stockAlertQty) || 50 },
      onOk: async v => {
        const res = await A.api.setAlertQty(v.qty);
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(`库存预警阈值已设置为 ${v.qty} 件`);
        if (state.tab === 'overview') loadOverview();
      }
    });
  }

  /* ---------- 出入库流水 ---------- */
  function flowOpts(extra) {
    return Object.assign({
      columns: [
        { title: '时间', render: f => `<span class="num text-sub">${A.fmt.date(f.time)}</span>` },
        { title: '类型', render: f => f.type === 'in' ? A.tag('green', '入库', 'download') : A.tag('red', '出库', 'upload') },
        { title: '商品', render: f => `<div>${A.esc(f.productName)}</div><div class="row-sub">${A.esc(f.spec)}</div>` },
        { title: '数量', align: 'right', render: f => `<span class="num strong ${f.type === 'in' ? 'text-success' : 'text-danger'}">${f.type === 'in' ? '+' : '-'}${A.fmt.num(f.qty)}</span>` },
        { title: '仓库', render: f => A.esc(whName(f.warehouseId)) },
        { title: '操作人', render: f => `<div class="cell-flex">${A.avatar(f.operator, 'avatar-sm')}<span>${A.esc(f.operator)}</span></div>` },
        { title: '备注', render: f => `<span class="text-sub">${A.esc(f.remark)}</span>` }
      ],
      rows: state.flowList, rowKey: 'id', emptyText: '暂无流水记录', emptyIcon: 'clipboard-list'
    }, extra || {});
  }
  async function loadFlows() {
    const tbl = A.$('#flow-table'); if (!tbl) return;
    if (!state.flowList.length) tbl.innerHTML = A.skeleton(6, { widths: [60, 40, 80, 40, 40, 80] });
    else A.table(tbl, flowOpts({ loading: true }));
    const res = await A.api.fetchStockFlows({ page: state.flowPage, pageSize: state.flowPageSize, type: state.flowType });
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.flowList = res.data.list; state.flowTotal = res.data.total;
    if (!tbl.isConnected) return; // 请求期间已切换到其它页签
    A.table(tbl, flowOpts());
    A.pagination(A.$('#flow-pager'), { total: state.flowTotal, page: state.flowPage, pageSize: state.flowPageSize, onChange: (p, ps) => { state.flowPage = p; state.flowPageSize = ps; loadFlows(); } });
  }

  /* ---------- 事件 ---------- */
  A.delegate(page, '[data-act]', 'click', (e, el) => {
    const act = el.dataset.act;
    if (act === 'in' || act === 'out') openAdjust(act, { productId: el.dataset.product || '', warehouseId: el.dataset.wh || '' });
    else if (act === 'alert-qty') openAlertQty();
    else if (act === 'ov-search') {
      state.warehouseId = A.$('#ov-warehouse').value; state.keyword = A.$('#ov-keyword').value.trim(); state.alertOnly = A.$('#ov-alert').checked;
      loadOverview();
    }
    else if (act === 'ov-reset') {
      state.warehouseId = ''; state.keyword = ''; state.alertOnly = false;
      A.$('#ov-warehouse').value = ''; A.$('#ov-keyword').value = ''; A.$('#ov-alert').checked = false;
      loadOverview();
    }
  });
  A.delegate(page, '#ov-keyword', 'keydown', e => { if (e.key === 'Enter') A.$('[data-act="ov-search"]').click(); });

  renderShell();
  renderPanel();
})();
