/* dashboard.js —— 运营总览：KPI、销售趋势(7/30日切换)、品类占比、快捷入口、待办、热销榜、最新订单、通知 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { range: '30d', data: null, todos: [], hideAlert: false };

  const pad = n => String(n).padStart(2, '0');
  function greeting() { const d = new Date(); const h = d.getHours(); const g = h < 6 ? '凌晨好' : h < 12 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'; return `${g}，${A.db.user.name}！今天是 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日，祝您生意兴隆。`; }

  function render(loading) {
    const d = state.data;
    if (loading) {
      page.innerHTML = A.pageHeader('运营总览', greeting(), `<button class="btn" id="btn-refresh">${A.icon('refresh-cw', 14)}刷新</button><button class="btn btn-primary" id="btn-export">${A.icon('download', 14)}导出日报</button>`) + A.skeletonGrid(4, 128) + '<div style="height:16px"></div>' + A.skeletonGrid(1, 360);
      return;
    }
    const k = d.kpi, kd = d.kpiDelta;
    const kpis = [
      { title: '本月 GMV', value: A.fmt.money(k.gmv), icon: 'wallet', tone: '', delta: kd.gmv, foot: '较上月同期' },
      { title: '本月订单数', value: A.fmt.num(k.orders), icon: 'shopping-cart', tone: 'green', delta: kd.orders, foot: '较上月同期' },
      { title: '本月退款金额', value: A.fmt.money(k.refund), icon: 'rotate-ccw', tone: 'red', delta: kd.refund, good: 'down', foot: '较上月同期（下降为好）' },
      { title: '待发货订单', value: A.fmt.num(d.pendingShip), icon: 'truck', tone: 'orange', link: 'orders.html?status=pending_ship', foot: '其中 8 笔需在今日发出' }
    ];
    const trend = state.range === '7d' ? d.trend30.slice(-7) : d.trend30;
    const total = trend.reduce((s, t) => s + t.gmv, 0);
    page.innerHTML = `
      ${A.pageHeader('运营总览', greeting(), `<button class="btn" id="btn-refresh">${A.icon('refresh-cw', 14)}刷新</button><button class="btn btn-primary" id="btn-export">${A.icon('download', 14)}导出日报</button>`)}
      ${d.lowStock && !state.hideAlert ? `<div class="alert-bar warning reveal">${A.icon('alert-triangle', 16)}<span>当前有 <b>${d.lowStock}</b> 个 SKU 库存低于预警值，${d.pendingAfterSale} 条售后申请待处理，请及时跟进。</span><a href="inventory.html" style="margin-left:8px">查看库存</a><a href="after-sales.html" style="margin-left:8px">处理售后</a><span class="close" id="alert-close">${A.icon('x', 14)}</span></div>` : ''}
      <div class="kpi-grid">${kpis.map((x, i) => `<div class="kpi reveal d${i + 1} ${x.link ? 'card-hover' : ''}" ${x.link ? `style="cursor:pointer" data-link="${x.link}"` : ''}>
          <div class="kpi-head"><span>${x.title}</span><span class="kpi-icon ${x.tone}">${A.icon(x.icon, 20)}</span></div>
          <div class="kpi-value">${x.value}</div>
          <div class="kpi-foot">${x.delta !== undefined ? A.delta(x.delta, { good: x.good || 'up' }) : ''}<span>${x.foot}</span></div>
        </div>`).join('')}</div>
      <div class="grid-2-1">
        <div class="card reveal d1"><div class="card-head"><div class="card-title">${A.icon('trending-up')}销售趋势</div><div class="card-extra"><div id="range-seg"></div></div></div>
          <div class="card-body"><div style="display:flex;gap:32px;margin-bottom:16px" class="stat-row"><div class="stat"><div class="stat-label">${state.range === '7d' ? '近 7 日' : '近 30 日'} GMV</div><div class="stat-value">${A.fmt.compact(total)}<small>元</small></div></div><div class="stat"><div class="stat-label">日均 GMV</div><div class="stat-value">${A.fmt.compact(total / trend.length)}<small>元</small></div></div><div class="stat"><div class="stat-label">峰值</div><div class="stat-value">${A.fmt.compact(Math.max(...trend.map(t => t.gmv)))}<small>元</small></div></div></div><div id="trend-chart"></div></div></div>
        <div class="card reveal d2"><div class="card-head"><div class="card-title">${A.icon('pie-chart')}品类销售占比</div><a class="btn-link" href="analytics.html">详情</a></div><div class="card-body"><div id="cat-chart"></div></div></div>
      </div>
      <div class="grid-3 mt-16">
        <div class="card reveal d2"><div class="card-head"><div class="card-title">${A.icon('zap')}快捷入口</div></div><div class="card-body"><div class="quick-nav-grid">
          ${[['package', '商品管理', 'products.html'], ['shopping-cart', '订单管理', 'orders.html'], ['rotate-ccw', '售后管理', 'after-sales.html'], ['archive', '库存管理', 'inventory.html'], ['truck', '物流管理', 'logistics.html'], ['users', '会员管理', 'members.html'], ['megaphone', '营销活动', 'marketing.html'], ['bar-chart-3', '数据分析', 'analytics.html']].map(q => `<a class="quick-nav-item" href="${q[2]}">${A.icon(q[0], 22)}<span>${q[1]}</span></a>`).join('')}
        </div></div></div>
        <div class="card reveal d3"><div class="card-head"><div class="card-title">${A.icon('clipboard-list')}待办事项</div><span class="tag tag-orange">${state.todos.filter(t => !t.done).length} 项待处理</span></div><div class="card-body" style="padding-top:8px;padding-bottom:8px" id="todo-list">
          ${state.todos.length ? state.todos.map(t => `<div class="todo-item ${t.done ? 'done' : ''}" data-id="${t.id}"><span class="todo-check" data-act="toggle"></span><span class="todo-title ${t.level === 'high' && !t.done ? 'strong' : ''}">${t.level === 'high' && !t.done ? '<span class="tag tag-red" style="margin-right:8px">紧急</span>' : ''}${A.esc(t.title)}</span><span class="todo-time">${A.esc(t.time)}</span></div>`).join('') : A.empty('待办已全部完成', { small: true, icon: 'check-circle' })}
        </div></div>
        <div class="card reveal d4"><div class="card-head"><div class="card-title">${A.icon('award')}热销商品 TOP 6</div><a class="btn-link" href="products.html?sort=sales">更多</a></div><div class="card-body rank-list" style="padding-top:8px;padding-bottom:8px">
          ${d.hotProducts.map((p, i) => `<a class="rank-item" href="product-detail.html?id=${p.id}"><span class="rank-no ${i < 3 ? 'top-' + (i + 1) : ''}">${i + 1}</span><div class="rank-meta"><div class="rank-title">${A.esc(p.name)}</div><div class="rank-sub">销量 ${A.fmt.num(p.sales)} 件</div></div><span class="rank-value">${A.fmt.compact(p.gmv)}</span></a>`).join('')}
        </div></div>
      </div>
      <div class="grid-2-1 mt-16">
        <div class="card reveal d4"><div class="card-head"><div class="card-title">${A.icon('inbox')}最新订单</div><a class="btn-link" href="orders.html">查看全部 ${A.icon('arrow-right', 12)}</a></div><div class="card-body no-pad"><div id="recent-orders"></div></div></div>
        <div class="card reveal d5"><div class="card-head"><div class="card-title">${A.icon('bell')}通知公告</div><a class="btn-link" href="#" id="notice-all-read">全部已读</a></div><div class="card-body" style="padding-top:8px;padding-bottom:8px" id="notice-list">
          ${d.notices.map(n => `<div class="list-row notice-row ${n.read ? '' : 'unread'}" data-link="${n.link || '#'}"><span class="notice-icon" style="width:32px;height:32px;border-radius:4px;display:flex;align-items:center;justify-content:center;background:var(--surface-3);color:var(--primary)">${A.icon(n.type === 'order' ? 'shopping-cart' : n.type === 'after-sale' ? 'rotate-ccw' : n.type === 'stock' ? 'archive' : n.type === 'report' ? 'bar-chart-3' : 'info', 16)}</span><div class="flex-1" style="min-width:0"><div style="color:var(--text);font-size:13px;${n.read ? '' : 'font-weight:500'}">${A.esc(n.title)}</div><div class="text-ter fs-12">${A.esc(n.time)}</div></div>${n.read ? '' : '<span class="badge-dot" style="background:var(--danger);margin:0"></span>'}</div>`).join('')}
        </div></div>
      </div>`;
    renderCharts();
    bind();
  }

  function renderCharts() {
    const d = state.data; const trend = state.range === '7d' ? d.trend30.slice(-7) : d.trend30;
    A.segmented(A.$('#range-seg'), [{ key: '7d', label: '近 7 日' }, { key: '30d', label: '近 30 日' }], state.range, k => { state.range = k; render(false); });
    A.chart.line(A.$('#trend-chart'), { labels: trend.map(t => t.date), series: [{ name: 'GMV', data: trend.map(t => t.gmv), color: 'var(--chart-1)' }, { name: '订单数', data: trend.map(t => t.orders), color: 'var(--chart-2)', axis: 'right', dash: true }], yFmt: v => A.fmt.compact(v) });
    A.chart.donut(A.$('#cat-chart'), { data: d.categoryShare, size: 170, centerLabel: '总销售额', centerValue: A.fmt.compact(d.categoryShare.reduce((s, c) => s + c.value, 0)) });
    A.table(A.$('#recent-orders'), { columns: [{ title: '订单号', render: r => `<a class="cell-link" href="order-detail.html?id=${r.id}">${r.id}</a>` }, { title: '会员', render: r => `<div class="cell-flex">${A.avatar(r.memberName, 'avatar-sm')}<span>${A.esc(r.memberName)}</span></div>` }, { title: '金额', align: 'right', render: r => `<span class="num strong">${A.fmt.money(r.payAmount)}</span>` }, { title: '状态', render: r => A.orderTag(r.status) }, { title: '下单时间', render: r => `<span class="text-ter num">${A.fmt.date(r.createdAt, 'MM-DD HH:mm')}</span>` }], rows: state.orders, rowKey: 'id' });
  }

  function bind() {
    A.on('#btn-refresh', 'click', load);
    A.on('#alert-close', 'click', () => { state.hideAlert = true; render(false); });
    A.on('#btn-export', 'click', () => {
      const d = state.data;
      A.downloadCSV(`运营日报_${new Date().toISOString().slice(0, 10)}.csv`, ['指标', '数值', '环比'], [['本月 GMV', d.kpi.gmv, d.kpiDelta.gmv + '%'], ['本月订单数', d.kpi.orders, d.kpiDelta.orders + '%'], ['退款金额', d.kpi.refund, d.kpiDelta.refund + '%'], ['待发货订单', d.pendingShip, ''], ['待处理售后', d.pendingAfterSale, '']]);
      A.toast.success('日报已导出');
    });
    A.delegate(page, '[data-link]', 'click', (e, el) => { if (e.target.closest('.todo-check')) return; if (el.dataset.link && el.dataset.link !== '#') location.href = el.dataset.link; });
    A.on('#todo-list', 'click', async e => {
      const chk = e.target.closest('.todo-check'); if (!chk) return; e.stopPropagation();
      const id = Number(chk.closest('.todo-item').dataset.id); const t = state.todos.find(x => x.id === id); if (!t) return;
      t.done = !t.done;
      const item = chk.closest('.todo-item'); item.classList.toggle('done', t.done);
      const tag = A.$('.card-head .tag', item.closest('.card')); const n = state.todos.filter(x => !x.done).length; if (tag) tag.textContent = `${n} 项待处理`;
      if (t.done) { await A.api.markNoticesRead().catch(() => { }); A.toast.success('已完成：' + t.title); }
    });
    A.on('#notice-all-read', 'click', async e => { e.preventDefault(); await A.api.markNoticesRead(); state.data.notices.forEach(n => n.read = true); render(false); A.toast.success('已全部标为已读'); });
  }

  async function load() {
    render(true);
    const [d, o] = await Promise.all([A.api.fetchDashboard(), A.api.fetchOrders({ page: 1, pageSize: 6, sort: '' })]);
    if (d.code !== 0) { A.toast.error(d.message); return; }
    state.data = d.data; state.orders = o.data.list;
    state.todos = state.todos.length ? state.todos : d.data.todos.map(t => Object.assign({}, t));
    render(false);
  }

  let resizeTimer; window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (state.data) renderCharts(); }, 150); });
  load();
})();
