/* analytics.js —— 数据分析：核心 KPI、GMV/订单趋势、品类分布、转化漏斗、TOP 商品、会员增长、地域与终端分布、关键指标 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { range: '30d', data: null, loaded: false };
  const RANGES = [{ key: '7d', label: '近 7 天' }, { key: '30d', label: '近 30 天' }, { key: '90d', label: '近 90 天' }];
  const rangeLabel = k => (RANGES.find(r => r.key === k) || RANGES[1]).label;
  const C = n => `var(--chart-${n})`;
  const topDevice = list => list.slice().sort((a, b) => b.value - a.value)[0];

  function card(cls, title, icon, body, extra = '') {
    return `<div class="card reveal ${cls}"><div class="card-head"><div class="card-title">${A.icon(icon)}${title}</div>${extra ? `<div class="card-extra">${extra}</div>` : ''}</div><div class="card-body">${body}</div></div>`;
  }

  function render(loading) {
    if (loading) {
      page.innerHTML = A.pageHeader('数据分析', '核心经营指标与转化分析', '<div class="skeleton-line" style="width:240px;height:32px;margin:0"></div>')
        + A.skeletonGrid(4, 128) + '<div style="height:16px"></div>' + A.skeletonGrid(2, 360) + '<div style="height:16px"></div>' + A.skeletonGrid(2, 320);
      return;
    }
    const d = state.data, s = d.summary, g = s.growth;
    const days = d.trend.length || 1;
    const kpis = [
      { key: 'gmv', title: 'GMV', value: A.fmt.money(s.gmv), icon: 'wallet', tone: '' },
      { key: 'orders', title: '订单数', value: A.fmt.num(s.orders), icon: 'shopping-cart', tone: 'green' },
      { key: 'visitors', title: '访客数', value: A.fmt.num(s.visitors), icon: 'users', tone: 'orange' },
      { key: 'conversion', title: '支付转化率', value: A.fmt.pct(s.conversion), icon: 'percent', tone: '' }
    ];
    /* 漏斗各环节转化率（相对上一环节） */
    const steps = d.funnel.slice(1).map((f, i) => ({ from: d.funnel[i], to: f, rate: d.funnel[i].value ? f.value / d.funnel[i].value * 100 : 0 }));
    const weakest = steps.length ? steps.reduce((m, r) => (r.rate < m.rate ? r : m), steps[0]) : null;
    const overall = d.funnel.length && d.funnel[0].value ? d.funnel[d.funnel.length - 1].value / d.funnel[0].value * 100 : 0;
    page.innerHTML = `
      ${A.pageHeader('数据分析', '核心经营指标与转化分析', `<div id="range-seg"></div><button class="btn" id="btn-export">${A.icon('download', 14)}导出报表</button>`)}
      <div class="kpi-grid">${kpis.map((k, i) => `<div class="kpi reveal d${i + 1}">
          <div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div>
          <div class="kpi-value">${k.value}</div>
          <div class="kpi-foot">${A.delta(g[k.key])}<span>较上一周期</span></div>
        </div>`).join('')}</div>
      <div class="grid-2-1">
        ${card('d1', 'GMV 与订单趋势', 'trending-up', '<div id="trend-chart"></div>', '<span class="fs-12 text-ter">左轴 GMV · 右轴订单数</span>')}
        ${card('d2', '品类销售分布', 'pie-chart', '<div id="category-chart"></div>', `<a class="btn-link" href="products.html?sort=sales">商品排行 ${A.icon('arrow-right', 12)}</a>`)}
      </div>
      <div class="grid-2 mt-16">
        ${card('d2', '转化漏斗', 'filter', `<div id="funnel"></div><div class="divider"></div><div class="fs-12 text-sub" style="margin-bottom:8px">各环节转化率</div>
          ${steps.map(r => `<div class="list-row" style="padding:8px 0"><span class="text-sub" style="width:150px;flex:none">${A.esc(r.from.name)} → ${A.esc(r.to.name)}</span><div style="width:36%;flex:none">${A.progress(r.rate)}</div><span class="num strong" style="margin-left:auto;width:52px;text-align:right">${r.rate.toFixed(1)}%</span></div>`).join('')}
          <div class="alert-bar" style="margin:16px 0 0">${A.icon('info', 16)}<span>访客到支付成功的整体转化率为 <b class="num">${overall.toFixed(2)}%</b>${weakest ? `，当前流失最明显的环节是「${A.esc(weakest.from.name)} → ${A.esc(weakest.to.name)}」（${weakest.rate.toFixed(1)}%），建议重点优化该环节的页面体验与引导` : ''}。</span></div>`)}
        ${card('d3', 'TOP 商品', 'award', `<div class="rank-list" style="padding:8px 0">${d.topProducts.map((p, i) => `<a class="rank-item" href="product-detail.html?id=${p.id}">
            <span class="rank-no ${i < 3 ? 'top-' + (i + 1) : ''}">${i + 1}</span>
            <div class="rank-meta"><div class="rank-title">${A.esc(p.name)}</div><div class="rank-sub">销量 ${A.fmt.num(p.qty)} 件</div></div>
            <div style="text-align:right;flex:none"><div class="rank-value">${A.fmt.money(p.gmv)}</div><div class="mt-8">${A.delta(p.growth)}</div></div>
          </a>`).join('')}</div>`, `<a class="btn-link" href="products.html?sort=sales">更多 ${A.icon('arrow-right', 12)}</a>`)}
      </div>
      <div class="grid-2 mt-16">
        ${card('d3', '会员增长', 'users', '<div id="member-chart"></div>', '<span class="fs-12 text-ter">每日新增会员与活跃会员</span>')}
        ${card('d4', '地域销售占比', 'map-pin', '<div id="region-chart"></div>', '<span class="fs-12 text-ter">按订单支付金额统计</span>')}
      </div>
      <div class="grid-2 mt-16">
        ${card('d4', '终端分布', 'smartphone', '<div id="device-chart"></div>', '<span class="fs-12 text-ter">按订单支付终端统计</span>')}
        ${card('d4', '关键指标', 'bar-chart-3', A.desc([
          { label: '客单价', value: A.fmt.money(s.avgOrder) },
          { label: '退款率', html: true, value: `${A.fmt.pct(s.refundRate)} ${A.delta(g.refundRate, { good: 'down' })}` },
          { label: '访客-支付转化', value: A.fmt.pct(s.conversion) },
          { label: '日均 GMV', value: A.fmt.money(s.gmv / days) },
          { label: '日均订单数', value: A.fmt.num(Math.round(s.orders / days)) },
          { label: '日均访客数', value: A.fmt.num(Math.round(s.visitors / days)) }
        ], { cols: 2, title: `${rangeLabel(state.range)}经营概览` }))}
      </div>`;
    renderCharts();
    bind();
  }

  function renderCharts() {
    const d = state.data;
    A.segmented(A.$('#range-seg'), RANGES, state.range, k => { state.range = k; load(); });
    A.chart.line(A.$('#trend-chart'), {
      labels: d.trend.map(t => t.date),
      series: [
        { name: 'GMV', data: d.trend.map(t => t.gmv), color: C(1) },
        { name: '订单数', data: d.trend.map(t => t.orders), color: C(2), axis: 'right', dash: true }
      ],
      height: 300, yFmt: v => A.fmt.compact(v)
    });
    A.chart.bar(A.$('#category-chart'), { labels: d.categorySales.map(c => c.name), series: [{ name: '销售额', data: d.categorySales.map(c => c.value), color: C(1) }], horizontal: true, height: Math.max(220, d.categorySales.length * 44), yFmt: v => A.fmt.compact(v), showLegend: false });
    A.chart.funnel(A.$('#funnel'), d.funnel);
    const mg = d.memberGrowth; const step = Math.max(1, Math.ceil(mg.length / 10));
    A.chart.bar(A.$('#member-chart'), {
      labels: mg.map((m, i) => (i % step === 0 || i === mg.length - 1 ? m.date : '')),
      series: [{ name: '新增会员', data: mg.map(m => m.newMembers), color: C(1) }, { name: '活跃会员', data: mg.map(m => m.active), color: C(2) }],
      height: 280, yFmt: v => A.fmt.compact(v)
    });
    A.chart.bar(A.$('#region-chart'), { labels: d.regionSales.map(r => r.name), series: [{ name: '销售占比', data: d.regionSales.map(r => r.value), color: C(3) }], horizontal: true, height: Math.max(220, d.regionSales.length * 40), yFmt: v => A.fmt.pct(v, 1), showLegend: false });
    A.chart.donut(A.$('#device-chart'), { data: d.devices.map(x => ({ name: x.name, value: x.value })), size: 200, centerLabel: `${(topDevice(d.devices) || {}).name || ''}占比`, centerValue: d.devices.length ? A.fmt.pct(topDevice(d.devices).value, 0) : '', colors: [C(1), C(2), C(3), C(4)] });
  }

  function bind() {
    A.on('#btn-export', 'click', () => {
      const d = state.data, s = d.summary, g = s.growth;
      const rows = [
        ['GMV（元）', s.gmv, A.fmt.signed(g.gmv) + '%'],
        ['订单数（单）', s.orders, A.fmt.signed(g.orders) + '%'],
        ['访客数（人）', s.visitors, A.fmt.signed(g.visitors) + '%'],
        ['支付转化率（%）', s.conversion, A.fmt.signed(g.conversion) + '%'],
        ['客单价（元）', s.avgOrder, ''],
        ['退款率（%）', s.refundRate, A.fmt.signed(g.refundRate) + '%'],
        [],
        ['日期', 'GMV（元）', '订单数（单）', '访客数（人）'],
        ...d.trend.map(t => [t.date, t.gmv, t.orders, t.visitors])
      ];
      A.downloadCSV(`数据分析报表_${rangeLabel(state.range)}_${new Date().toISOString().slice(0, 10)}.csv`, ['指标', '数值', '环比'], rows);
      A.toast.success('报表已导出');
    });
  }

  let mask = null;
  /* 首次加载显示骨架屏；切换时间范围时已有数据，仅加遮罩避免整页闪烁 */
  async function load() {
    if (state.loaded) mask = A.loadingMask(page); else render(true);
    const r = await A.api.fetchAnalytics({ range: state.range });
    if (mask) { mask(); mask = null; }
    if (r.code !== 0) { A.toast.error(r.message); return; }
    state.data = r.data; state.loaded = true;
    render(false);
  }

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (state.data) renderCharts(); }, 150); });
  load();
})();
