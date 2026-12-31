/* logistics.js —— 物流管理：发货记录（查询/复制运单号/查看轨迹）、运费模板（新增/编辑/删除/启用）、物流公司（启用） */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { tab: 'shipments', companies: [], templates: [], list: [], total: 0, counts: {}, page: 1, pageSize: 10, keyword: '', status: 'all' };
  const maskPhone = p => String(p || '').replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  const isPositive = v => v === '' || Number(v) >= 0;

  /* ---------- 骨架 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="reveal d1">${A.pageHeader('物流管理', '管理运费模板、物流公司与发货记录', '')}</div>
      <div class="reveal d2"><div id="lg-tabs"></div></div>
      <div id="lg-panel"></div>`;
    renderTabs(); renderPanel();
  }
  function renderTabs() {
    A.tabs(A.$('#lg-tabs'), [
      { key: 'shipments', label: '发货记录', count: state.counts.all },
      { key: 'templates', label: '运费模板' },
      { key: 'companies', label: '物流公司' }
    ], state.tab, k => { state.tab = k; renderPanel(); });
  }
  function renderPanel() {
    const el = A.$('#lg-panel');
    if (state.tab === 'shipments') {
      el.innerHTML = `
        <div class="toolbar-card reveal d3"><div class="toolbar">
          <label class="input-wrap">${A.icon('search', 14)}<input class="input" id="sh-keyword" placeholder="运单号 / 订单号 / 收件人" value="${A.esc(state.keyword)}"></label>
          <select class="select w-sm" id="sh-status" aria-label="物流状态"><option value="all">全部状态</option>${Object.keys(A.db.dict.shipmentStatus).map(k => `<option value="${k}"${state.status === k ? ' selected' : ''}>${A.db.dict.shipmentStatus[k]}</option>`).join('')}</select>
          <button class="btn btn-primary" data-act="sh-search">${A.icon('search', 14)}查询</button>
          <button class="btn" data-act="sh-reset">重置</button>
        </div></div>
        <div class="table-card reveal d3"><div id="sh-table"></div><div class="table-footer"><div id="sh-pager"></div></div></div>`;
      loadShipments();
    } else if (state.tab === 'templates') {
      el.innerHTML = `
        <div class="card reveal d3"><div class="card-head"><div class="card-title">${A.icon('file-text')}运费模板</div><div class="card-extra"><span class="text-ter fs-12">模板用于订单发货时按重量或件数计算运费</span><button class="btn btn-primary" data-act="tpl-add">${A.icon('plus', 14)}新增模板</button></div></div>
          <div class="card-body no-pad"><div id="tpl-table"></div></div></div>`;
      loadLogistics();
    } else {
      el.innerHTML = `
        <div class="card reveal d3"><div class="card-head"><div class="card-title">${A.icon('truck')}物流公司</div><div class="card-extra"><span class="text-ter fs-12">停用后订单发货时不可选择该公司</span></div></div>
          <div class="card-body no-pad"><div id="co-table"></div></div></div>`;
      loadLogistics();
    }
  }

  /* ---------- 发货记录 ---------- */
  function shipmentOpts(extra) {
    return Object.assign({
      columns: [
        { title: '运单号', render: s => `<div class="cell-flex"><span class="num">${A.esc(s.no)}</span><button class="btn btn-link" data-act="copy" data-no="${A.esc(s.no)}" title="复制运单号">${A.icon('copy', 14)}</button></div>` },
        { title: '订单号', render: s => `<a href="order-detail.html?id=${encodeURIComponent(s.orderId)}">${A.esc(s.orderId)}</a>` },
        { title: '物流公司', render: s => A.esc(s.company) },
        { title: '收件人', render: s => `<div>${A.esc(s.receiver)}</div><div class="row-sub num">${A.esc(maskPhone(s.phone))}</div>` },
        { title: '状态', render: s => A.shipmentTag(s.status) },
        { title: '更新时间', render: s => `<span class="num text-sub">${A.fmt.date(s.updatedAt)}</span>` },
        { title: '操作', render: s => `<div class="cell-actions"><button class="btn btn-link" data-act="trace" data-id="${s.id}">${A.icon('map-pin', 14)}查看轨迹</button></div>` }
      ],
      rows: state.list, rowKey: 'id', emptyText: '暂无匹配的发货记录', emptyIcon: 'truck'
    }, extra || {});
  }
  async function loadShipments() {
    const tbl = A.$('#sh-table'); if (!tbl) return;
    if (!state.list.length) tbl.innerHTML = A.skeleton(6, { widths: [80, 60, 40, 40, 40, 60] });
    else A.table(tbl, shipmentOpts({ loading: true }));
    const res = await A.api.fetchShipments({ page: state.page, pageSize: state.pageSize, keyword: state.keyword, status: state.status });
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.list = res.data.list; state.total = res.data.total; state.counts = res.data.counts || {};
    renderTabs();
    if (!tbl.isConnected) return; // 请求期间已切换到其它页签
    A.table(tbl, shipmentOpts());
    A.pagination(A.$('#sh-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; loadShipments(); } });
  }
  function copyText(text) {
    const ok = () => A.toast.success(`运单号 ${text} 已复制到剪贴板`);
    const fallback = () => {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      let success = false; try { success = document.execCommand('copy'); } catch (err) { success = false; }
      ta.remove(); success ? ok() : A.toast.error('复制失败，请手动选择运单号复制');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(fallback); else fallback();
  }
  function openTrace(s) {
    const orderLink = `<a href="order-detail.html?id=${encodeURIComponent(s.orderId)}">${A.esc(s.orderId)}</a>`;
    const d = A.drawer({
      title: `物流轨迹 · ${A.esc(s.no)}`, width: 520,
      content: `${A.desc([
        { label: '运单号', value: s.no },
        { label: '订单号', value: orderLink, html: true },
        { label: '物流公司', value: s.company },
        { label: '收件人', value: `${s.receiver} ${maskPhone(s.phone)}` },
        { label: '当前状态', value: A.shipmentTag(s.status), html: true },
        { label: '更新时间', value: A.fmt.date(s.updatedAt) }
      ])}
      <div class="divider"></div>
      <div class="text-sub mb-16">物流轨迹</div>
      ${s.traces && s.traces.length ? A.timeline(s.traces) : A.empty('暂无物流轨迹', { small: true, icon: 'map-pin' })}`,
      footer: `<a class="btn" href="order-detail.html?id=${encodeURIComponent(s.orderId)}">查看订单详情</a><button class="btn btn-primary" data-copy="${A.esc(s.no)}">${A.icon('copy', 14)}复制运单号</button>`
    });
    A.$('[data-copy]', d.el).addEventListener('click', () => copyText(s.no));
  }

  /* ---------- 运费模板 ---------- */
  function ruleText(t) {
    return t.type === 'weight'
      ? `首重 ${t.firstWeight}kg 内 ${A.fmt.money(t.firstFee)}，续重每 ${t.continueWeight}kg 加收 ${A.fmt.money(t.continueFee)}`
      : `首件 ${A.fmt.money(t.firstFee)}，每续 1 件加收 ${A.fmt.money(t.continueFee)}`;
  }
  function tplOpts(extra) {
    const ft = A.db.dict.freightType;
    return Object.assign({
      columns: [
        { title: '模板名称', render: t => `<div class="strong">${A.esc(t.name)}</div><div class="row-sub">${ruleText(t)}</div>` },
        { title: '计费方式', render: t => A.tag(t.type === 'weight' ? 'blue' : 'purple', ft[t.type] || t.type) },
        { title: '首件/首重', align: 'right', render: t => `<div class="num">${A.fmt.money(t.firstFee)}</div><div class="row-sub">${t.type === 'weight' ? `首重 ${A.fmt.num(t.firstWeight)} kg` : '首件运费'}</div>` },
        { title: '续件/续重', align: 'right', render: t => `<div class="num">${A.fmt.money(t.continueFee)}</div><div class="row-sub">${t.type === 'weight' ? `每续 ${A.fmt.num(t.continueWeight)} kg` : '每续 1 件'}</div>` },
        { title: '启用', render: t => `<label class="switch" title="启用 / 停用模板"><input type="checkbox" data-tpl-toggle data-id="${t.id}"${t.enabled ? ' checked' : ''}><span class="track"></span></label>` },
        { title: '操作', render: t => `<div class="cell-actions"><button class="btn btn-link" data-act="tpl-edit" data-id="${t.id}">编辑</button><span class="cell-divider">|</span><button class="btn btn-link" data-act="tpl-del" data-id="${t.id}"><span class="text-danger">删除</span></button></div>` }
      ],
      rows: state.templates, rowKey: 'id', emptyText: '暂无运费模板，点击右上角「新增模板」创建', emptyIcon: 'file-text'
    }, extra || {});
  }
  function openTemplate(t) {
    const isEdit = !!t; const ft = A.db.dict.freightType;
    A.formModal({
      title: isEdit ? '编辑运费模板' : '新增运费模板', width: 600, grid: true, okText: isEdit ? '保存' : '创建',
      fields: [
        { name: 'name', label: '模板名称', required: true, placeholder: '如：全国通用模板' },
        { name: 'type', label: '计费方式', type: 'radio', required: true, options: Object.keys(ft).map(k => ({ value: k, label: ft[k] })) },
        { name: 'firstWeight', label: '首重（kg）', type: 'number', required: true, min: 0, step: 0.1, validator: isPositive, tip: '按件计费时请填写 0' },
        { name: 'firstFee', label: '首费（元）', type: 'number', required: true, min: 0, step: 0.01, tip: '首重或首件的运费，0 表示包邮' },
        { name: 'continueWeight', label: '续重单位（kg）', type: 'number', min: 0, step: 0.1, validator: isPositive, tip: '每增加该重量加收一次续费' },
        { name: 'continueFee', label: '续费（元）', type: 'number', required: true, min: 0, step: 0.01 },
        { name: 'enabled', label: '启用模板', type: 'switch', hint: '停用后下单时不再使用该模板' }
      ],
      values: isEdit ? Object.assign({}, t, { enabled: !!t.enabled }) : { type: 'weight', firstWeight: 1, firstFee: 10, continueWeight: 1, continueFee: 2, enabled: true },
      onOk: async v => {
        const payload = { name: v.name, type: v.type, firstWeight: Number(v.firstWeight) || 0, firstFee: Number(v.firstFee) || 0, continueWeight: Number(v.continueWeight) || 0, continueFee: Number(v.continueFee) || 0, enabled: !!v.enabled };
        if (isEdit) payload.id = t.id;
        const res = await A.api.saveFreightTemplate(payload);
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(isEdit ? `模板「${v.name}」修改已保存` : `模板「${v.name}」创建成功`);
        loadLogistics();
      }
    });
  }

  /* ---------- 物流公司 ---------- */
  function companyOpts(extra) {
    return Object.assign({
      columns: [
        { title: '物流公司', render: c => `<span class="strong">${A.esc(c.name)}</span>` },
        { title: '公司编码', render: c => `<span class="num">${A.esc(c.code)}</span>` },
        { title: '状态', render: c => c.enabled ? A.tag('green', '已启用', 'check-circle') : A.tag('gray', '已停用') },
        { title: '启用', render: c => `<label class="switch" title="启用 / 停用公司"><input type="checkbox" data-co-toggle data-id="${c.id}"${c.enabled ? ' checked' : ''}><span class="track"></span></label>` }
      ],
      rows: state.companies, rowKey: 'id', emptyText: '暂无物流公司', emptyIcon: 'truck'
    }, extra || {});
  }
  async function loadLogistics() {
    const tbl = A.$(state.tab === 'templates' ? '#tpl-table' : '#co-table'); if (!tbl) return;
    const build = state.tab === 'templates' ? tplOpts : companyOpts;
    if (!(state.tab === 'templates' ? state.templates : state.companies).length) tbl.innerHTML = A.skeleton(4, { widths: [60, 40, 40] });
    else A.table(tbl, build({ loading: true }));
    const res = await A.api.fetchLogistics();
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.companies = res.data.companies; state.templates = res.data.templates;
    if (!tbl.isConnected) return; // 请求期间已切换到其它页签
    A.table(tbl, build());
  }

  /* ---------- 事件 ---------- */
  A.delegate(page, '[data-act]', 'click', async (e, el) => {
    const act = el.dataset.act;
    if (act === 'copy') copyText(el.dataset.no);
    else if (act === 'trace') { const s = state.list.find(x => x.id === el.dataset.id); if (s) openTrace(s); }
    else if (act === 'sh-search') { state.keyword = A.$('#sh-keyword').value.trim(); state.status = A.$('#sh-status').value; state.page = 1; loadShipments(); }
    else if (act === 'sh-reset') { state.keyword = ''; state.status = 'all'; state.page = 1; A.$('#sh-keyword').value = ''; A.$('#sh-status').value = 'all'; loadShipments(); }
    else if (act === 'tpl-add') openTemplate(null);
    else if (act === 'tpl-edit') { const t = state.templates.find(x => x.id === el.dataset.id); if (t) openTemplate(t); }
    else if (act === 'tpl-del') {
      const t = state.templates.find(x => x.id === el.dataset.id); if (!t) return;
      const yes = await A.confirm({ title: '确认删除该运费模板？', content: `模板「${A.esc(t.name)}」删除后不可恢复，正在使用该模板的订单将按默认运费计算。`, okText: '删除' });
      if (!yes) return;
      const res = await A.api.deleteFreightTemplate(t.id);
      if (res.code !== 0) { A.toast.error(res.message); return; }
      A.toast.success(`模板「${t.name}」已删除`); loadLogistics();
    }
  });
  A.delegate(page, '#sh-keyword', 'keydown', e => { if (e.key === 'Enter') A.$('[data-act="sh-search"]').click(); });
  A.delegate(page, 'input[data-tpl-toggle]', 'change', async e => {
    const cb = e.target; const t = state.templates.find(x => x.id === cb.dataset.id); if (!t) return;
    cb.disabled = true;
    const res = await A.api.toggleFreightTemplate(t.id, cb.checked);
    if (res.code !== 0) { cb.checked = !cb.checked; cb.disabled = false; A.toast.error(res.message); return; }
    A.toast.success(`模板「${t.name}」已${cb.checked ? '启用' : '停用'}`); loadLogistics();
  });
  A.delegate(page, 'input[data-co-toggle]', 'change', async e => {
    const cb = e.target; const c = state.companies.find(x => x.id === cb.dataset.id); if (!c) return;
    cb.disabled = true;
    const res = await A.api.toggleLogisticsCompany(c.id, cb.checked);
    if (res.code !== 0) { cb.checked = !cb.checked; cb.disabled = false; A.toast.error(res.message); return; }
    A.toast.success(`「${c.name}」已${cb.checked ? '启用' : '停用'}`); loadLogistics();
  });

  renderShell();
})();
