/*
 * NOVA Ops · pages/devices.js — 设备管理页
 * 服务端分页 / 筛选 / 排序、批量操作、新建 / 编辑弹窗、详情抽屉、实时推送刷新
 * 列表严格覆盖 loading / error(重试) / empty / success 四种状态
 */
(function () {
  'use strict';

  /* ---------- 常量 ---------- */
  const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
  const FIRMWARE = ['v1.9.8', 'v2.0.3', 'v2.3.0', 'v2.4.1', 'v3.0.0-beta'];
  const DEFAULT_FIRMWARE = 'v2.4.1';
  const PAGE_SIZES = [10, 20, 50];
  const SORT_LABEL = { name: '设备名称', cpu: 'CPU 使用率', temp: '温度' };
  const CHART_COLORS = { cpu: '#2dd4bf', mem: '#60a5fa' };
  const SKELETON_ROW =
    '<div class="skeleton-table"><span class="skeleton skeleton--w60"></span><span class="skeleton skeleton--w40"></span>' +
    '<span class="skeleton skeleton--w80"></span><span class="skeleton skeleton--w40"></span><span class="skeleton skeleton--w60"></span></div>';
  const DETAIL_SKELETON =
    '<div class="skeleton-stack"><span class="skeleton skeleton--lg"></span><span class="skeleton skeleton--w80"></span>' +
    '<span class="skeleton skeleton--w40"></span><span class="skeleton skeleton--w80"></span>' +
    '<span class="skeleton skeleton--w60"></span><span class="skeleton skeleton--w40"></span></div>';

  /* ---------- DOM ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const fKeyword = $('#f-keyword');
  const fStatus = $('#f-status');
  const fType = $('#f-type');
  const fRegion = $('#f-region');
  const btnRefresh = $('#btn-refresh');
  const btnNew = $('#btn-new');
  const bulkBar = $('#bulk-bar');
  const bulkCount = $('#bulk-count');
  const btnBulkOnline = $('#btn-bulk-online');
  const btnBulkDelete = $('#btn-bulk-delete');
  const btnBulkCancel = $('#btn-bulk-cancel');
  const listCount = $('#list-count');
  const sortIndicator = $('#sort-indicator');
  const tableWrap = $('#table-wrap');
  const table = $('#device-table');
  const tbody = $('#device-tbody');
  const tableState = $('#table-state');
  const checkAll = $('#check-all');
  const pager = $('#pager');

  /* ---------- 状态 ---------- */
  const state = {
    page: 1,
    pageSize: PAGE_SIZES[0],
    total: 0,
    keyword: '',
    status: '',
    type: '',
    region: '',
    sort: '',             // '' = 默认 createdAt:desc；否则 'key:desc' | 'key:asc'
    rows: [],             // 当前页数据
    selected: new Set(),  // 已勾选的设备 id
  };
  let reqSeq = 0;         // 请求序号：忽略过期响应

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
      keyword: state.keyword,
      status: state.status,
      type: state.type,
      region: state.region,
      sort: state.sort,
    });
    try {
      let res = await api.devices.list(query());
      if (seq !== reqSeq) return;
      // total 变化导致当前页越界：回到最后一页
      if (!res.data.list.length && res.data.total > 0 && state.page > 1) {
        state.page = Math.ceil(res.data.total / state.pageSize);
        res = await api.devices.list(query());
        if (seq !== reqSeq) return;
      }
      renderList(res.data.list, res.data.total);
    } catch (e) {
      if (seq !== reqSeq) return;
      renderError(e);
    } finally {
      if (seq === reqSeq) tableWrap.style.opacity = '1';
    }
  }

  function showSkeleton() {
    table.hidden = true;
    tableState.innerHTML = Array.from({ length: 6 }, () => SKELETON_ROW).join('');
  }

  function showState(html, bind) {
    table.hidden = true;
    tableState.innerHTML = html;
    ui.hydrateIcons(tableState);
    bind(tableState);
  }

  function renderList(list, total) {
    state.rows = list;
    state.total = total;
    listCount.textContent = '共 ' + total + ' 台';
    if (!list.length) return renderEmpty();
    tableState.innerHTML = '';
    table.hidden = false;
    tbody.innerHTML = list.map(renderRow).join('');
    ui.hydrateIcons(tbody);
    // 勾选只保留当前页仍存在的设备
    const ids = new Set(list.map((d) => d.id));
    Array.from(state.selected).forEach((id) => {
      if (!ids.has(id)) state.selected.delete(id);
    });
    syncSelection();
    renderPager();
  }

  function renderEmpty() {
    pager.innerHTML = '';
    resetSelection();
    showState(
      ui.state({
        icon: 'inbox',
        title: '没有符合条件的设备',
        desc: '试试调整筛选条件或新建一台设备',
        actionHtml: '<button class="btn btn--secondary" data-clear>清除筛选</button>',
      }),
      (root) => root.querySelector('[data-clear]').addEventListener('click', clearFilters)
    );
  }

  function renderError(e) {
    pager.innerHTML = '';
    listCount.textContent = '共 -- 台';
    resetSelection();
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
    fKeyword.value = '';
    fStatus.value = '';
    fType.value = '';
    fRegion.value = '';
    state.keyword = '';
    state.status = '';
    state.type = '';
    state.region = '';
    state.page = 1;
    loadList();
  }

  /* ---------- 行渲染 ---------- */
  function renderRow(d) {
    const sel = state.selected.has(d.id);
    const offline = d.status === 'offline';
    const cpuCls = d.cpu >= 85 ? 'is-danger' : d.cpu >= 60 ? 'is-warning' : '';
    const iconBtn = (act, icon, title) =>
      '<button class="app-iconbtn app-iconbtn--sm" type="button" data-act="' + act + '" title="' + title + '" aria-label="' + title + '">' +
      '<i class="ico" data-icon="' + icon + '"></i></button>';
    return (
      '<tr data-id="' + ui.esc(d.id) + '"' + (sel ? ' class="row-selected"' : '') + '>' +
        '<td><label class="checkbox"><input type="checkbox" class="row-check" data-id="' + ui.esc(d.id) + '"' + (sel ? ' checked' : '') + ' aria-label="选择 ' + ui.esc(d.name) + '"></label></td>' +
        '<td><div class="cell-device"><b>' + ui.esc(d.name) + '</b><span>' + ui.esc(d.id) + '</span></div></td>' +
        '<td>' + ui.typeTag(d.type) + '</td>' +
        '<td>' + ui.statusTag(d.status, true) + '</td>' +
        '<td>' + ui.esc(d.region) + '</td>' +
        '<td class="mono">' + ui.esc(d.ip) + '</td>' +
        '<td>' + ui.esc(d.owner) + '</td>' +
        '<td>' + (offline
          ? '<span class="text-muted">--</span>'
          : '<div class="progress-wrap"><div class="progress"><i' + (cpuCls ? ' class="' + cpuCls + '"' : '') + ' style="width:' + d.cpu + '%"></i></div>' +
            '<span class="mono">' + d.cpu + '%</span></div>') +
        '</td>' +
        '<td' + (d.temp >= 70 ? ' class="text-warning"' : '') + '><span class="mono">' + d.temp + '°C</span></td>' +
        '<td class="text-sub" title="' + ui.esc(d.lastSeen) + '">' + ui.esc(ui.fmt.relTime(d.lastSeen)) + '</td>' +
        '<td><div class="row-actions">' +
          iconBtn('detail', 'eye', '详情') +
          iconBtn('edit', 'pencil', '编辑') +
          iconBtn('toggle', 'power', d.status === 'online' ? '下线' : '上线') +
          iconBtn('remove', 'trash-2', '删除') +
        '</div></td>' +
      '</tr>'
    );
  }

  /* ---------- 勾选 / 批量操作条 ---------- */
  function syncSelection() {
    const n = state.selected.size;
    tbody.querySelectorAll('tr[data-id]').forEach((tr) => {
      const on = state.selected.has(tr.dataset.id);
      tr.classList.toggle('row-selected', on);
      const cb = tr.querySelector('.row-check');
      if (cb) cb.checked = on;
    });
    const all = state.rows.length > 0 && n === state.rows.length;
    checkAll.disabled = state.rows.length === 0;
    checkAll.checked = all;
    checkAll.indeterminate = !all && n > 0;
    bulkCount.textContent = n;
    bulkBar.hidden = n === 0;
  }

  function resetSelection() {
    state.rows = [];
    state.selected.clear();
    syncSelection();
  }

  /* ---------- 分页 ---------- */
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

  /* ---------- 排序：desc → asc → 无 ---------- */
  function applySort() {
    const parts = state.sort ? state.sort.split(':') : [];
    const key = parts[0] || '';
    const dir = parts[1] || '';
    table.querySelectorAll('th.is-sortable').forEach((th) => {
      const active = th.dataset.sort === key;
      th.classList.toggle('is-sorted', active);
      th.classList.toggle('is-desc', active && dir === 'desc');
      th.setAttribute('aria-sort', active ? (dir === 'desc' ? 'descending' : 'ascending') : 'none');
    });
    sortIndicator.textContent = key ? '按' + SORT_LABEL[key] + ' ' + (dir === 'desc' ? '↓' : '↑') : '';
  }

  function cycleSort(key) {
    const parts = state.sort ? state.sort.split(':') : [];
    state.sort = parts[0] !== key ? key + ':desc' : parts[1] === 'desc' ? key + ':asc' : '';
    state.page = 1;
    applySort();
    loadList();
  }

  /* =====================================================
   * 行操作
   * ===================================================== */
  async function handleToggle(id) {
    const d = state.rows.find((x) => x.id === id);
    if (!d) return;
    const online = d.status === 'online';
    const ok = await ui.confirm(
      online
        ? { title: '下线设备', message: '确定让 <b>' + ui.esc(d.name) + '</b> 下线？下线后设备将停止上报指标。', confirmText: '确认下线' }
        : { title: '上线设备', message: '确定让 <b>' + ui.esc(d.name) + '</b> 重新上线？平台将向设备下发上线指令。', confirmText: '确认上线' }
    );
    if (!ok) return;
    try {
      await api.devices.setStatus(id, online ? 'offline' : 'online');
      ui.toast(online ? '设备已下线' : '设备已上线', 'success');
      loadList({ silent: true });
    } catch (e) {
      ui.toast(e.message, 'error');
    }
  }

  async function handleRemove(id) {
    const d = state.rows.find((x) => x.id === id);
    if (!d) return;
    const ok = await ui.confirm({
      title: '删除设备',
      danger: true,
      confirmText: '删除',
      message: '确定删除设备 <b>' + ui.esc(d.name) + '</b>？<br>删除后该设备的历史告警也将被清除，此操作不可恢复。',
    });
    if (!ok) return;
    try {
      await api.devices.remove(id);
      ui.toast('设备已删除', 'success');
      state.selected.delete(id);
      // 当前页删空 → 回到上一页
      if (state.rows.length === 1 && state.page > 1) state.page -= 1;
      loadList();
    } catch (e) {
      ui.toast(e.message, 'error');
    }
  }

  async function handleBulkOnline() {
    const targets = state.rows.filter((d) => state.selected.has(d.id) && d.status !== 'online');
    if (!targets.length) return ui.toast('所选设备均已在线，无需操作', 'info');
    const ok = await ui.confirm({
      title: '批量上线',
      confirmText: '确认上线',
      message: '确定让选中的 <b>' + targets.length + '</b> 台离线 / 故障设备重新上线？平台将向设备下发上线指令。',
    });
    if (!ok) return;
    ui.setBtnLoading(btnBulkOnline, true);
    try {
      // 在线设备跳过；逐台下发上线指令，汇总成功 / 失败
      const results = await Promise.all(
        targets.map((d) => api.devices.setStatus(d.id, 'online').then(() => null, (e) => e))
      );
      const failed = results.filter(Boolean);
      if (!failed.length) ui.toast('已上线 ' + targets.length + ' 台设备', 'success');
      else if (failed.length === targets.length) ui.toast(failed[0].message, 'error');
      else ui.toast('上线完成：成功 ' + (targets.length - failed.length) + ' 台，失败 ' + failed.length + ' 台', 'warning');
      loadList({ silent: true });
    } finally {
      ui.setBtnLoading(btnBulkOnline, false);
    }
  }

  async function handleBulkDelete() {
    const ids = Array.from(state.selected);
    if (!ids.length) return;
    const ok = await ui.confirm({
      title: '批量删除设备',
      danger: true,
      confirmText: '删除',
      message: '确定删除选中的 <b>' + ids.length + '</b> 台设备？<br>删除后这些设备的历史告警也将被清除，此操作不可恢复。',
    });
    if (!ok) return;
    ui.setBtnLoading(btnBulkDelete, true);
    try {
      await api.devices.batchRemove(ids);
      ui.toast('已删除 ' + ids.length + ' 台设备', 'success');
      state.selected.clear();
      loadList();
    } catch (e) {
      ui.toast(e.message, 'error');
    } finally {
      ui.setBtnLoading(btnBulkDelete, false);
    }
  }

  /* =====================================================
   * 新建 / 编辑弹窗
   * ===================================================== */
  function validate(v) {
    const errors = {};
    if (!v.name) errors.name = '请输入设备名称';
    else if (v.name.length < 2 || v.name.length > 40) errors.name = '设备名称长度为 2~40 个字符';
    if (!v.type) errors.type = '请选择设备类型';
    if (!v.region) errors.region = '请选择所属区域';
    if (!v.ip) errors.ip = '请输入 IP 地址';
    else if (!IPV4.test(v.ip)) errors.ip = '请输入合法的 IPv4 地址';
    if (!v.owner) errors.owner = '请输入负责人';
    return errors;
  }

  function openFormModal(id, preset) {
    const isEdit = !!id;
    // 编辑时优先用传入的设备数据（来自详情抽屉），否则从当前页列表查找
    const device = isEdit ? preset || state.rows.find((d) => d.id === id) : null;
    if (isEdit && !device) return;
    const v = device || { name: '', type: '', region: '', ip: '', owner: '', firmware: DEFAULT_FIRMWARE };
    const firmware = v.firmware || DEFAULT_FIRMWARE;
    const fwList = FIRMWARE.includes(firmware) ? FIRMWARE : FIRMWARE.concat(firmware);
    const placeholder = isEdit ? '' : '<option value="">请选择</option>';
    const opt = (value, label, selected) =>
      '<option value="' + ui.esc(value) + '"' + (value === selected ? ' selected' : '') + '>' + ui.esc(label) + '</option>';
    const item = (name, label, control) =>
      '<div class="form-item"><label for="ff-' + name + '">' + label + '<span class="req">*</span></label>' + control +
      '<div class="form-error" data-error-for="' + name + '"></div></div>';

    const m = ui.openModal({
      title: isEdit ? '编辑设备' : '新建设备',
      width: 560,
      autofocus: true,
      body:
        '<form id="device-form" novalidate>' +
          item('name', '设备名称',
            '<input class="input" id="ff-name" name="name" type="text" maxlength="40" required autocomplete="off" placeholder="如：华东·上海·边缘网关·07" value="' + ui.esc(v.name) + '">') +
          '<div class="form-row">' +
            item('type', '设备类型',
              '<select class="select" id="ff-type" name="type" required>' + placeholder + DB.TYPES.map((t) => opt(t, DB.TYPE_LABEL[t], v.type)).join('') + '</select>') +
            item('region', '所属区域',
              '<select class="select" id="ff-region" name="region" required>' + placeholder + DB.REGIONS.map((r) => opt(r, r, v.region)).join('') + '</select>') +
          '</div>' +
          '<div class="form-row">' +
            item('ip', 'IP 地址',
              '<input class="input" id="ff-ip" name="ip" type="text" inputmode="decimal" maxlength="40" required autocomplete="off" placeholder="如：10.20.3.15" value="' + ui.esc(v.ip) + '">') +
            item('owner', '负责人',
              '<input class="input" id="ff-owner" name="owner" type="text" maxlength="40" required placeholder="请输入负责人" value="' + ui.esc(v.owner) + '">') +
          '</div>' +
          item('firmware', '固件版本',
            '<select class="select" id="ff-firmware" name="firmware">' + fwList.map((f) => opt(f, f, firmware)).join('') + '</select>') +
        '</form>',
      footer:
        '<button class="btn btn--secondary" type="button" data-act="cancel">取消</button>' +
        '<button class="btn btn--primary" type="submit" form="device-form" data-act="save">保存</button>',
    });
    const form = m.el.querySelector('#device-form');
    const saveBtn = m.el.querySelector('[data-act="save"]');
    const controls = form.querySelectorAll('input, select');
    m.el.querySelector('[data-act="cancel"]').addEventListener('click', m.close);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submit();
    });

    async function submit() {
      ui.clearErrors(form);
      const values = ui.formValues(form); // 先取值，再禁用控件
      const errors = validate(values);
      if (Object.keys(errors).length) return ui.showErrors(form, errors);
      ui.setBtnLoading(saveBtn, true);
      controls.forEach((c) => (c.disabled = true));
      let error = null;
      try {
        if (isEdit) await api.devices.update(id, values);
        else await api.devices.create(values);
      } catch (e) {
        error = e;
      }
      ui.setBtnLoading(saveBtn, false);
      controls.forEach((c) => (c.disabled = false));
      if (!error) {
        ui.toast(isEdit ? '设备信息已更新' : '设备已创建', 'success');
        m.close();
        if (!isEdit) state.page = 1;
        return loadList({ silent: true });
      }
      if (error.status === 400) {
        ui.showErrors(form, error.fields || {});
        ui.toast(error.message, 'error');
      } else if (error.status === 404) {
        ui.toast(error.message, 'error');
        m.close();
        loadList({ silent: true });
      } else {
        ui.toast(error.message, 'error');
      }
    }
  }

  /* =====================================================
   * 详情抽屉
   * ===================================================== */
  function detailHtml(data) {
    const d = data.device;
    const offline = d.status === 'offline';
    const row = (label, value, cls) => '<dt>' + label + '</dt><dd' + (cls ? ' class="' + cls + '"' : '') + '>' + value + '</dd>';
    return (
      '<div class="flex">' +
        '<span class="avatar avatar--lg">' + ui.icon(ui.typeIcon(d.type), 22) + '</span>' +
        '<b class="fw-600">' + ui.esc(d.name) + '</b>' +
        '<span class="spacer"></span>' +
        ui.statusTag(d.status, true) +
      '</div>' +
      '<div class="divider"></div>' +
      '<dl class="desc">' +
        row('设备 ID', ui.esc(d.id), 'mono') +
        row('设备类型', ui.esc(ui.typeLabel(d.type))) +
        row('所属区域', ui.esc(d.region)) +
        row('IP 地址', ui.esc(d.ip), 'mono') +
        row('负责人', ui.esc(d.owner)) +
        row('固件版本', ui.esc(d.firmware), 'mono') +
        row('CPU / 内存', offline ? '-- / --' : d.cpu + '% / ' + d.mem + '%', 'mono') +
        row('温度', d.temp + '°C', 'mono' + (d.temp >= 70 ? ' text-warning' : '')) +
        row('运行时长', ui.fmt.duration(d.uptime)) +
        row('创建时间', ui.esc(d.createdAt), 'mono') +
        row('最后在线', ui.esc(ui.fmt.relTime(d.lastSeen))) +
      '</dl>' +
      '<div class="section-title mt-24">24 小时趋势</div>' +
      '<div class="chart-box chart-box--sm"><canvas id="detail-chart"></canvas></div>' +
      '<div class="section-title mt-24">最近日志</div>' +
      '<div class="log-list">' +
        (data.logs || []).map((l) =>
          '<div class="log-item' + (l.level === 'warning' ? ' log-item--warning' : '') + '"><time>' + ui.esc(l.ts) + '</time>' +
          '<span class="log-msg">' + ui.esc(l.message) + '</span></div>'
        ).join('') +
      '</div>'
    );
  }

  function openDetail(id) {
    let closed = false;
    let chart = null;
    let current = null; // 已加载的设备数据，供「编辑设备」使用
    const dr = ui.drawer({
      title: '设备详情',
      width: 560,
      body: '<div id="detail-body">' + DETAIL_SKELETON + '</div>',
      footer:
        '<button class="btn btn--secondary" type="button" data-act="edit"><i class="ico" data-icon="pencil"></i>编辑设备</button>' +
        '<button class="btn btn--primary" type="button" data-act="close">关闭</button>',
      onClose() {
        closed = true;
        if (chart) {
          chart.destroy();
          chart = null;
        }
      },
    });
    const body = dr.body.querySelector('#detail-body');
    dr.footer.querySelector('[data-act="close"]').addEventListener('click', dr.close);
    dr.footer.querySelector('[data-act="edit"]').addEventListener('click', () => {
      dr.close();
      openFormModal(id, current);
    });

    const load = async () => {
      body.innerHTML = DETAIL_SKELETON;
      try {
        const res = await api.devices.get(id);
        if (closed) return;
        if (chart) {
          chart.destroy();
          chart = null;
        }
        current = res.data.device;
        body.innerHTML = detailHtml(res.data);
        chart = ui.lineChart(body.querySelector('#detail-chart'), {
          labels: res.data.metrics.map((m) => m.ts),
          series: [
            { name: 'CPU', color: CHART_COLORS.cpu, values: res.data.metrics.map((m) => m.cpu) },
            { name: 'MEM', color: CHART_COLORS.mem, values: res.data.metrics.map((m) => m.mem) },
          ],
          yMax: 100,
          yUnit: '%',
        });
      } catch (e) {
        if (closed) return;
        body.innerHTML = ui.state({
          kind: 'error',
          desc: e.message,
          actionHtml: '<button class="btn btn--secondary" data-retry>重试</button>',
        });
        ui.hydrateIcons(body);
        body.querySelector('[data-retry]').addEventListener('click', load);
      }
    };
    load();
  }

  /* =====================================================
   * 实时推送：离线 / 重新上线 → 1 秒防抖后静默刷新当前页
   * ===================================================== */
  let pushTimer = null;
  const pushIds = new Set();
  function onAlert(alert) {
    if (alert.title !== '设备离线' && alert.title !== '设备重新上线') return;
    pushIds.add(alert.deviceId);
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      const hit = state.rows.some((d) => pushIds.has(d.id));
      pushIds.clear();
      if (hit) loadList({ silent: true });
    }, 1000);
  }

  /* =====================================================
   * 初始化
   * ===================================================== */
  function bindEvents() {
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

    // 筛选条件变化 → 回到第一页
    [fStatus, fType, fRegion].forEach((sel) =>
      sel.addEventListener('change', () => {
        state.status = fStatus.value;
        state.type = fType.value;
        state.region = fRegion.value;
        state.page = 1;
        loadList();
      })
    );

    btnRefresh.addEventListener('click', () => loadList());
    btnNew.addEventListener('click', () => openFormModal());

    // 勾选
    checkAll.addEventListener('change', () => {
      state.rows.forEach((d) => (checkAll.checked ? state.selected.add(d.id) : state.selected.delete(d.id)));
      syncSelection();
    });
    tbody.addEventListener('change', (e) => {
      const cb = e.target.closest('.row-check');
      if (!cb) return;
      if (cb.checked) state.selected.add(cb.dataset.id);
      else state.selected.delete(cb.dataset.id);
      syncSelection();
    });

    // 行操作
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const id = btn.closest('tr[data-id]').dataset.id;
      if (btn.dataset.act === 'detail') openDetail(id);
      else if (btn.dataset.act === 'edit') openFormModal(id);
      else if (btn.dataset.act === 'toggle') handleToggle(id);
      else if (btn.dataset.act === 'remove') handleRemove(id);
    });

    // 排序
    table.querySelectorAll('th.is-sortable').forEach((th) =>
      th.addEventListener('click', () => cycleSort(th.dataset.sort))
    );

    // 批量操作
    btnBulkOnline.addEventListener('click', handleBulkOnline);
    btnBulkDelete.addEventListener('click', handleBulkDelete);
    btnBulkCancel.addEventListener('click', () => {
      state.selected.clear();
      syncSelection();
    });
  }

  /* ?new=1 → 自动打开新建弹窗；?open=<id> → 自动打开该设备的详情抽屉（来自告警中心的跳转）。处理后从地址栏去掉该参数 */
  function openNewFromQuery() {
    const params = new URLSearchParams(location.search);
    if (params.get('new') === '1') openFormModal();
    const openId = params.get('open');
    if (openId) openDetail(openId);
    if (params.get('new') === '1' || openId) {
      try {
        const url = new URL(location.href);
        url.searchParams.delete('new');
        url.searchParams.delete('open');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      } catch (e) {
        /* file:// 协议下部分浏览器禁止修改 history，忽略即可 */
      }
    }
  }

  function init() {
    if (!app.isLoggedIn()) return;
    fType.innerHTML =
      '<option value="">全部类型</option>' + DB.TYPES.map((t) => '<option value="' + t + '">' + DB.TYPE_LABEL[t] + '</option>').join('');
    fRegion.innerHTML =
      '<option value="">全部区域</option>' + DB.REGIONS.map((r) => '<option value="' + r + '">' + r + '</option>').join('');
    bindEvents();
    applySort();
    loadList();
    openNewFromQuery();
    app.onAlert(onAlert);
  }

  init();
})();
