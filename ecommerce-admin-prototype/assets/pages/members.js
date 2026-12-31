/* members.js —— 会员管理：KPI、关键字/等级/状态筛选、状态开关（二次确认）、调整等级、会员详情抽屉、CSV 导出 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const state = { page: 1, pageSize: 10, filters: { keyword: '', level: '', status: '' }, rows: [], total: 0, stats: null, loading: true };
  const byId = id => state.rows.find(m => m.id === Number(id));
  const levelOptions = () => Object.keys(dict.level).map(k => `<option value="${k}">${A.esc(dict.level[k])}</option>`).join('');
  const levelSelectOptions = () => Object.keys(dict.level).map(k => ({ value: k, label: dict.level[k] }));
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="kpi-grid reveal d1" id="member-kpis">${'<div class="skeleton-line skeleton-card" style="height:124px"></div>'.repeat(4)}</div>
      <div class="toolbar-card reveal d2">
        <div class="toolbar">
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="kw" placeholder="昵称 / 姓名 / 手机号"></label></div>
          <div class="toolbar-item"><label>等级</label><select class="select" id="level" aria-label="会员等级"><option value="">全部等级</option>${levelOptions()}</select></div>
          <div class="toolbar-item"><label>状态</label><select class="select" id="status" aria-label="会员状态"><option value="">全部状态</option><option value="normal">正常</option><option value="disabled">已禁用</option></select></div>
          <button class="btn btn-primary" id="btn-search">${A.icon('search', 14)}查询</button>
          <button class="btn" id="btn-reset">重置</button>
          <div class="spacer"></div>
          <button class="btn" id="btn-export">${A.icon('download', 14)}导出会员</button>
        </div>
      </div>
      <div class="table-card reveal d3">
        <div id="member-table"></div>
        <div class="table-footer"><span class="text-ter fs-12" id="member-hint"></span><div id="member-pager"></div></div>
      </div>`;
    renderTable(); renderPager(); renderHint();
    bind();
  }

  function renderKpis() {
    const s = state.stats; if (!s) return;
    const kpis = [
      { title: '会员总数', value: A.fmt.num(s.total), icon: 'users', tone: '', foot: '平台累计注册会员' },
      { title: '本月新增', value: A.fmt.num(s.newThisMonth), icon: 'user', tone: 'green', foot: '本月新注册会员' },
      { title: '付费会员', value: A.fmt.num(s.vipCount), icon: 'award', tone: 'orange', foot: '金卡及以上等级会员' },
      { title: '客单价', value: A.fmt.money(s.avgSpend), icon: 'wallet', tone: 'red', foot: '会员人均累计消费' }
    ];
    A.$('#member-kpis').innerHTML = kpis.map(k => `
      <div class="kpi">
        <div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div>
        <div class="kpi-value">${k.value}</div>
        <div class="kpi-foot">${k.foot}</div>
      </div>`).join('');
  }

  function renderTable() {
    A.table(A.$('#member-table'), {
      columns: [
        { title: '会员', render: m => `<div class="cell-flex">${A.avatar(m.nickname)}<div><div class="strong">${A.esc(m.nickname)}</div><div class="row-sub">${A.esc(m.realName)} · ID ${m.id}</div></div></div>` },
        { title: '手机', render: m => `<span class="num">${A.esc(A.fmt.phone(m.phone))}</span>` },
        { title: '等级', render: m => `<div class="cell-flex" style="flex-wrap:wrap">${A.levelTag(m.level)}${(m.tags || []).map(t => A.tag(t.color, t.text)).join('')}</div>` },
        { title: '积分', align: 'right', render: m => `<span class="num">${A.fmt.num(m.points)}</span>` },
        { title: '余额', align: 'right', render: m => `<span class="num">${A.fmt.money(m.balance)}</span>` },
        { title: '订单数', align: 'right', render: m => `<span class="num">${A.fmt.num(m.orderCount)}</span>` },
        { title: '累计消费', align: 'right', render: m => `<span class="num strong">${A.fmt.money(m.totalSpend)}</span>` },
        { title: '注册时间', render: m => `<span class="num text-sub">${A.fmt.day(m.registeredAt)}</span>` },
        { title: '状态', render: m => { const on = m.status === 'normal'; return `<div class="cell-flex">${A.statusDot(on ? 'green' : 'red', on ? '正常' : '已禁用')}<label class="switch" title="${on ? '点击禁用该会员' : '点击恢复该会员'}"><input type="checkbox" data-act="toggle" data-id="${m.id}" ${on ? 'checked' : ''} aria-label="${on ? '禁用' : '启用'}会员 ${A.esc(m.nickname)}"><span class="track"></span></label></div>`; } },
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

  /* 导出当前筛选条件下的全部会员（而非仅当前页） */
  async function exportCSV() {
    const f = state.filters;
    const r = await A.api.fetchMembers({ page: 1, pageSize: Math.max(state.total, 1), keyword: f.keyword, level: f.level, status: f.status });
    if (r.code !== 0) { A.toast.error(r.message || '会员导出失败'); return; }
    const list = r.data.list;
    if (!list.length) { A.toast.warning('当前筛选条件下没有可导出的会员'); return; }
    A.downloadCSV(`会员_${today()}.csv`, ['会员ID', '昵称', '姓名', '手机', '等级', '积分', '余额（元）', '订单数', '累计消费（元）', '注册时间', '状态'],
      list.map(m => [m.id, m.nickname, m.realName, m.phone, dict.level[m.level], m.points, m.balance, m.orderCount, m.totalSpend, m.registeredAt, m.status === 'normal' ? '正常' : '已禁用']));
    A.toast.success(`已导出 ${list.length} 位会员`);
  }

  async function toggleStatus(el) {
    const m = byId(el.dataset.id); if (!m) return;
    const next = el.checked ? 'normal' : 'disabled';
    const verb = next === 'normal' ? '启用' : '禁用';
    const yes = await A.confirm({
      title: `确认${verb}该会员？`,
      content: next === 'normal' ? `启用后「${A.esc(m.nickname)}」可正常登录、下单与领取优惠券。` : `禁用后「${A.esc(m.nickname)}」将无法登录下单，历史订单与余额不受影响。`,
      okText: verb, okType: next === 'normal' ? 'primary' : 'danger'
    });
    if (!yes) { el.checked = !el.checked; return; }
    const r = await A.api.updateMemberStatus(m.id, next);
    if (r.code !== 0) { el.checked = !el.checked; A.toast.error(r.message); return; }
    A.toast.success(`已${verb}会员「${m.nickname}」`);
    m.status = r.data.status; renderTable();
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
    const m = r.data.member, orders = r.data.orders;
    const addr = (m.addresses || [])[0];
    const recent = orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    d.body.innerHTML = `
      <div class="flex gap-16">
        ${A.avatar(m.nickname, 'avatar-lg')}
        <div class="flex-1">
          <div class="flex items-center gap-8" style="flex-wrap:wrap"><span class="fs-20 strong">${A.esc(m.nickname)}</span>${A.levelTag(m.level)}${m.status === 'normal' ? A.statusDot('green', '正常') : A.statusDot('red', '已禁用')}</div>
          <div class="flex gap-8 mt-8" style="flex-wrap:wrap">${(m.tags || []).map(t => A.tag(t.color, t.text)).join('')}</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="stat-row">
        <div class="stat"><div class="stat-label">余额</div><div class="stat-value">${A.fmt.money(m.balance)}</div></div>
        <div class="stat"><div class="stat-label">积分</div><div class="stat-value">${A.fmt.num(m.points)}</div></div>
        <div class="stat"><div class="stat-label">订单数</div><div class="stat-value">${A.fmt.num(m.orderCount)}</div></div>
        <div class="stat"><div class="stat-label">累计消费</div><div class="stat-value">${A.fmt.money(m.totalSpend)}</div></div>
      </div>
      <div class="divider"></div>
      ${A.desc([
        { label: '姓名', value: m.realName },
        { label: '手机', value: A.fmt.phone(m.phone) },
        { label: '邮箱', value: m.email },
        { label: '注册时间', value: A.fmt.date(m.registeredAt) },
        { label: '最近登录', value: `${A.fmt.date(m.lastLoginAt)}（${A.fmt.rel(m.lastLoginAt)}）` },
        { label: '地址', value: addr ? `${addr.name} ${A.fmt.phone(addr.phone)} ${addr.full}` : '暂无收货地址' }
      ])}
      <div class="desc-title mt-16">最近订单 <span class="text-ter fs-12" style="font-weight:400">共 ${orders.length} 笔，展示最近 ${recent.length} 笔</span></div>
      <div id="member-orders"></div>`;
    A.table(A.$('#member-orders', d.body), {
      columns: [
        { title: '订单号', render: o => `<a class="cell-link num" href="order-detail.html?id=${o.id}">${o.id}</a>` },
        { title: '金额', align: 'right', render: o => `<span class="num">${A.fmt.money(o.payAmount)}</span>` },
        { title: '状态', render: o => A.orderTag(o.status) },
        { title: '下单时间', render: o => `<span class="num text-sub">${A.fmt.date(o.createdAt, 'MM-DD HH:mm')}</span>` }
      ],
      rows: recent, rowKey: 'id', emptyText: '暂无订单', emptyIcon: 'shopping-cart'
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
