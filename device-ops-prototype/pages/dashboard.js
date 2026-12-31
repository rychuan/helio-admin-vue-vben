/*
 * NOVA Ops · pages/dashboard.js — 监控总览
 * 四态：loading（skeleton）/ error（重试）/ empty（state）/ success（渲染）
 * 依赖全局：window.ui / window.api / window.app（由 app.js、api.js 提供）
 */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => ui.esc(v);
  const num = (n) => ui.fmt.num(n);

  /* 图表颜色 = 设计 token 值（契约指定） */
  const COLOR = { primary: '#2dd4bf', info: '#60a5fa', success: '#4ade80', danger: '#f87171', muted: '#5c6b7c' };
  const REGIONS = ['华东', '华北', '华南', '西南'];
  const STATUS = [
    { status: 'online', label: '在线', color: COLOR.success, dot: 'dot--success' },
    { status: 'offline', label: '离线', color: COLOR.muted, dot: 'dot--neutral' },
    { status: 'fault', label: '故障', color: COLOR.danger, dot: 'dot--danger' },
  ];

  const state = {
    overview: null,    // /api/overview 返回
    points: 60,        // 当前时间窗口（点数）
    auto: true,        // 自动刷新
    series: null,      // 当前序列（点数组）
    chart: null,       // lineChart 实例
    donut: null,       // donut 实例
    timer: null,       // 轮询定时器
    phase: 'loading',  // loading | done | error
    reqId: 0,          // loadAll 请求序号（丢弃过期响应）
    seriesReq: 0,      // loadSeries 请求序号
    seriesLoading: false,
    template: '',      // 骨架 HTML（取自 index.html 静态骨架）
  };

  function grid() {
    return $('#dashboard-grid');
  }

  /* ================= 骨架 / 控件 ================= */
  function renderSkeleton() {
    if (state.phase === 'loading') return;
    destroyCharts();
    state.series = null;
    state.phase = 'loading';
    grid().innerHTML = state.template;
    syncControls();
  }

  function syncControls() {
    $$('#range-seg [data-points]').forEach((b) => b.classList.toggle('is-active', +b.dataset.points === state.points));
    const sw = $('#auto-refresh');
    if (sw) sw.checked = state.auto;
  }

  function destroyCharts() {
    if (state.chart) {
      state.chart.destroy();
      state.chart = null;
    }
    if (state.donut) {
      state.donut.destroy();
      state.donut = null;
    }
  }

  /* ================= KPI ================= */
  function setKpi(key, valueHtml, footHtml) {
    const v = $('[data-kpi="' + key + '"]');
    const f = $('[data-kpi-foot="' + key + '"]');
    if (v) v.innerHTML = valueHtml;
    if (f) f.innerHTML = footHtml;
  }

  function renderOverview(d) {
    const stat = (dot, label, n) =>
      '<span class="flex"><span class="dot ' + dot + '"></span>' + label + ' <b class="mono">' + num(n) + '</b></span>';
    setKpi(
      'deviceTotal',
      num(d.deviceTotal),
      stat('dot--success', '在线', d.onlineTotal) + stat('dot--neutral', '离线', d.offlineTotal) + stat('dot--danger', '故障', d.faultTotal)
    );
    setKpi(
      'onlineRate',
      num(d.onlineRate) + '<small>%</small>',
      '在线 <b class="mono">' + num(d.onlineTotal) + '</b> / 共 <b class="mono">' + num(d.deviceTotal) + '</b> 台'
    );
    setKpi('alertPending', '<span class="text-danger">' + num(d.alertPending) + '</span>', '<a class="link" href="alerts.html">查看告警中心 →</a>');
    setKpi('avgLoad', num(d.avgLoad) + '<small>%</small>', '在线设备 CPU 均值');
  }

  /* ================= 设备状态分布 / 类型分布 ================= */
  function renderDonut(d) {
    const body = $('#status-body');
    if (!body) return;
    const total = d.deviceTotal || 0;
    if (!total) {
      body.innerHTML = ui.state({ icon: 'server', title: '暂无设备', desc: '前往设备管理添加设备后，此处将展示状态与类型分布' });
      return;
    }
    const counts = {};
    (d.statusDist || []).forEach((s) => { counts[s.status] = s.count || 0; });
    const pct = (n) => Math.round((n / total) * 100);

    const legend = STATUS.map((m, i) => {
      const c = counts[m.status] || 0;
      return (
        '<div class="flex flex--between' + (i ? ' mt-12' : '') + '">' +
          '<span class="legend"><span><i class="dot ' + m.dot + '"></i>' + m.label + '</span></span>' +
          '<span class="mono"><span class="text-sub">' + num(c) + '</span> <span class="text-muted">' + pct(c) + '%</span></span>' +
        '</div>'
      );
    }).join('');

    const types = d.typeDist || [];
    const max = types.reduce((mx, t) => Math.max(mx, t.count || 0), 0);
    const typeRows = types.map((t, i) => {
      const c = t.count || 0;
      const w = max ? Math.round((c / max) * 100) : 0;
      return (
        '<div class="flex flex--between' + (i ? ' mt-12' : '') + '">' +
          '<span class="flex"><i class="ico" data-icon="' + ui.typeIcon(t.type) + '" data-size="14"></i>' + esc(ui.typeLabel(t.type)) + '</span>' +
          '<div class="progress-wrap"><div class="progress"><i style="width:' + w + '%"></i></div><span class="mono">' + num(c) + '</span></div>' +
        '</div>'
      );
    }).join('');

    body.innerHTML =
      '<div class="flex">' +
        '<div class="chart-box chart-box--sm" style="width: 180px; flex: none;"><canvas id="status-donut"></canvas></div>' +
        '<div class="spacer">' + legend + '</div>' +
      '</div>' +
      (typeRows ? '<div class="divider"></div><div class="section-title">设备类型分布</div>' + typeRows : '');

    state.donut = ui.donut($('#status-donut'), {
      segments: STATUS.map((m) => ({ label: m.label, value: counts[m.status] || 0, count: counts[m.status] || 0, color: m.color })),
      centerValue: total,
      centerTitle: '设备总数',
    });
  }

  /* ================= 区域在线概览 ================= */
  function renderRegions(list) {
    const el = $('#region-list');
    if (!el) return;
    if (!list.length) {
      el.innerHTML = ui.state({ icon: 'server', title: '暂无设备', desc: '前往设备管理添加设备后，此处将展示各区域在线概览' });
      return;
    }
    el.innerHTML = REGIONS.map((region) => {
      const items = list.filter((d) => d.region === region);
      const total = items.length;
      const online = items.filter((d) => d.status === 'online').length;
      const p = total ? Math.round((online / total) * 100) : 0;
      return (
        '<div class="list-row">' +
          '<div class="list-row__main">' +
            '<div class="flex flex--between">' +
              '<span>' + esc(region) + '</span>' +
              '<span class="text-muted text-12">在线 <b class="mono">' + num(online) + '</b> / 共 <b class="mono">' + num(total) + '</b></span>' +
            '</div>' +
            '<div class="progress w-full mt-8"><i style="width:' + p + '%"></i></div>' +
          '</div>' +
          '<span class="mono">' + p + '%</span>' +
        '</div>'
      );
    }).join('');
  }

  /* ================= 最新告警 ================= */
  function renderAlerts(list) {
    const el = $('#recent-alerts');
    if (!el) return;
    if (!list.length) {
      el.innerHTML = ui.state({ icon: 'check-circle', title: '暂无告警', desc: '所有设备运行正常' });
      return;
    }
    el.innerHTML = list.slice(0, 6).map((a) => {
      const level = a.level === 'critical' || a.level === 'warning' ? a.level : 'info';
      return (
        '<a class="list-row alert-item--' + level + '" href="alerts.html">' +
          '<span class="alert-item__icon"><i class="ico" data-icon="' + ui.levelIcon(level) + '"></i></span>' +
          '<div class="list-row__main">' +
            '<div class="list-row__title">' + esc(a.title) + ' ' + ui.levelTag(level, true) + '</div>' +
            '<div class="list-row__sub">' + esc(a.deviceName) + ' · ' + esc(a.message) + '</div>' +
          '</div>' +
          '<time>' + esc(ui.fmt.relTime(a.createdAt)) + '</time>' +
        '</a>'
      );
    }).join('');
  }

  /* ================= 错误态 ================= */
  function renderError(e) {
    destroyCharts();
    state.series = null;
    state.phase = 'error';
    const hint = api.isFault() ? '（可关闭顶栏「故障注入」后恢复）' : '';
    grid().innerHTML =
      '<div class="card col-12 reveal"><div class="card__body">' +
        ui.state({
          kind: 'error',
          desc: ((e && e.message) || '请求失败，请稍后重试') + hint,
          actionHtml: '<button class="btn btn--secondary" data-retry>重试</button>',
        }) +
      '</div></div>';
    ui.hydrateIcons(grid());
    ui.revealStagger(grid());
  }

  /* ================= 实时指标 ================= */
  function chartConfig() {
    const s = state.series || [];
    return {
      labels: s.map((p) => p.ts),
      series: [
        { name: 'CPU 使用率', color: COLOR.primary, values: s.map((p) => p.cpu) },
        { name: '内存使用率', color: COLOR.info, values: s.map((p) => p.mem) },
      ],
      yMax: 100,
      yUnit: '%',
    };
  }

  function setUpdated(broken) {
    const el = $('#chart-updated');
    if (!el) return;
    el.classList.toggle('text-danger', !!broken);
    el.classList.toggle('text-muted', !broken);
    if (broken) {
      el.textContent = '连接中断…';
      return;
    }
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    el.textContent = '更新于 ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function updateRealtime(pt) {
    if (!pt) return;
    [['cpu', pt.cpu], ['mem', pt.mem], ['net', pt.net], ['req', pt.requests]].forEach(([k, v]) => {
      const el = $('#rt-' + k);
      if (el) el.textContent = num(v);
    });
  }

  async function loadSeries() {
    const area = $('#chart-area');
    if (!area) return;
    const my = ++state.seriesReq;
    state.seriesLoading = true;
    if (state.chart) {
      state.chart.destroy();
      state.chart = null;
    }
    area.innerHTML = '<div class="chart-box"><div class="skeleton skeleton--block"></div></div>';
    try {
      const r = await api.metrics.getSeries({ points: state.points });
      if (my !== state.seriesReq) return;
      const pts = (r.data && r.data.points) || [];
      if (!pts.length) {
        state.series = null;
        area.innerHTML = ui.state({ icon: 'activity', title: '暂无指标数据', desc: '等待采集器上报集群指标' });
        ui.hydrateIcons(area);
        return;
      }
      state.series = pts.slice();
      area.innerHTML = '<div class="chart-box"><canvas id="main-chart"></canvas></div>';
      state.chart = ui.lineChart($('#main-chart'), chartConfig());
      updateRealtime(state.series[state.series.length - 1]);
      setUpdated(false);
    } catch (e) {
      if (my !== state.seriesReq) return;
      state.series = null;
      area.innerHTML = ui.state({
        kind: 'error',
        desc: (e && e.message) || '指标加载失败',
        actionHtml: '<button class="btn btn--secondary" data-series-retry>重试</button>',
      });
      ui.hydrateIcons(area);
    } finally {
      if (my === state.seriesReq) state.seriesLoading = false;
    }
  }

  async function pollOnce() {
    if (!state.auto || document.visibilityState !== 'visible' || !state.series || state.seriesLoading) return;
    try {
      const r = await api.metrics.getRealtime();
      const pt = r.data;
      if (!pt || !state.series) return;
      state.series.push(pt);
      if (state.series.length > state.points) state.series.shift();
      if (state.chart) state.chart.update(chartConfig());
      updateRealtime(pt);
      setUpdated(false);
    } catch (e) {
      /* 轮询失败静默处理：仅标记连接中断，不重复 toast */
      setUpdated(true);
    }
  }

  function startPolling() {
    if (state.timer) return;
    state.timer = setInterval(pollOnce, 5000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pollOnce();
    });
  }

  /* ================= 总加载 ================= */
  async function loadAll() {
    const my = ++state.reqId;
    renderSkeleton();
    const seriesP = loadSeries();
    let ok = false;
    try {
      const [ov, dv] = await Promise.all([api.overview.get(), api.devices.list({ page: 1, pageSize: 100 })]);
      if (my !== state.reqId) return false;
      state.overview = ov.data;
      renderOverview(ov.data);
      renderDonut(ov.data);
      renderRegions((dv.data && dv.data.list) || []);
      renderAlerts(ov.data.recentAlerts || []);
      state.phase = 'done';
      ui.hydrateIcons(document);
      ui.revealStagger($('#page-content'));
      ok = true;
    } catch (e) {
      if (my !== state.reqId) return false;
      renderError(e);
    }
    await seriesP;
    return ok;
  }

  async function refresh(btn) {
    if (btn.disabled) return;
    ui.setBtnLoading(btn, true);
    try {
      if (await loadAll()) ui.toast('数据已刷新', 'success');
    } finally {
      ui.setBtnLoading(btn, false);
    }
  }

  /* ================= 页头问候 ================= */
  function renderGreeting() {
    const el = $('#page-greeting');
    if (!el) return;
    const d = new Date();
    const wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    const h = d.getHours();
    const greet = h < 6 ? '夜深了' : h < 12 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    const u = app.user();
    const name = u && u.name ? '，' + esc(u.name) : '';
    el.innerHTML = esc(d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + wd) + ' · ' + esc(greet) + name;
  }

  /* ================= 事件（委托，仅绑定一次） ================= */
  function bindEvents() {
    const content = $('#page-content');
    content.addEventListener('click', (e) => {
      const t = e.target;
      const refreshBtn = t.closest('[data-refresh]');
      if (refreshBtn) return refresh(refreshBtn);
      const seg = t.closest('#range-seg [data-points]');
      if (seg) {
        const p = +seg.dataset.points;
        if (p && p !== state.points) {
          state.points = p;
          syncControls();
          loadSeries();
        }
        return;
      }
      if (t.closest('[data-retry]')) return loadAll();
      if (t.closest('[data-series-retry]')) return loadSeries();
    });
    content.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'auto-refresh') {
        state.auto = e.target.checked;
        if (state.auto) pollOnce();
      }
    });
    app.onFaultChange((on) => {
      if (on) setUpdated(true);
      else loadAll();
    });
  }

  function init() {
    if (!window.app || !app.isLoggedIn()) return; /* 未登录：app.js 已跳转登录页 */
    state.template = grid().innerHTML;
    renderGreeting();
    bindEvents();
    startPolling();
    loadAll();
  }

  init();
})();
