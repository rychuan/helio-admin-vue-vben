/* members.js —— 会员管理：KPI、关键字/等级/状态筛选、状态开关、调整等级、会员详情抽屉、CSV 导出 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  /* 环比为演示用固定值（接口 stats 未提供同比数据） */
  const DELTA = { total: 12.4, newThisMonth: 8.6, vipCount: 5.2, avgSpend: -1.8 };
  const state = { page: 1, pageSize: 10, filters: { keyword: '', level: '', status: '' }, rows: [], total: 0, stats: null, loading: true };
  const byId = id => state.rows.find(m => m.id === Number(id));
  const levelOptions = () => Object.keys(dict.level).map(k => `<option value="${k}">${A.esc(dict.level[k])}</option>`).join('');
  const levelSelectOptions = () => Object.keys(dict.level).map(k => ({ value: k, label: dict.level[k] }));
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="kpi-grid reveal d1" id="member-kpis">${'<div class="skeleton-line skeleton-card" style="height:128px"></div>'.repeat(4)}</div>
      <div class="table-card reveal d2">
        <div class="toolbar">
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="kw" placeholder="昵称 / 姓名 / 手机号"></label></div>
          <div class="toolbar-item"><label>等级</label><select class="select" id="level"><option value="">全部等级</option>${levelOptions()}</select></div>
          <div class="toolbar-item"><label>状态</label><select class="select" id="status"><option value="">全部状态</option><option value="normal">正常</option><option value="disabled">已禁用</option></select></div>
          <button class="btn btn-primary" id="btn-search">${A.icon('search', 14)}查询</button>
          <button class="btn" id="btn-reset">重置</button>
          <div class="spacer"></div>
          <button class="btn" id="btn-export">${A.icon('download', 14)}导出会员</button>
        </div>
        <div id="member-table"></div>
        <div class="table-footer"><span class="text-ter fs-12" id="member-hint"></span><div id="member-pager"></div></div>
      </div>`;
    renderTable(); renderPager(); renderHint();
    bind();
  }

  function renderKpis() {
    const s = state.stats; if (!s) return;
    const kpis = [
      { title: '会员总数', value: A.fmt.num(s.total), icon: 'users', tone: '', delta: DELTA.total },
      { title: '本月新增', value: A.fmt.num(s.newThisMonth), icon: 'user', tone: 'green', delta: DELTA.newThisMonth },
      { title: '付费会员数', value: A.fmt.num(s.vipCount), icon: 'award', tone: 'orange', delta: DELTA.vipCount },
      { title: '平均消费', value: A.fmt.money(s.avgSpend), icon: 'wallet', tone: 'red', delta: DELTA.avgSpend, good: 'up' }
    ];
    A.$('#member-kpis').innerHTML = kpis.map(k => `
      <div class="kpi">
        <div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div>
        <div class="kpi-value">${k.value}</div>
        <div class="kpi-foot">${A.delta(k.delta, { good: k.good || 'up' })}<span>较上月</span></div>
      </div>`).join('');
  }

  function renderTable() {
    A.table(A.$('#member-table'), {
      columns: [
        { title: '会员', render: m => `<div class="cell-flex">${A.avatar(m.nickname)}<div><div class="strong">${A.esc(m.nickname)}</div><div class="row-sub">${A.esc(m.realName)} · ID ${m.id}</div></div></div>` },
        { title: '手机', render: m => `<span class="num">${A.esc(m.phone)}</span>` },
        { title: '等级', render: m => A.levelTag(m.level) },
        { title: '积分', align: 'right', render: m => `<span class="num">${A.fmt.num(m.points)}</span>` },
        { title: '余额', align: 'right', render: m => `<span class="num">${A.fmt.money(m.balance)}</span>` },
        { title: '订单数', align: 'right', render: m => `<span class="num">${A.fmt.num(m.orderCount)}</span>` },
        { title: '累计消费', align: 'right', render: m => `<span class="num strong">${A.fmt.money(m.totalSpend)}</span>` },
        { title: '最近登录', render: m => `<span class="text-sub" title="${A.esc(m.lastLoginAt)}">${A.fmt.rel(m.lastLoginAt)}</span>` },
        { title: '状态', render: m => `<div class="cell-flex"><label class="switch" title="${m.status === 'normal' ? '点击禁用该会员' : '点击恢复该会员'}"><input type="checkbox" data-act="toggle" data-id="${m.id}" ${m.status === 'normal' ? 'checked' : ''}><span class="track"></span></label><span class="fs-12 ${m.status === 'normal' ? 'text-success' : 'text-ter'}">${m.status === 'normal' ? '正常' : '已禁用'}</span></div>` },
        { title: '操作', render: m => `<div class="cell-actions"><button class="btn btn-link" data-act="detail" data-id="${m.id}">详情</button><button class="btn btn-link" data-act="level" data-id="${m.id}">调整等级</button></div>` }
      ],
      rows: state.rows, rowKey: 'id', loading: state.loading, emptyText: '暂无会员', emptyIcon: 'users'
    });
  }

  function renderPager() { A.pagination(A.$('#member-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; load(); } }); }
  function renderHint() { A.$('#member-hint').textContent = `当前筛选共 ${A.fmt.num(state.total)} 位会员`; }

  async function load() {
    state.loading = true; renderTable();
    const f = state.filters;
    const r = await A.api.fetchMembers({ page: state.page, pageSize: state.pageSize, keyword: f.keyword, level: f.level, status: f.status });
    if (r.code !== 0) { state.loading = false; state.rows = []; renderTable(); A.toast.error(r.message || '会员数据加载失败'); return; }
    state.rows = r.data.list; state.total = r.data.total; state.stats = r.data.stats;
    state.loading = false;
    renderKpis(); renderTable(); renderPager(); renderHint();
  }

  /* ---------- 交互 ---------- */
  function applyFilters() {
    state.filters = { keyword: A.$('#kw').value.trim(), level: A.$('#level').value, status: A.$('#status').value };
    state.page = 1; load();
  }

  function exportCSV() {
    if (!state.rows.length) { A.toast.warning('当前页没有可导出的会员'); return; }
    A.downloadCSV(`会员_${today()}.csv`, ['会员ID', '昵称', '真实姓名', '手机', '等级', '积分', '余额', '订单数', '累计消费', '注册时间', '状态'],
      state.rows.map(m => [m.id, m.nickname, m.realName, m.phone, dict.level[m.level], m.points, m.balance, m.orderCount, m.totalSpend, m.registeredAt, m.status === 'normal' ? '正常' : '已禁用']));
    A.toast.success(`已导出当前页 ${state.rows.length} 位会员`);
  }

  async function toggleStatus(el) {
    const m = byId(el.dataset.id); if (!m) return;
    const next = el.checked ? 'normal' : 'disabled';
    const r = await A.api.updateMemberStatus(m.id, next);
    if (r.code !== 0) { el.checked = !el.checked; A.toast.error(r.message); return; }
    A.toast.success(`已${next === 'normal' ? '启用' : '禁用'}会员「${m.nickname}」`);
    m.status = next; renderTable();
  }

  function openLevelModal(m) {
    A.formModal({
      title: '调整会员等级', width: 480, okText: '保存',
      extraHtml: `<div class="cell-flex" style="margin-bottom:20px">${A.avatar(m.nickname)}<div><div class="strong">${A.esc(m.nickname)}</div><div class="text-ter fs-12">当前等级：${A.esc(dict.level[m.level])} · 累计消费 ${A.fmt.money(m.totalSpend)}</div></div></div>`,
      fields: [{ name: 'level', label: '会员等级', type: 'select', required: true, options: levelSelectOptions(), tip: '等级调整后立即生效，会员权益按新等级执行' }],
      values: { level: m.level },
      onOk: async v => {
        if (Number(v.level) === m.level) { A.toast.info('会员等级未变更'); return; }
        const r = await A.api.updateMemberLevel(m.id, v.level);
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(`已将「${m.nickname}」调整为${dict.level[v.level]}`); load();
      }
    });
  }

  async function openDetail(id) {
    const d = A.drawer({ title: '会员详情', width: 640, content: A.skeleton(6) });
    const r = await A.api.fetchMember(id);
    if (r.code !== 0) { d.body.innerHTML = A.empty(r.message || '会员不存在', { small: true, icon: 'alert-circle' }); return; }
    const m = r.data.member, orders = r.data.orders, stats = r.data.stats;
    d.body.innerHTML = `
      <div class="flex gap-16">
        ${A.avatar(m.nickname, 'avatar-lg')}
        <div class="flex-1">
          <div class="flex items-center gap-8"><span class="fs-20 strong">${A.esc(m.nickname)}</span>${A.levelTag(m.level)}${m.status === 'normal' ? A.tag('green', '正常') : A.tag('gray', '已禁用')}</div>
          <div class="text-sub mt-8">${A.esc(m.realName)} · <span class="num">${A.esc(m.phone)}</span> · ${A.esc(m.email)}</div>
          <div class="flex gap-8 mt-8">${m.tags.map(t => A.tag(t.color, t.text)).join('')}</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="stat-row">
        ${[['积分', A.fmt.num(stats.points)], ['余额', A.fmt.money(m.balance)], ['订单数', A.fmt.num(m.orderCount)], ['累计消费', A.fmt.money(m.totalSpend)], ['优惠券', A.fmt.num(stats.couponCount)], ['收藏数', A.fmt.num(stats.favoriteCount)]]
          .map(s => `<div class="stat"><div class="stat-label">${s[0]}</div><div class="stat-value">${s[1]}</div></div>`).join('')}
      </div>
      <div class="divider"></div>
      ${A.desc([
        { label: '会员ID', value: m.id },
        { label: '注册时间', value: A.fmt.date(m.registeredAt) },
        { label: '最近登录', value: A.fmt.rel(m.lastLoginAt) },
        { label: '邮箱', value: m.email }
      ])}
      <div class="desc-title mt-16">收货地址</div>
      ${m.addresses.length ? m.addresses.map(a => `<div class="list-row">${A.icon('map-pin', 14)}<div class="flex-1"><div>${A.esc(a.name)} <span class="text-ter fs-12 num">${A.esc(A.fmt.phone(a.phone))}</span></div><div class="text-sub fs-12">${A.esc(a.full)}</div></div></div>`).join('') : '<div class="text-ter">暂无收货地址</div>'}
      <div class="desc-title mt-16">最近订单 <span class="text-ter fs-12" style="font-weight:400">共 ${orders.length} 笔</span></div>
      <div id="member-orders"></div>`;
    A.table(A.$('#member-orders', d.body), {
      columns: [
        { title: '订单号', render: o => `<a class="cell-link num" href="order-detail.html?id=${o.id}">${o.id}</a>` },
        { title: '金额', align: 'right', render: o => `<span class="num">${A.fmt.money(o.payAmount)}</span>` },
        { title: '状态', render: o => A.orderTag(o.status) },
        { title: '下单时间', render: o => `<span class="num text-sub">${A.fmt.date(o.createdAt, 'MM-DD HH:mm')}</span>` }
      ],
      rows: orders, rowKey: 'id', emptyText: '暂无订单', emptyIcon: 'shopping-cart'
    });
  }

  function bind() {
    A.on('#btn-search', 'click', applyFilters);
    A.on('#kw', 'keydown', e => { if (e.key === 'Enter') applyFilters(); });
    A.on('#btn-reset', 'click', () => { A.$('#kw').value = ''; A.$('#level').value = ''; A.$('#status').value = ''; applyFilters(); });
    A.on('#btn-export', 'click', exportCSV);
    A.delegate(page, 'input[data-act="toggle"]', 'change', (e, el) => toggleStatus(el));
    A.delegate(page, '[data-act="detail"]', 'click', (e, el) => openDetail(el.dataset.id));
    A.delegate(page, '[data-act="level"]', 'click', (e, el) => { const m = byId(el.dataset.id); if (m) openLevelModal(m); });
  }

  renderShell();
  load();
})();
