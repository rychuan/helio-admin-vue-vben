/* finance.js —— 财务对账：资金概览 KPI、收支明细（类型/状态筛选、分页、导出）、提现记录与申请提现、月度对账单 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { summary: null, list: [], total: 0, withdrawals: [], statements: [], tab: 'transactions', type: 'all', status: '', page: 1, pageSize: 10, txnLoading: false, fresh: true };
  const TYPES = [{ key: 'all', label: '全部' }, { key: 'income', label: '销售收入' }, { key: 'refund', label: '退款' }, { key: 'withdraw', label: '提现' }, { key: 'fee', label: '服务费' }];
  const TABS = [{ key: 'transactions', label: '收支明细' }, { key: 'withdrawals', label: '提现记录' }, { key: 'statements', label: '对账单' }];
  const ACCOUNTS = [{ value: '招商银行 尾号 8821', label: '招商银行 尾号 8821（对公账户）' }, { value: '支付宝企业账户', label: '支付宝企业账户' }];
  /* 收入为正、退款/服务费/提现为负：按类型统一符号，保证展示与导出口径一致 */
  const signed = t => (t.type === 'income' ? Math.abs(t.amount) : -Math.abs(t.amount));
  const amountCell = n => (n >= 0 ? `<span class="text-success num strong">+${A.fmt.money(n)}</span>` : `<span class="text-danger num strong">-${A.fmt.money(-n)}</span>`);
  const STATUS = { done: () => A.tag('green', '已完成', 'check-circle'), pending: () => A.tag('orange', '处理中', 'clock') };
  const WD_STATUS = { pending: () => A.tag('orange', '处理中', 'clock'), done: () => A.tag('green', '已到账', 'check-circle'), rejected: () => A.tag('red', '已驳回', 'x-circle') };
  const tagOf = (map, key) => (map[key] || (() => A.tag('gray', key)))();
  const sum = (list, k) => list.reduce((t, x) => t + x[k], 0);
  const today = () => new Date().toISOString().slice(0, 10);

  function skeleton() {
    page.innerHTML = A.pageHeader('财务对账', '收支明细、提现记录与月度对账单', '<div class="skeleton-line" style="width:96px;height:32px;margin:0"></div>')
      + A.skeletonGrid(4, 120) + '<div style="height:16px"></div><div class="card"><div class="skeleton-line" style="width:240px;height:20px;margin:16px 24px"></div>' + A.skeleton(8, { widths: [60, 80, 40] }) + '</div>';
  }

  function renderError(msg) {
    page.innerHTML = A.pageHeader('财务对账', '收支明细、提现记录与月度对账单', '')
      + `<div class="card">${A.empty('财务数据加载失败', { icon: 'alert-triangle', desc: msg || '请稍后重试', action: '<button type="button" class="btn btn-primary" id="btn-retry">重新加载</button>' })}</div>`;
    A.on('#btn-retry', 'click', loadAll);
  }

  function render() {
    if (!state.summary) { skeleton(); return; }
    const s = state.summary, pending = state.withdrawals.filter(w => w.status === 'pending');
    const kpis = [
      { title: '总收入', value: A.fmt.money(s.income), icon: 'banknote', tone: '', foot: '统计期内订单支付成功金额' },
      { title: '退款支出', value: A.fmt.money(s.refund), icon: 'rotate-ccw', tone: 'red', foot: '售后退款累计支出' },
      { title: '已提现', value: A.fmt.money(s.withdraw), icon: 'credit-card', tone: 'orange', foot: `其中 ${pending.length} 笔处理中，合计 ${A.fmt.money(sum(pending, 'amount'))}` },
      { title: '可提现余额', value: A.fmt.money(s.balance), icon: 'wallet', tone: 'green', foot: '可申请提现至对公账户' }
    ];
    page.innerHTML = `
      ${A.pageHeader('财务对账', '收支明细、提现记录与月度对账单', `<button type="button" class="btn btn-primary" id="btn-withdraw">${A.icon('plus', 14)}申请提现</button>`)}
      <div class="kpi-grid">${kpis.map((k, i) => `<div class="kpi ${state.fresh ? 'reveal d' + (i + 1) : ''}">
          <div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div>
          <div class="kpi-value">${k.value}</div>
          <div class="kpi-foot"><span>${k.foot}</span></div>
        </div>`).join('')}</div>
      <div class="card tabs-card table-card ${state.fresh ? 'reveal d2' : ''}">
        <div id="tabs"></div>
        <div id="panel"></div>
      </div>`;
    mountTabs();
    renderPanel();
    A.on('#btn-withdraw', 'click', openWithdraw);
    state.fresh = false;
  }

  /* A.tabs 内部以初始 active 判断是否触发 onChange，切换后需重新挂载以更新高亮并保持可再次切回 */
  function mountTabs() {
    const el = A.$('#tabs');
    TABS[1].count = state.withdrawals.length;
    A.tabs(el, TABS, state.tab, k => { state.tab = k; mountTabs(); renderPanel(); });
  }

  function renderPanel() {
    const panel = A.$('#panel');
    if (state.tab === 'transactions') renderTxn(panel);
    else if (state.tab === 'withdrawals') renderWithdraw(panel);
    else renderStatements(panel);
  }

  /* ---------- 收支明细 ---------- */
  function renderTxn(panel) {
    panel.innerHTML = `
      <div class="toolbar">
        <div id="type-seg"></div>
        <select class="select w-sm" id="status-sel" aria-label="状态筛选">
          <option value="">全部状态</option>
          <option value="done" ${state.status === 'done' ? 'selected' : ''}>已完成</option>
          <option value="pending" ${state.status === 'pending' ? 'selected' : ''}>处理中</option>
        </select>
        <span class="spacer"></span>
        <button type="button" class="btn" id="btn-export">${A.icon('download', 14)}导出明细</button>
      </div>
      <div id="txn-table"></div>
      <div class="table-footer"><span class="text-ter fs-12">${TYPES.find(t => t.key === state.type).label} · 共 ${A.fmt.num(state.total)} 条</span><div id="txn-pager"></div></div>`;
    A.segmented(A.$('#type-seg'), TYPES, state.type, k => { state.type = k; state.page = 1; loadTxns(); });
    A.on('#status-sel', 'change', e => { state.status = e.target.value; state.page = 1; loadTxns(); });
    A.on('#btn-export', 'click', exportTxns);
    A.table(A.$('#txn-table'), {
      columns: [
        { title: '流水号', width: 190, render: r => `<span class="num">${A.esc(r.id)}</span>` },
        { title: '时间', width: 150, render: r => `<span class="num">${A.fmt.date(r.time)}</span>` },
        { title: '类型', render: r => A.txnTag(r.type) },
        { title: '金额', align: 'right', width: 150, render: r => amountCell(signed(r)) },
        { title: '关联订单', width: 190, render: r => (r.orderId ? `<a class="cell-link num" href="order-detail.html?id=${encodeURIComponent(r.orderId)}">${A.esc(r.orderId)}</a>` : '<span class="text-ter">-</span>') },
        { title: '支付方式', key: 'method' },
        { title: '状态', render: r => tagOf(STATUS, r.status) },
        { title: '备注', render: r => `<span class="text-sub">${A.esc(r.remark)}</span>` }
      ],
      rows: state.list, rowKey: 'id', loading: state.txnLoading, emptyText: '暂无符合条件的收支记录'
    });
    A.pagination(A.$('#txn-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; loadTxns(); } });
  }

  async function loadTxns() {
    state.txnLoading = true; renderPanel();
    const r = await A.api.fetchTransactions({ page: state.page, pageSize: state.pageSize, type: state.type, status: state.status });
    state.txnLoading = false;
    if (r.code !== 0) { A.toast.error(r.message); renderPanel(); return; }
    state.list = r.data.list; state.total = r.data.total; state.summary = r.data.summary;
    render();
  }

  async function exportTxns() {
    const r = await A.api.fetchTransactions({ page: 1, pageSize: Math.max(state.total, 1), type: state.type, status: state.status });
    if (r.code !== 0) { A.toast.error(r.message); return; }
    const rows = r.data.list.map(t => [t.id, t.time, A.db.dict.txnType[t.type] || t.type, signed(t).toFixed(2), t.orderId || '', t.method, t.status === 'done' ? '已完成' : '处理中', t.remark]);
    A.downloadCSV(`收支明细_${today()}.csv`, ['流水号', '时间', '类型', '金额（元）', '关联订单', '支付方式', '状态', '备注'], rows);
    A.toast.success(`已导出 ${rows.length} 条收支明细`);
  }

  /* ---------- 提现记录 / 申请提现 ---------- */
  function renderWithdraw(panel) {
    const list = state.withdrawals, pending = list.filter(w => w.status === 'pending'), done = list.filter(w => w.status === 'done');
    panel.innerHTML = `
      <div class="toolbar"><span class="text-sub fs-12">共 ${A.fmt.num(list.length)} 笔提现，${pending.length} 笔处理中，累计到账 ${A.fmt.money(sum(done, 'amount'))}</span><span class="spacer"></span><button type="button" class="btn btn-primary" id="btn-withdraw-tab">${A.icon('plus', 14)}申请提现</button></div>
      <div id="wd-table"></div>`;
    A.table(A.$('#wd-table'), {
      columns: [
        { title: '提现单号', render: r => `<span class="num">${A.esc(r.id)}</span>` },
        { title: '金额', align: 'right', render: r => `<span class="num strong">${A.fmt.money(r.amount)}</span>` },
        { title: '提现账户', key: 'account' },
        { title: '状态', render: r => tagOf(WD_STATUS, r.status) },
        { title: '申请时间', render: r => `<span class="num">${A.fmt.date(r.appliedAt)}</span>` },
        { title: '到账时间', render: r => (r.status === 'done' && r.doneAt ? `<span class="num">${A.fmt.date(r.doneAt)}</span>` : '<span class="text-ter">-</span>') }
      ],
      rows: list, rowKey: 'id', emptyText: '暂无提现记录'
    });
    A.on('#btn-withdraw-tab', 'click', openWithdraw);
  }

  function openWithdraw() {
    const balance = state.summary.balance;
    A.formModal({
      title: '申请提现', width: 480, okText: '确认提现',
      fields: [
        { name: 'amount', label: '提现金额', type: 'number', required: true, min: 1, minMessage: '提现金额最低 1 元', placeholder: '请输入提现金额', tip: `当前可提现余额 ${A.fmt.money(balance)}，提交后 1-3 个工作日到账`, validator: v => (Number(v) > balance ? `超出可提现余额（${A.fmt.money(balance)}）` : true) },
        { name: 'account', label: '提现账户', type: 'select', required: true, placeholder: '请选择提现账户', options: ACCOUNTS }
      ],
      onOk: async values => {
        const r = await A.api.requestWithdraw({ amount: values.amount, account: values.account });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success('提现申请已提交，等待财务审核');
        await loadAll();
      }
    });
  }

  /* ---------- 对账单 ---------- */
  function renderStatements(panel) {
    const list = state.statements;
    panel.innerHTML = `
      <div class="toolbar"><span class="text-sub fs-12">共 ${list.length} 个账期，金额单位：元</span><span class="spacer"></span><button type="button" class="btn" id="btn-export-st">${A.icon('download', 14)}导出对账单</button></div>
      <div id="st-table"></div>
      <div style="padding:0 24px 16px"><div class="alert-bar" style="margin:0">${A.icon('info', 16)}<span>对账单按自然月生成，数据仅供参考。</span></div></div>`;
    A.table(A.$('#st-table'), {
      columns: [
        { title: '账期', render: r => `<span class="num strong">${A.esc(r.month)}</span>` },
        { title: '收入', align: 'right', render: r => `<span class="num text-success">${A.fmt.money(r.income)}</span>` },
        { title: '退款', align: 'right', render: r => `<span class="num text-danger">${A.fmt.money(r.refund)}</span>` },
        { title: '手续费', align: 'right', render: r => `<span class="num text-danger">${A.fmt.money(r.fee)}</span>` },
        { title: '净收入', align: 'right', render: r => `<span class="num strong">${A.fmt.money(r.net)}</span>` }
      ],
      rows: list, rowKey: 'id', emptyText: '暂无对账单'
    });
    A.on('#btn-export-st', 'click', () => {
      A.downloadCSV(`对账单_${today()}.csv`, ['账期', '收入（元）', '退款（元）', '手续费（元）', '净收入（元）'], list.map(x => [x.month, x.income, x.refund, x.fee, x.net]));
      A.toast.success('对账单已导出');
    });
  }

  /* ---------- 数据加载 ---------- */
  async function loadAll() {
    const [t, w, st] = await Promise.all([
      A.api.fetchTransactions({ page: state.page, pageSize: state.pageSize, type: state.type, status: state.status }),
      A.api.fetchWithdrawals(), A.api.fetchStatements()
    ]);
    if (t.code !== 0 || w.code !== 0 || st.code !== 0) {
      const msg = [t, w, st].find(r => r.code !== 0).message;
      if (state.summary) A.toast.error(msg); else renderError(msg);
      return;
    }
    state.list = t.data.list; state.total = t.data.total; state.summary = t.data.summary;
    state.withdrawals = w.data; state.statements = st.data;
    render();
  }

  (async () => { skeleton(); await loadAll(); })();
})();
