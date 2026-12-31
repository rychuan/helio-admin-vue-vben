/* after-sales.js —— 售后管理：状态页签 + 类型分段筛选、处理弹窗（同意/拒绝）、详情抽屉与处理进度、CSV 导出 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const TYPES = ['refund', 'return', 'exchange'];
  const TYPE_COLOR = { refund: 'red', return: 'orange', exchange: 'blue' };
  const APPROVE_TEXT = { refund: '同意退款', return: '同意退货退款', exchange: '同意换货' };
  const DONE_TEXT = { refund: '售后完成，退款已原路退回会员支付账户', return: '售后完成，退货商品已入库，退款已原路退回', exchange: '售后完成，换货商品已重新发出' };
  const state = { status: 'all', type: 'all', page: 1, pageSize: 10, keyword: '', rows: [], total: 0, counts: null, todayCount: 0, loading: true };
  const byId = id => state.rows.find(a => a.id === id);
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="reveal d1">${A.pageHeader('售后管理', '<span id="page-desc">数据加载中…</span>', `<button class="btn" id="btn-export">${A.icon('download', 14)}导出</button>`)}</div>
      <div class="table-card tabs-card reveal d2">
        <div id="as-tabs"></div>
        <div class="toolbar">
          <div class="toolbar-item"><div id="as-seg"></div></div>
          <div class="spacer"></div>
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="kw" placeholder="售后单号 / 订单号 / 商品 / 会员"></label></div>
          <button class="btn btn-primary" id="btn-search">${A.icon('search', 14)}查询</button>
        </div>
        <div id="as-table"></div>
        <div class="table-footer"><span class="text-ter fs-12" id="as-hint"></span><div id="as-pager"></div></div>
      </div>`;
    renderTabs(); renderSeg(); renderTable(); renderPager(); renderHint();
    bind();
  }

  function renderTabs() {
    const c = state.counts || {};
    const tabs = [{ key: 'all', label: '全部', count: c.all }]
      .concat(Object.keys(dict.afterSaleStatus).map(k => ({ key: k, label: dict.afterSaleStatus[k], count: c[k] })));
    A.tabs(A.$('#as-tabs'), tabs, state.status, k => { state.status = k; state.page = 1; load(); });
  }

  function renderSeg() {
    const opts = [{ key: 'all', label: '全部' }].concat(TYPES.map(k => ({ key: k, label: dict.afterSaleType[k] })));
    A.segmented(A.$('#as-seg'), opts, state.type, k => { state.type = k; state.page = 1; load(); });
  }

  function renderTable() {
    A.table(A.$('#as-table'), {
      columns: [
        { title: '售后单号', render: a => `<span class="num strong">${a.id}</span>` },
        { title: '类型', render: a => A.tag(TYPE_COLOR[a.type], dict.afterSaleType[a.type]) },
        { title: '商品', render: a => `<div class="cell-flex">${A.thumb(a.image)}<div style="min-width:0"><div class="cell-ellipsis" title="${A.esc(a.productName)}">${A.esc(a.productName)}</div><div class="row-sub">${A.esc(a.spec)}</div></div></div>` },
        { title: '关联订单', render: a => `<a class="cell-link num" href="order-detail.html?id=${a.orderId}">${a.orderId}</a>` },
        { title: '会员', render: a => `<div class="cell-flex">${A.avatar(a.memberName, 'avatar-sm')}<span>${A.esc(a.memberName)}</span></div>` },
        { title: '退款金额', align: 'right', render: a => `<span class="num strong">${A.fmt.money(a.amount)}</span>` },
        { title: '申请时间', render: a => `<span class="num text-sub">${A.fmt.date(a.createdAt)}</span>` },
        { title: '状态', render: a => A.afterSaleTag(a.status) },
        { title: '操作', render: a => `<div class="cell-actions">${a.status === 'pending' ? `<button class="btn btn-link" data-act="process" data-id="${a.id}">处理</button>` : ''}<button class="btn btn-link" data-act="detail" data-id="${a.id}">详情</button></div>` }
      ],
      rows: state.rows, rowKey: 'id', loading: state.loading, emptyText: '暂无售后记录', emptyIcon: 'rotate-ccw'
    });
  }

  function renderPager() { A.pagination(A.$('#as-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; load(); } }); }
  function renderHint() { A.$('#as-hint').textContent = `当前筛选共 ${A.fmt.num(state.total)} 条售后记录`; }
  function renderDesc() {
    const c = state.counts || {};
    A.$('#page-desc').textContent = `今日新增 ${A.fmt.num(state.todayCount)} 条申请，${c.pending === undefined ? '—' : A.fmt.num(c.pending)} 条待处理`;
  }

  async function load() {
    state.loading = true; renderTable();
    const day = today();
    const [r, todayRes] = await Promise.all([
      A.api.fetchAfterSales({ page: state.page, pageSize: state.pageSize, status: state.status, type: state.type, keyword: state.keyword }),
      A.api.fetchAfterSales({ page: 1, pageSize: 1000 })
    ]);
    if (r.code !== 0) { state.loading = false; state.rows = []; renderTable(); A.toast.error(r.message || '售后记录加载失败'); return; }
    state.rows = r.data.list; state.total = r.data.total; state.counts = r.data.counts;
    state.todayCount = todayRes.code === 0 ? todayRes.data.list.filter(a => A.fmt.day(a.createdAt) === day).length : 0;
    state.loading = false;
    renderDesc(); renderTabs(); renderSeg(); renderTable(); renderPager(); renderHint();
  }

  /* 导出当前筛选条件下的全部售后记录（而非仅当前页） */
  async function exportCSV() {
    const r = await A.api.fetchAfterSales({ page: 1, pageSize: Math.max(state.total, 1), status: state.status, type: state.type, keyword: state.keyword });
    if (r.code !== 0) { A.toast.error(r.message || '售后记录导出失败'); return; }
    const list = r.data.list;
    if (!list.length) { A.toast.warning('当前筛选条件下没有可导出的售后记录'); return; }
    A.downloadCSV(`售后记录_${today()}.csv`,
      ['售后单号', '类型', '关联订单', '商品', '规格', '会员', '退款金额（元）', '申请原因', '申请时间', '状态', '处理说明'],
      list.map(a => [a.id, dict.afterSaleType[a.type], a.orderId, a.productName, a.spec, a.memberName, a.amount, a.reason, a.createdAt, dict.afterSaleStatus[a.status], a.note || '']));
    A.toast.success(`已导出 ${list.length} 条售后记录`);
  }

  /* ---------- 处理弹窗 ---------- */
  function openProcess(a) {
    const typeLabel = dict.afterSaleType[a.type];
    const m = A.modal({
      title: '处理售后申请', width: 560, okText: '提交处理',
      content: `
        <div class="cell-flex" style="margin-bottom:16px">${A.thumb(a.image, 'thumb-lg')}<div class="flex-1"><div class="strong">${A.esc(a.productName)}</div><div class="text-ter fs-12">${A.esc(a.spec)}</div></div>${A.afterSaleTag(a.status)}</div>
        ${A.desc([
          { label: '售后类型', value: typeLabel },
          { label: '退款金额', value: A.fmt.money(a.amount) },
          { label: '申请会员', value: a.memberName },
          { label: '关联订单', html: true, value: `<a class="cell-link num" href="order-detail.html?id=${a.orderId}">${a.orderId}</a>` }
        ])}
        <div class="form-item" style="margin:16px 0 0"><label class="form-label">申请原因</label><div>${A.esc(a.reason)}</div></div>
        ${a.note ? `<div class="form-item" style="margin:12px 0 0"><label class="form-label">会员补充说明</label><div>${A.esc(a.note)}</div></div>` : ''}
        <div class="divider"></div>
        <div class="form-item"><label class="form-label"><span class="required">处理结果</span></label>
          <div class="radio-group">
            <label><input type="radio" name="action" value="approve" checked> ${APPROVE_TEXT[a.type]}</label>
            <label><input type="radio" name="action" value="reject"> 拒绝申请</label>
          </div></div>
        <div class="form-item" id="note-item"><label class="form-label" for="as-note"><span id="note-label">处理说明</span></label><textarea class="textarea" id="as-note" rows="3" placeholder="可填写处理说明，同意后将展示给会员"></textarea></div>`,
      onOk: async body => {
        const checked = A.$('input[name="action"]:checked', body);
        const action = checked ? checked.value : '';
        const noteEl = A.$('#as-note', body); const note = noteEl.value.trim();
        const item = A.$('#note-item', body);
        item.classList.remove('has-error'); const old = A.$('.form-explain.error', item); if (old) old.remove();
        if (action === 'reject' && !note) { item.classList.add('has-error'); item.insertAdjacentHTML('beforeend', '<div class="form-explain error">拒绝申请时必须填写拒绝原因</div>'); noteEl.focus(); return false; }
        const r = await A.api.processAfterSale(a.id, { action, note });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(action === 'approve' ? `已${APPROVE_TEXT[a.type]}` : '已拒绝该售后申请');
        load();
      }
    });
    A.$$('.radio-group input', m.body).forEach(r => r.addEventListener('change', () => {
      const reject = A.$('input[name="action"]:checked', m.body).value === 'reject';
      A.$('#note-label', m.body).classList.toggle('required', reject);
      A.$('#as-note', m.body).placeholder = reject ? '请填写拒绝原因，将展示给会员（必填）' : '可填写处理说明，同意后将展示给会员';
    }));
  }

  /* ---------- 详情抽屉 ---------- */
  function timelineOf(a) {
    const typeLabel = dict.afterSaleType[a.type];
    const items = [];
    if (a.status === 'done') items.push({ time: '', text: DONE_TEXT[a.type] });
    if (a.status === 'approved' || a.status === 'rejected') items.push({ time: '', text: a.status === 'rejected' ? `商家已拒绝申请${a.note ? '：' + a.note : ''}` : `商家已${APPROVE_TEXT[a.type]}${a.note ? '：' + a.note : ''}` });
    items.push({ time: A.fmt.date(a.createdAt), text: `会员提交${typeLabel}申请，原因：${a.reason}` });
    return items;
  }

  async function openDetail(id) {
    const d = A.drawer({ title: '售后详情', width: 560, content: A.skeleton(6) });
    const r = await A.api.fetchAfterSale(id);
    if (r.code !== 0) { d.body.innerHTML = A.empty(r.message || '售后记录不存在', { small: true, icon: 'alert-circle' }); return; }
    const a = r.data;
    const typeLabel = dict.afterSaleType[a.type];
    d.body.innerHTML = `
      <div class="cell-flex">${A.thumb(a.image, 'thumb-lg')}<div class="flex-1"><div class="strong">${A.esc(a.productName)}</div><div class="text-ter fs-12">${A.esc(a.spec)}</div></div>${A.afterSaleTag(a.status)}</div>
      <div class="divider"></div>
      ${A.desc([
        { label: '售后单号', value: a.id },
        { label: '售后类型', value: typeLabel },
        { label: '关联订单', html: true, value: `<a class="cell-link num" href="order-detail.html?id=${a.orderId}">${a.orderId}</a>` },
        { label: '申请会员', value: a.memberName },
        { label: '退款金额', value: A.fmt.money(a.amount) },
        { label: '申请时间', value: A.fmt.date(a.createdAt) }
      ])}
      <div class="form-item" style="margin:16px 0 0"><label class="form-label">申请原因</label><div>${A.esc(a.reason)}</div></div>
      ${a.note ? `<div class="form-item" style="margin:12px 0 0"><label class="form-label">处理说明</label><div>${A.esc(a.note)}</div></div>` : ''}
      <div class="divider"></div>
      <div class="desc-title">处理进度</div>
      ${A.timeline(timelineOf(a))}
      ${a.status === 'pending' ? `<div class="divider"></div><button class="btn btn-primary btn-block" data-act="process-in-drawer">${A.icon('check-circle', 14)}立即处理</button>` : ''}`;
    const btn = A.$('[data-act="process-in-drawer"]', d.body);
    if (btn) btn.addEventListener('click', () => { d.close(); openProcess(a); });
  }

  function bind() {
    A.on('#btn-search', 'click', () => { state.keyword = A.$('#kw').value.trim(); state.page = 1; load(); });
    A.on('#kw', 'keydown', e => { if (e.key === 'Enter') { state.keyword = A.$('#kw').value.trim(); state.page = 1; load(); } });
    A.on('#btn-export', 'click', exportCSV);
    A.delegate(page, '[data-act="process"]', 'click', (e, el) => { const a = byId(el.dataset.id); if (a) openProcess(a); });
    A.delegate(page, '[data-act="detail"]', 'click', (e, el) => openDetail(el.dataset.id));
  }

  renderShell();
  load();
})();
