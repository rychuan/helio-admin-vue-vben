/*
 * NOVA Ops · pages/alerts.js — 告警中心
 * 状态 Tab / 级别 / 关键字筛选、服务端分页、确认处理、全部标记已处理、实时推送插入高亮
 * 列表严格覆盖 loading / error(重试) / empty / success 四种状态
 * 依赖全局：window.ui / window.api / window.app（由 app.js、api.js 提供）
 */
(function () {
  'use strict';

  const PAGE_SIZES = [10, 20, 50];
  const STATUSES = ['', 'pending', 'acknowledged', 'resolved'];
  const SKELETON_ROW =
    '<div class="skeleton-table skeleton-table--cols6"><span class="skeleton skeleton--w60"></span><span class="skeleton skeleton--w80"></span>' +
    '<span class="skeleton skeleton--w60"></span><span class="skeleton skeleton--w40"></span><span class="skeleton skeleton--w60"></span><span class="skeleton skeleton--w40"></span></div>';

  /* ---------- DOM ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const tabs = $('#status-tabs');
  const fLevel = $('#f-level');
  const fKeyword = $('#f-keyword');
  const btnRefresh = $('#btn-refresh');
  const btnAckAll = $('#btn-ack-all');
  const listCount = $('#list-count');
  const tableWrap = $('#table-wrap');
  const table = $('#alert-table');
  const tbody = $('#alert-tbody');
  const tableState = $('#table-state');
  const pager = $('#pager');

  /* ---------- 状态 ---------- */
  const state = {
    page: 1,
    pageSize: PAGE_SIZES[0],
    status: '',        // '' | pending | acknowledged | resolved
    level: '',         // '' | critical | warning | info
    keyword: '',
    total: 0,
    counts: {},        // { '': 总数, pending, acknowledged, resolved }；为空 = 尚未加载 / 加载失败
    rows: [],          // 当前页数据
    phase: 'loading',  // loading | success | empty | error
  };
  let reqSeq = 0;      // 请求序号：忽略过期响应

  /* =====================================================
   * 列表加载
   * ===================================================== */
  async function loadList(opts) {
    const o = opts || {};
    const seq = ++reqSeq;
    if (o.silent) tableWrap.style.opacity = '.6';
    else showSkeleton();

    const query = () => ({
      page: state.page,
      pageSize: state.pageSize,
      status: state.status,
      level: state.level,
      keyword: state.keyword,
    });
    let ok = false;
    try {
      let res = await api.alerts.list(query());
      if (seq !== reqSeq) return false;
      // total 变化导致当前页越界：回到最后一页
      if (!res.data.list.length && res.data.total > 0 && state.page > 1) {
        state.page = Math.ceil(res.data.total / state.pageSize);
        res = await api.alerts.list(query());
        if (seq !== reqSeq) return false;
      }
      renderList(res.data.list, res.data.total);
      ok = true;
    } catch (e) {
      if (seq !== reqSeq) return false;
      renderError(e);
    } finally {
      if (seq === reqSeq) tableWrap.style.opacity = '1';
    }
    return ok;
  }

  function showSkeleton() {
    state.phase = 'loading';
    state.rows = [];
    clearPager();
    listCount.textContent = '共 -- 条';
    table.hidden = true;
    tableState.innerHTML = Array.from({ length: 6 }, () => SKELETON_ROW).join('');
  }

  function showState(html, bind) {
    table.hidden = true;
    tableState.innerHTML = html;
    ui.hydrateIcons(tableState);
    bind(tableState);
  }

  function renderList(list, total, newIds) {
    state.rows = list;
    state.total = total;
    listCount.textContent = '共 ' + total + ' 条';
    if (!list.length) return renderEmpty();
    state.phase = 'success';
    tableState.innerHTML = '';
    table.hidden = false;
    tbody.innerHTML = list.map((a) => rowHtml(a, !!(newIds && newIds.has(a.id)))).join('');
    ui.hydrateIcons(tbody);
    renderPager();
  }

  function renderEmpty() {
    state.phase = 'empty';
    clearPager();
    showState(
      ui.state({
        icon: 'check-circle',
        kind: 'success',
        title: '没有待关注的告警',
        desc: '当前筛选条件下暂无数据',
        actionHtml: '<button class="btn btn--secondary" data-clear>清除筛选</button>',
      }),
      (root) => root.querySelector('[data-clear]').addEventListener('click', clearFilters)
    );
  }

  function renderError(e) {
    state.phase = 'error';
    state.rows = [];
    state.total = 0;
    clearPager();
    listCount.textContent = '共 -- 条';
    showState(
      ui.state({
        kind: 'error',
        desc: (e && e.message) || '请求失败，请稍后重试',
        actionHtml: '<button class="btn btn--secondary" data-retry>重试</button>',
      }),
      (root) => root.querySelector('[data-retry]').addEventListener('click', () => loadList())
    );
  }

  function clearFilters() {
    setStatus('');
    state.level = '';
    state.keyword = '';
    fLevel.value = '';
    fKeyword.value = '';
    loadList();
  }

  /* ---------- 行渲染 ---------- */
  function actionsHtml(status) {
    return status === 'pending'
      ? '<button class="btn btn--secondary btn--xs" type="button" data-act="ack"><i class="ico" data-icon="check"></i>确认处理</button>'
      : '<span class="text-muted">--</span>';
  }

  function rowHtml(a, isNew) {
    return (
      '<tr data-id="' + ui.esc(a.id) + '"' + (isNew ? ' class="is-new"' : '') + '>' +
        '<td>' + ui.levelTag(a.level, true) + '</td>' +
        '<td><div class="cell-device"><b>' + ui.esc(a.title) + '</b><span>' + ui.esc(a.message) + '</span></div></td>' +
        '<td><a class="cell-device" href="devices.html?open=' + encodeURIComponent(a.deviceId || '') + '" title="查看设备详情">' +
          '<b>' + ui.esc(a.deviceName) + '</b><span class="mono">' + ui.esc(a.deviceId) + '</span></a></td>' +
        '<td title="' + ui.esc(a.createdAt) + '"><div class="cell-device"><b class="mono">' + ui.esc(ui.fmt.time(a.createdAt)) + '</b>' +
          '<span>' + ui.esc(ui.fmt.relTime(a.createdAt)) + '</span></div></td>' +
        '<td data-cell="status">' + ui.alertStatusTag(a.status) + '</td>' +
        '<td data-cell="actions"><div class="row-actions">' + actionsHtml(a.status) + '</div></td>' +
      '</tr>'
    );
  }

  /* =====================================================
   * 分页
   * ===================================================== */
  function renderPager() {
    ui.pagination(pager, {
      page: state.page,
      pageSize: state.pageSize,
      total: state.total,
      pageSizeOptions: PAGE_SIZES,
      onChange(p) {
        state.page = p;
        renderPager();
        loadList({ silent: true });
      },
      onPageSizeChange(size) {
        state.pageSize = size;
        state.page = 1;
        loadList();
      },
    });
  }

  function clearPager() {
    pager.innerHTML = '';
    pager.classList.remove('pagination');
  }

  /* =====================================================
   * Tab 计数：GET /api/alerts/summary 精确返回各状态数量
   * ===================================================== */
  async function loadCounts() {
    const c = {};
    try {
      const r = await api.alerts.summary();
      STATUSES.forEach((s) => (c[s] = 0));
      c[''] = r.data.total || 0;
      STATUSES.forEach((s) => {
        if (s) c[s] = r.data[s] || 0;
      });
    } catch (e) {
      /* 计数失败：Tab 显示 --，「全部标记已处理」保持禁用，随列表重试恢复 */
    }
    state.counts = c;
    renderCounts();
  }

  function renderCounts() {
    $$('[data-status]', tabs).forEach((a) => {
      const n = state.counts[a.dataset.status];
      const el = a.querySelector('[data-count]');
      if (!el) return;
      const txt = n == null ? '--' : String(n);
      el.textContent = txt;
      el.dataset.count = txt;
    });
    btnAckAll.disabled = !(state.counts.pending > 0);
  }

  /* =====================================================
   * 行操作：确认处理
   * ===================================================== */
  async function handleAck(id, btn) {
    ui.setBtnLoading(btn, true);
    try {
      await api.alerts.ack(id);
      ui.toast('告警已确认处理', 'success');
      const a = state.rows.find((x) => x.id === id);
      if (a) a.status = 'acknowledged';
      // 就地更新该行的状态单元格与操作列
      const tr = $$('tr[data-id]', tbody).find((el) => el.dataset.id === id);
      if (tr) {
        tr.querySelector('[data-cell="status"]').innerHTML = ui.alertStatusTag('acknowledged');
        tr.querySelector('[data-cell="actions"]').innerHTML = '<div class="row-actions">' + actionsHtml('acknowledged') + '</div>';
        ui.hydrateIcons(tr);
      }
      app.refreshAlertBadge();
      loadCounts();
    } catch (e) {
      ui.toast(e.message, 'error');
      // 400（已解决）/ 404（不存在）：本地状态已过期，静默刷新当前页
      if (e && (e.status === 400 || e.status === 404)) loadList({ silent: true });
      else ui.setBtnLoading(btn, false);
    }
  }

  /* =====================================================
   * 全部标记已处理
   * ===================================================== */
  async function handleAckAll() {
    const ok = await ui.confirm({
      title: '全部标记已处理',
      message: '将当前所有 <b>待处理</b> 告警标记为已处理？',
      confirmText: '全部处理',
    });
    if (!ok) return;
    ui.setBtnLoading(btnAckAll, true);
    try {
      const r = await api.alerts.ackAll();
      const n = (r.data && r.data.affected) || 0;
      ui.toast('已处理 ' + n + ' 条告警', n ? 'success' : 'info');
      app.refreshAlertBadge();
      await loadCounts();
      await loadList();
    } catch (e) {
      ui.toast(e.message, 'error');
    } finally {
      ui.setBtnLoading(btnAckAll, false);
      renderCounts(); // 按最新待处理数决定按钮是否可用
    }
  }

  /* =====================================================
   * 刷新
   * ===================================================== */
  async function handleRefresh() {
    if (btnRefresh.disabled) return;
    ui.setBtnLoading(btnRefresh, true);
    const ok = await loadAll();
    ui.setBtnLoading(btnRefresh, false);
    if (ok) ui.toast('告警列表已刷新', 'success');
  }

  async function loadAll() {
    const [ok] = await Promise.all([loadList(), loadCounts()]);
    return ok;
  }

  /* =====================================================
   * 实时推送：命中当前筛选且在第 1 页 → 插入表格顶部并高亮
   * ===================================================== */
  function matchesFilter(a) {
    if (state.status && state.status !== 'pending') return false;
    if (state.level && state.level !== a.level) return false;
    if (state.keyword) {
      const k = state.keyword.toLowerCase();
      if (!((a.title + a.deviceName + a.id).toLowerCase().includes(k))) return false;
    }
    return true;
  }

  function onAlert(alert) {
    if (!alert) return;
    if (state.counts.pending != null) {
      state.counts.pending += 1;
      if (state.counts[''] != null) state.counts[''] += 1;
    }
    renderCounts();
    if (state.page !== 1 || !matchesFilter(alert)) return;
    if (state.phase !== 'success' && state.phase !== 'empty') return;
    state.rows.unshift(alert);
    if (state.rows.length > state.pageSize) state.rows.pop(); // 本页保持 pageSize 行，与服务端分页对齐
    renderList(state.rows, state.total + 1, new Set([alert.id]));
  }

  /* =====================================================
   * 事件绑定
   * ===================================================== */
  function setStatus(status) {
    state.status = status;
    state.page = 1;
    $$('[data-status]', tabs).forEach((a) => a.classList.toggle('is-active', a.dataset.status === status));
  }

  function bind() {
    // 翻页静默刷新时的淡入淡出
    tableWrap.style.transition = 'opacity 0.16s ease-out';

    // 状态 Tab
    tabs.addEventListener('click', (e) => {
      const a = e.target.closest('[data-status]');
      if (!a || a.dataset.status === state.status) return;
      setStatus(a.dataset.status);
      loadList();
    });

    // 级别
    fLevel.addEventListener('change', () => {
      state.level = fLevel.value;
      state.page = 1;
      loadList();
    });

    // 关键字：回车 / 点击搜索图标立即搜索，输入 300ms 防抖
    let timer = null;
    const search = () => {
      const kw = fKeyword.value.trim();
      if (kw === state.keyword) return;
      state.keyword = kw;
      state.page = 1;
      loadList();
    };
    const debounce = () => {
      clearTimeout(timer);
      timer = setTimeout(search, 300);
    };
    fKeyword.addEventListener('input', (e) => {
      if (!e.isComposing) debounce();
    });
    fKeyword.addEventListener('compositionend', debounce);
    fKeyword.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      clearTimeout(timer);
      search();
    });
    const searchIcon = fKeyword.parentElement.querySelector('.ico');
    searchIcon.style.pointerEvents = 'auto';
    searchIcon.style.cursor = 'pointer';
    searchIcon.addEventListener('click', search);

    btnRefresh.addEventListener('click', handleRefresh);
    btnAckAll.addEventListener('click', handleAckAll);

    // 行操作（委托）
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act="ack"]');
      if (!btn) return;
      const tr = btn.closest('tr[data-id]');
      if (tr) handleAck(tr.dataset.id, btn);
    });

    app.onAlert(onAlert);
    app.onFaultChange((on) => {
      if (!on) loadAll();
    });
  }

  /* =====================================================
   * 初始化
   * ===================================================== */
  function init() {
    if (!app.isLoggedIn()) return; /* 未登录：app.js 已跳转登录页 */
    bind();
    renderCounts();
    loadAll();
  }

  init();
})();
