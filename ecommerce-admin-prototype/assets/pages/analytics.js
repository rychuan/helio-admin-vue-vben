/* analytics.js —— 数据分析：时间范围切换、核心 KPI、GMV/订单趋势、品类销售、转化漏斗、TOP 商品、会员增长、地域分布、终端占比、CSV 导出 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { range: '30d', data: null, loaded: false, fresh: true };
  const RANGES = [{ key: '7d', label: '近 7 天' }, { key: '30d', label: '近 30 天' }, { key: '90d', label: '近 90 天' }];
  const rangeLabel = k => (RANGES.find(r => r.key === k) || RANGES[1]).label;
  const C = n => `var(--chart-${n})`;
  const DEVICE_COLORS = [C(1), C(2), C(3), C(4), C(5), C(6)];
  const today = () => new Date().toISOString().slice(0, 10);
  const rv = n => (state.fresh ? `reveal d${n}` : ''); // 仅首次渲染播放淡入，切换范围时不重复动画

  function card(cls, title, icon, body, extra = '', bodyCls = '') {
    return `<div class="card ${cls}"><div class="card-head"><div class="card-title">${A.icon(icon)}${title}</div>${extra ? `<div class="card-extra">${extra}</div>` : ''}</div><div class="card-body ${bodyCls}">${body}</div></div>`;
  }

  function skeleton() {
    page.innerHTML = A.pageHeader('数据分析', '经营核心指标与转化分析', '<div class="skeleton-line" style="width:220px;height:32px;margin:0"></div>')
      + A.skeletonGrid(4, 128) + '<div style="height:16px"></div><div class="skeleton-line skeleton-card" style="height:76px"></div><div style="height:16px"></div>'
      + A.skeletonGrid(2, 360) + '<div style="height:16px"></div>' + A.skeletonGrid(2, 320) + '<div style="height:16px"></div>'
      + A.skeletonGrid(2, 300) + '<div style="height:16px"></div><div class="skeleton-line skeleton-card" style="height:220px"></div>';
  }

  function renderError(msg) {
    page.innerHTML = A.pageHeader('数据分析', '经营核心指标与转化分析', '')
      + `<div class="card">${A.empty('数据加载失败', { icon: 'alert-triangle', desc: msg || '请稍后重试', action: '<button type="button" class="btn btn-primary" id="btn-retry">重新加载</button>' })}</div>`;
    A.on('#btn-retry', 'click', load);
  }

  function render() {
    const d = state.data, s = d.summary, g = s.growth;
    const kpis = [
      { key: 'gmv', title: 'GMV', value: A.fmt.money(s.gmv), icon: 'wallet', tone: '' },
      { key: 'orders', title: '订单数', value: A.fmt.num(s.orders), icon: 'shopping-cart', tone: 'green' },
      { key: 'visitors', title: '访客数', value: A.fmt.num(s.visitors), icon: 'users', tone: 'orange' },
      { key: 'conversion', title: '支付转化率', value: A.fmt.pct(s.conversion), icon: 'percent', tone: 'red' }
    ];
    /* 漏斗各环节转化率（相对上一环节） */
    const f = d.funnel;
    const steps = f.slice(1).map((to, i) => ({ from: f[i], to, rate: f[i].value ? to.value / f[i].value * 100 : 0 }));
    const devTotal = d.devices.reduce((t, x) => t + x.value, 0) || 1;
    const devPct = x => (x.value / devTotal * 100).toFixed(1);
    const sorted = d.devices.slice().sort((a, b) => b.value - a.value);
    const topDev = sorted[0] || { name: '', value: 0 };
    const lowDev = sorted[sorted.length - 1] || topDev;

    page.innerHTML = `
      ${A.pageHeader('数据分析', '经营核心指标与转化分析', `<div id="range-seg"></div><button type="button" class="btn" id="btn-export">${A.icon('download', 14)}导出数据</button>`)}
      <div class="kpi-grid">${kpis.map((k, i) => `<div class="kpi ${rv(i + 1)}">
          <div class="kpi-head"><span>${k.title}</span><span class="kpi-icon ${k.tone}">${A.icon(k.icon, 20)}</span></div>
          <div class="kpi-value">${k.value}</div>
          <div class="kpi-foot">${A.delta(g[k.key])}<span>较上一周期</span></div>
        </div>`).join('')}</div>
      <div class="card ${rv(2)}"><div class="card-body tight"><div class="stat-row">
          <div class="stat"><div class="stat-label">客单价</div><div class="stat-value">${A.fmt.money(s.avgOrder)}</div></div>
          <div class="stat"><div class="stat-label">退款率<span style="vertical-align:middle;margin-left:8px">${A.delta(g.refundRate, { good: 'down' })}</span></div><div class="stat-value">${A.fmt.pct(s.refundRate)}</div></div>
        </div></div></div>
      <div class="grid-2-1 mt-16">
        ${card(rv(3), 'GMV 与订单趋势', 'trending-up', '<div id="trend-chart"></div>', '<span class="fs-12 text-ter">左轴 GMV · 右轴订单数</span>')}
        ${card(rv(3), '品类销售', 'pie-chart', '<div id="category-chart"></div>', '<span class="fs-12 text-ter">按销售额统计</span>')}
      </div>
      <div class="grid-2 mt-16">
        ${card(rv(4), '转化漏斗', 'filter', `<div id="funnel"></div><div class="divider"></div><div class="fs-12 text-sub" style="margin-bottom:8px">各环节转化率</div>
          ${steps.map(r => `<div class="list-row" style="padding:8px 0"><span class="text-sub" style="width:150px;flex:none">${A.esc(r.from.name)} → ${A.esc(r.to.name)}</span><div class="progress" style="width:40%;flex:none"><div class="progress-bar"><div class="progress-inner" style="width:${Math.max(0, Math.min(100, r.rate))}%"></div></div></div><span class="num strong" style="margin-left:auto;width:52px;text-align:right">${r.rate.toFixed(1)}%</span></div>`).join('')}`)}
        ${card(rv(4), 'TOP 商品', 'award', '<div id="top-table"></div>', `<a class="btn-link" href="products.html?sort=sales">更多 ${A.icon('arrow-right', 12)}</a>`, 'no-pad')}
      </div>
      <div class="grid-2 mt-16">
        ${card(rv(5), '会员增长', 'users', '<div id="member-chart"></div>', '<span class="fs-12 text-ter">每日新增会员与活跃会员（人）</span>')}
        ${card(rv(5), '地域分布', 'map-pin', '<div id="region-chart"></div>', '<span class="fs-12 text-ter">按订单支付金额统计</span>')}
      </div>
      <div class="mt-16">
        ${card(rv(6), '终端占比', 'smartphone', `
          <div style="display:flex;align-items:center;gap:40px;flex-wrap:wrap">
            <div id="device-chart" style="width:160px;flex:none"></div>
            <div class="flex-1" style="min-width:240px">
              <div style="display:grid;grid-template-columns:repeat(${Math.max(d.devices.length, 1)},1fr);gap:16px;margin-bottom:16px">
                ${d.devices.map((x, i) => `<div><div class="fs-12 text-ter" style="display:flex;align-items:center;gap:6px"><i style="width:10px;height:10px;border-radius:2px;background:${DEVICE_COLORS[i % DEVICE_COLORS.length]};display:inline-block;flex:none"></i>${A.esc(x.name)}</div><div class="fs-20 strong num" style="margin-top:4px">${devPct(x)}%</div></div>`).join('')}
              </div>
              <div class="alert-bar" style="margin:0">${A.icon('info', 16)}<span>${d.devices.length ? `${A.esc(topDev.name)}是最主要的成交终端，贡献了 ${devPct(topDev)}% 的订单支付金额；${A.esc(lowDev.name)}占比 ${devPct(lowDev)}%，可通过分享裂变、直播带货等方式进一步提升。` : '暂无终端数据'}</span></div>
            </div>
          </div>`, '<span class="fs-12 text-ter">按订单支付终端统计</span>')}
      </div>`;

    A.segmented(A.$('#range-seg'), RANGES, state.range, k => { state.range = k; load(); });
    A.on('#btn-export', 'click', exportCSV);
    A.table(A.$('#top-table'), {
      columns: [
        { title: '排名', width: 64, render: (r, i) => `<span class="rank-no ${i < 3 ? 'top-' + (i + 1) : ''}">${i + 1}</span>` },
        { title: '商品', render: r => `<a class="cell-link" href="product-detail.html?id=${encodeURIComponent(r.id)}">${A.esc(r.name)}</a>` },
        { title: 'GMV', align: 'right', render: r => `<span class="num strong">${A.fmt.money(r.gmv)}</span>` },
        { title: '销量', align: 'right', render: r => `<span class="num">${A.fmt.num(r.qty)}</span>` },
        { title: '环比', align: 'right', render: r => A.delta(r.growth) }
      ],
      rows: d.topProducts, rowKey: 'id', emptyText: '暂无商品数据'
    });
    renderCharts();
    state.fresh = false;
  }

  function renderCharts() {
    const d = state.data;
    if (!d) return;
    A.chart.line(A.$('#trend-chart'), {
      labels: d.trend.map(t => t.date),
      series: [
        { name: 'GMV', data: d.trend.map(t => t.gmv), color: C(1) },
        { name: '订单数', data: d.trend.map(t => t.orders), color: C(2), axis: 'right' }
      ],
      height: 300, yFmt: v => A.fmt.compact(v)
    });
    A.chart.bar(A.$('#category-chart'), { labels: d.categorySales.map(c => c.name), series: [{ name: '销售额', data: d.categorySales.map(c => c.value), color: C(1) }], horizontal: true, height: Math.max(240, d.categorySales.length * 44), yFmt: v => A.fmt.compact(v), showLegend: false });
    A.chart.funnel(A.$('#funnel'), d.funnel);
    /* 柱状图 x 轴不会自动抽样，30 天数据仅保留每隔 n 个标签避免重叠 */
    const mg = d.memberGrowth, step = Math.max(1, Math.ceil(mg.length / 10));
    A.chart.bar(A.$('#member-chart'), {
      labels: mg.map((m, i) => (i % step === 0 || i === mg.length - 1 ? m.date : '')),
      series: [{ name: '新增会员', data: mg.map(m => m.newMembers), color: C(2) }, { name: '活跃会员', data: mg.map(m => m.active), color: C(1) }],
      height: 280, yFmt: v => A.fmt.compact(v)
    });
    A.chart.bar(A.$('#region-chart'), { labels: d.regionSales.map(r => r.name), series: [{ name: '销售占比', data: d.regionSales.map(r => r.value), color: C(1) }], horizontal: true, height: Math.max(240, d.regionSales.length * 36), yFmt: v => v + '%', showLegend: false });
    const sorted = d.devices.slice().sort((a, b) => b.value - a.value);
    const total = d.devices.reduce((t, x) => t + x.value, 0) || 1;
    A.chart.donut(A.$('#device-chart'), {
      data: d.devices.map((x, i) => ({ name: x.name, value: x.value, color: DEVICE_COLORS[i % DEVICE_COLORS.length] })),
      size: 160, centerLabel: sorted.length ? `${sorted[0].name}占比` : '', centerValue: sorted.length ? (sorted[0].value / total * 100).toFixed(1) + '%' : '', showLegend: false
    });
  }

  function exportCSV() {
    const d = state.data, s = d.summary, g = s.growth;
    const rows = [
      ['核心指标', '指标', '数值', '环比'],
      ['核心指标', 'GMV（元）', s.gmv, A.fmt.signed(g.gmv) + '%'],
      ['核心指标', '订单数（单）', s.orders, A.fmt.signed(g.orders) + '%'],
      ['核心指标', '访客数（人）', s.visitors, A.fmt.signed(g.visitors) + '%'],
      ['核心指标', '支付转化率（%）', s.conversion, A.fmt.signed(g.conversion) + '%'],
      ['核心指标', '客单价（元）', s.avgOrder, ''],
      ['核心指标', '退款率（%）', s.refundRate, A.fmt.signed(g.refundRate) + '%'],
      ['', '日期', 'GMV（元）', '订单数（单）'],
      ...d.trend.map(t => ['每日趋势', t.date, t.gmv, t.orders]),
      ['', '品类', '销售额（元）', ''],
      ...d.categorySales.map(c => ['品类销售', c.name, c.value, '']),
      ['', '商品名称', 'GMV（元）', '销量（件）'],
      ...d.topProducts.map(p => ['TOP 商品', p.name, p.gmv, p.qty])
    ];
    A.downloadCSV(`数据分析_${rangeLabel(state.range)}_${today()}.csv`, ['模块', '指标', '数值', '环比'], rows);
    A.toast.success('数据已导出');
  }

  let mask = null;
  /* 首次加载显示骨架屏；切换时间范围时已有数据，仅加遮罩避免整页闪烁 */
  async function load() {
    if (state.loaded) mask = A.loadingMask(page); else skeleton();
    const r = await A.api.fetchAnalytics({ range: state.range });
    if (mask) { mask(); mask = null; }
    if (r.code !== 0) { A.toast.error(r.message); renderError(r.message); return; }
    state.data = r.data; state.loaded = true;
    render();
  }

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderCharts, 150); });

  load();
})();
