/*
 * NOVA Ops · app.js — App Shell 行为 + 通用 UI 组件（所有页面共用）
 * 页面脚本（pages/*.js）只写内容区逻辑；导航 / 徽标 / 推送 / 退出 / 401 跳转 / API 面板均在此统一处理。
 * 对外：window.ui（组件与格式化）  window.app（Shell 事件与徽标）
 */
(function () {
  'use strict';

  const TOKEN_KEY = 'novaops.token';
  const USER_KEY = 'novaops.user';
  const MONO = '"JetBrains Mono","SF Mono","Cascadia Code",Menlo,Consolas,monospace';

  /* =====================================================
   * 1. 图标（Lucide 内联 SVG，零外部依赖）
   * ===================================================== */
  const ICONS = {
    'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'bell-ring': '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="m12 22V12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    'trash-2': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'check-check': '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
    'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'alert-triangle': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'alert-octagon': '<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'circle-x': '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'chevrons-left': '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    'chevrons-right': '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    'arrow-up-down': '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    wifi: '<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><line x1="12" x2="12.01" y1="20" y2="20"/>',
    'wifi-off': '<line x1="1" x2="23" y1="1" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'hard-drive': '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
    'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    radio: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    'loader-2': '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    'arrow-down-right': '<path d="m7 7 10 10"/><path d="M17 7v10H7"/>',
    'sliders-horizontal': '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'more-horizontal': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'external-link': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    'git-branch': '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
    'scan-line': '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>',
    'clipboard-check': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    'trending-down': '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    'circle-dot': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
    signal: '<path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    crosshair: '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    thermometer: '<path d="M14 4v10.54a4 4 0 0 1-4 0V4a2 2 0 0 1 4 0Z"/>',
    'key-round': '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    hash: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>',
    'list-checks': '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    router: '<rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6.01 18H6"/><path d="M10.01 18H10"/><path d="M15 10v4"/><path d="M17.84 7.17a4 4 0 0 0-5.66 0"/><path d="M20.66 4.34a8 8 0 0 0-11.31 0"/>',
    'satellite': '<path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  };

  function icon(name, size) {
    const p = ICONS[name];
    if (!p) {
      console.warn('[NOVA Ops] 未注册的图标：' + name);
      return '';
    }
    const s = size || 16;
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'
    );
  }
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach((el) => {
      if (el.dataset.iconDone) return;
      el.innerHTML = icon(el.dataset.icon, el.dataset.size ? +el.dataset.size : 16);
      el.dataset.iconDone = '1';
    });
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* =====================================================
   * 2. 格式化 & 业务标签
   * ===================================================== */
  const STATUS = { online: ['在线', 'success'], offline: ['离线', 'neutral'], fault: ['故障', 'danger'] };
  const LEVEL = { critical: ['严重', 'danger'], warning: ['警告', 'warning'], info: ['提示', 'info'] };
  const ALERT_STATUS = { pending: ['待处理', 'warning'], acknowledged: ['已确认', 'info'], resolved: ['已解决', 'neutral'] };

  const fmt = {
    num: (n) => (n == null ? '--' : Number(n).toLocaleString('zh-CN')),
    pct: (n) => (n == null ? '--' : Number(n).toFixed(n % 1 === 0 ? 0 : 1) + '%'),
    time: (s) => (s ? String(s).slice(11, 16) : '--'),
    date: (s) => (s ? String(s).slice(5, 10) : '--'),
    duration(hours) {
      if (!hours && hours !== 0) return '--';
      if (hours < 24) return hours + ' 小时';
      return Math.floor(hours / 24) + ' 天 ' + Math.round((hours % 24)) + ' 小时';
    },
    relTime(s) {
      if (!s || s === '从未上线') return s || '--';
      const t = new Date(String(s).replace(' ', 'T'));
      if (isNaN(t)) return s;
      const diff = Math.max(0, Date.now() - t.getTime()) / 1000;
      if (diff < 60) return '刚刚';
      if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
      if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
      return String(s).slice(5, 16);
    },
  };

  function tag(label, variant, dot) {
    return '<span class="tag tag--' + variant + (dot ? ' tag--dot' : '') + '">' + esc(label) + '</span>';
  }

  /* =====================================================
   * 3. UI 组件
   * ===================================================== */
  function ensureRoot(id, cls) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      if (cls) el.className = cls;
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, type, opts) {
    const o = opts || {};
    const root = ensureRoot('toast-root', 'toast-root');
    const t = type || 'info';
    const iconName = { success: 'check-circle', error: 'circle-x', warning: 'alert-triangle', info: 'info' }[t] || 'info';
    const el = document.createElement('div');
    el.className = 'toast toast--' + t;
    el.style.cursor = o.onClick ? 'pointer' : '';
    el.innerHTML =
      '<i class="ico" data-icon="' + iconName + '" data-size="18"></i>' +
      '<div class="toast__body">' + esc(message) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</div>' +
      '<button class="toast__close" type="button" aria-label="关闭"><i class="ico" data-icon="x" data-size="14"></i></button>';
    hydrateIcons(el);
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      el.classList.remove('is-in');
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    };
    const timer = setTimeout(close, o.duration || 3600);
    el.querySelector('.toast__close').addEventListener('click', (e) => {
      e.stopPropagation();
      clearTimeout(timer);
      close();
    });
    if (o.onClick) {
      el.addEventListener('click', () => {
        close();
        o.onClick();
      });
    }
    return el;
  }

  let activeOverlayKeyHandler = null;
  function bindEsc(mask, close) {
    activeOverlayKeyHandler = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', activeOverlayKeyHandler);
  }
  function unbindEsc() {
    if (activeOverlayKeyHandler) {
      document.removeEventListener('keydown', activeOverlayKeyHandler);
      activeOverlayKeyHandler = null;
    }
  }

  function openModal(opts) {
    const o = opts || {};
    const root = ensureRoot('modal-root');
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML =
      '<div class="modal ' + (o.className || '') + '" role="dialog" aria-modal="true" style="' + (o.width ? 'width:' + o.width + 'px' : '') + '">' +
        '<header class="modal__head"><h3>' + esc(o.title || '') + '</h3>' +
          '<button class="app-iconbtn app-iconbtn--sm modal__close" type="button" aria-label="关闭"><i class="ico" data-icon="x"></i></button></header>' +
        '<div class="modal__body"></div>' +
        (o.footer === null ? '' : '<footer class="modal__footer"></footer>') +
      '</div>';
    hydrateIcons(mask);
    const body = mask.querySelector('.modal__body');
    if (typeof o.body === 'string') body.innerHTML = o.body;
    else if (o.body) body.appendChild(o.body);
    const footerEl = mask.querySelector('.modal__footer');
    if (footerEl) {
      if (typeof o.footer === 'string') footerEl.innerHTML = o.footer;
      else if (o.footer) footerEl.appendChild(o.footer);
    }
    root.appendChild(mask);
    requestAnimationFrame(() => mask.classList.add('is-in'));
    document.body.style.overflow = 'hidden';

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      unbindEsc();
      mask.classList.remove('is-in');
      setTimeout(() => {
        mask.remove();
        if (!root.children.length) document.body.style.overflow = '';
        if (o.onClose) o.onClose();
      }, 180);
    };
    mask.addEventListener('click', (e) => {
      if (e.target === mask || e.target.closest('.modal__close')) close();
    });
    bindEsc(mask, close);
    setTimeout(() => {
      const first = mask.querySelector('input, select, textarea');
      if (first && o.autofocus !== false) first.focus();
    }, 60);
    return { el: mask, body, footer: footerEl, close };
  }

  function drawer(opts) {
    const o = opts || {};
    const root = ensureRoot('modal-root');
    const mask = document.createElement('div');
    mask.className = 'drawer-mask';
    mask.innerHTML =
      '<aside class="drawer" role="dialog" aria-modal="true" style="' + (o.width ? 'width:' + o.width + 'px' : '') + '">' +
        '<header class="drawer__head"><h3>' + esc(o.title || '') + '</h3>' +
          '<button class="app-iconbtn app-iconbtn--sm drawer__close" type="button" aria-label="关闭"><i class="ico" data-icon="x"></i></button></header>' +
        '<div class="drawer__body"></div>' +
        (o.footer ? '<footer class="drawer__footer"></footer>' : '') +
      '</aside>';
    hydrateIcons(mask);
    const body = mask.querySelector('.drawer__body');
    if (typeof o.body === 'string') body.innerHTML = o.body;
    else if (o.body) body.appendChild(o.body);
    const footerEl = mask.querySelector('.drawer__footer');
    if (footerEl && o.footer) {
      if (typeof o.footer === 'string') footerEl.innerHTML = o.footer;
      else footerEl.appendChild(o.footer);
      hydrateIcons(footerEl);
    }
    root.appendChild(mask);
    requestAnimationFrame(() => mask.classList.add('is-in'));
    document.body.style.overflow = 'hidden';
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      unbindEsc();
      mask.classList.remove('is-in');
      setTimeout(() => {
        mask.remove();
        if (!root.children.length) document.body.style.overflow = '';
        if (o.onClose) o.onClose();
      }, 220);
    };
    mask.addEventListener('click', (e) => {
      if (e.target === mask || e.target.closest('.drawer__close')) close();
    });
    bindEsc(mask, close);
    return { el: mask, body, footer: footerEl, close };
  }

  function confirm(opts) {
    const o = opts || {};
    return new Promise((resolve) => {
      const m = openModal({
        title: o.title || '确认操作',
        className: 'modal--sm',
        body: '<p class="confirm__message">' + o.message + '</p>' + (o.hint ? '<p class="confirm__hint">' + esc(o.hint) + '</p>' : ''),
        footer:
          '<button class="btn btn--secondary" type="button" data-act="cancel">' + esc(o.cancelText || '取消') + '</button>' +
          '<button class="btn ' + (o.danger ? 'btn--danger' : 'btn--primary') + '" type="button" data-act="ok">' + esc(o.confirmText || '确定') + '</button>',
        onClose: () => resolve(false),
      });
      m.el.querySelector('[data-act="cancel"]').addEventListener('click', m.close);
      m.el.querySelector('[data-act="ok"]').addEventListener('click', () => {
        resolve(true);
        m.close();
      });
    });
  }

  function state(opts) {
    const o = opts || {};
    const kind = o.kind || 'empty';
    return (
      '<div class="state state--' + (kind === 'error' ? 'error' : kind === 'success' ? 'success' : 'empty') + '">' +
        '<div class="state__icon"><i class="ico" data-icon="' + (o.icon || (kind === 'error' ? 'wifi-off' : kind === 'success' ? 'check-circle' : 'inbox')) + '" data-size="24"></i></div>' +
        '<div class="state__title">' + esc(o.title || (kind === 'error' ? '加载失败' : kind === 'success' ? '操作成功' : '暂无数据')) + '</div>' +
        (o.desc ? '<div class="state__desc">' + esc(o.desc) + '</div>' : '') +
        (o.actionHtml ? '<div class="state__action">' + o.actionHtml + '</div>' : '') +
      '</div>'
    );
  }

  /* ---------- 表单 ---------- */
  function formValues(form) {
    const out = {};
    form.querySelectorAll('[name]').forEach((el) => {
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else out[el.name] = typeof el.value === 'string' ? el.value.trim() : el.value;
    });
    return out;
  }
  function clearErrors(form) {
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    form.querySelectorAll('.form-error').forEach((el) => {
      el.textContent = '';
      el.classList.remove('is-show');
    });
  }
  function showErrors(form, errors) {
    clearErrors(form);
    let first = null;
    Object.keys(errors || {}).forEach((k) => {
      const ctrl = form.querySelector('[name="' + k + '"]');
      if (ctrl) {
        ctrl.classList.add('is-invalid');
        const box = form.querySelector('[data-error-for="' + k + '"]');
        if (box) {
          box.textContent = errors[k];
          box.classList.add('is-show');
        }
        if (!first) first = ctrl;
      }
    });
    if (first) first.focus();
  }
  const setBtnLoading = (btn, on, text) => {
    if (!btn) return;
    btn.classList.toggle('is-loading', !!on);
    btn.disabled = !!on;
    if (text && !on) btn.textContent = text;
  };

  /* ---------- 分页 ---------- */
  function pageList(page, pages) {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const set = new Set([1, pages, page - 1, page, page + 1]);
    if (page <= 3) [2, 3, 4].forEach((i) => set.add(i));
    if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((i) => set.add(i));
    const arr = Array.from(set).filter((i) => i >= 1 && i <= pages).sort((a, b) => a - b);
    const out = [];
    arr.forEach((p, i) => {
      if (i && p - arr[i - 1] > 1) out.push('...');
      out.push(p);
    });
    return out;
  }
  function pagination(container, cfg) {
    const c = cfg || {};
    const pages = Math.max(1, Math.ceil((c.total || 0) / (c.pageSize || 10)));
    const page = Math.min(Math.max(1, c.page || 1), pages);
    const btn = (p, label, cls, disabled) =>
      '<button type="button" class="page-btn ' + (cls || '') + '" data-page="' + p + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
    let html =
      '<div class="pagination__info">共 <b>' + (c.total || 0) + '</b> 条' + (c.extra || '') + '</div>' +
      '<div class="pagination__pages">' +
        (c.pageSizeOptions ? '<select class="select pagination__size" aria-label="每页条数">' + c.pageSizeOptions.map((s) => '<option value="' + s + '"' + (s === c.pageSize ? ' selected' : '') + '>' + s + ' 条/页</option>').join('') + '</select>' : '') +
        btn(1, '<i class="ico" data-icon="chevrons-left"></i>', '', page === 1) +
        btn(page - 1, '<i class="ico" data-icon="chevron-left"></i>', '', page === 1);
    pageList(page, pages).forEach((p) => {
      if (p === '...') html += '<span class="page-btn page-btn--ellipsis">…</span>';
      else html += btn(p, p, p === page ? 'is-active' : '', false);
    });
    html += btn(page + 1, '<i class="ico" data-icon="chevron-right"></i>', '', page === pages) +
      btn(pages, '<i class="ico" data-icon="chevrons-right"></i>', '', page === pages) + '</div>';
    container.classList.add('pagination');
    container.innerHTML = html;
    hydrateIcons(container);
    container.querySelectorAll('.page-btn[data-page]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = +b.dataset.page;
        if (p && p !== page && c.onChange) c.onChange(p);
      });
    });
    const size = container.querySelector('.pagination__size');
    if (size) size.addEventListener('change', () => c.onPageSizeChange && c.onPageSizeChange(+size.value));
  }

  /* ---------- 图表（原生 Canvas） ---------- */
  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function fitCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    if (!w || !h) return null;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function lineChart(canvas, cfg) {
    const wrap = canvas.parentElement;
    const tip = document.createElement('div');
    tip.className = 'chart-tip';
    tip.hidden = true;
    wrap.appendChild(tip);
    const pad = { l: 40, r: 14, t: 14, b: 26 };
    let hover = -1;
    const text = cssVar('--text-muted') || '#5c6b7c';
    const gridColor = 'rgba(255,255,255,.06)';

    function draw() {
      const f = fitCanvas(canvas);
      if (!f) return;
      const { ctx, w, h } = f;
      const n = cfg.series.length ? cfg.series[0].values.length : 0;
      const yMax = cfg.yMax || 100;
      const plotW = w - pad.l - pad.r;
      const plotH = h - pad.t - pad.b;
      ctx.clearRect(0, 0, w, h);
      ctx.font = '11px ' + MONO;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + (plotH * i) / 4;
        ctx.strokeStyle = gridColor;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(w - pad.r, y);
        ctx.stroke();
        ctx.fillStyle = text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round((yMax * (4 - i)) / 4)) + (cfg.yUnit || ''), pad.l - 8, y);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const ticks = Math.min(6, n);
      for (let i = 0; i < ticks; i++) {
        const idx = Math.round((i * (n - 1)) / Math.max(1, ticks - 1));
        const x = pad.l + plotW * (n > 1 ? idx / (n - 1) : 0);
        ctx.fillText(String((cfg.labels || [])[idx] || ''), x, pad.t + plotH + 8);
      }
      const xAt = (i) => pad.l + plotW * (n > 1 ? i / (n - 1) : 0);
      const yAt = (v) => pad.t + plotH * (1 - Math.min(Math.max(v, 0), yMax) / yMax);
      cfg.series.forEach((s) => {
        const pts = s.values.map((v, i) => [xAt(i), yAt(v)]);
        if (s.fill !== false && pts.length) {
          const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
          g.addColorStop(0, hexA(s.color, 0.28));
          g.addColorStop(1, hexA(s.color, 0));
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pad.t + plotH);
          pts.forEach((p) => ctx.lineTo(p[0], p[1]));
          ctx.lineTo(pts[pts.length - 1][0], pad.t + plotH);
          ctx.closePath();
          ctx.fillStyle = g;
          ctx.fill();
        }
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width || 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        if (s.dashed) {
          ctx.setLineDash([]);
        }
      });
      if (hover >= 0 && hover < n) {
        const x = xAt(hover);
        ctx.strokeStyle = 'rgba(45,212,191,.45)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, pad.t);
        ctx.lineTo(x, pad.t + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        cfg.series.forEach((s) => {
          const v = s.values[hover];
          if (v == null) return;
          ctx.beginPath();
          ctx.arc(x, yAt(v), 4, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.fill();
          ctx.strokeStyle = cssVar('--bg') || '#0b0f14';
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }
    }
    function setHover(idx, x) {
      hover = idx;
      draw();
      if (idx < 0) {
        tip.hidden = true;
        return;
      }
      const labels = cfg.labels || [];
      tip.innerHTML =
        '<div class="chart-tip__time">' + esc(labels[idx] || '') + '</div>' +
        cfg.series.map((s) => '<div><i style="background:' + s.color + '"></i>' + esc(s.name) + '<b>' + esc(s.values[idx] == null ? '--' : s.values[idx]) + (cfg.yUnit || '') + '</b></div>').join('');
      tip.hidden = false;
      const tw = tip.offsetWidth;
      const left = x + 14 + tw > wrap.clientWidth ? x - tw - 14 : x + 14;
      tip.style.left = Math.max(pad.l, left) + 'px';
    }
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const n = cfg.series.length ? cfg.series[0].values.length : 0;
      const plotW = rect.width - pad.l - pad.r;
      const r = (x - pad.l) / plotW;
      if (r < 0 || r > 1 || n === 0) return setHover(-1);
      setHover(Math.round(r * (n - 1)), x);
    };
    const onLeave = () => setHover(-1);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    draw();
    return {
      update(next) {
        Object.assign(cfg, next);
        draw();
      },
      destroy() {
        ro.disconnect();
        tip.remove();
      },
    };
  }

  function donut(canvas, cfg) {
    const total = cfg.segments.reduce((s, x) => s + x.value, 0) || 1;
    function draw() {
      const f = fitCanvas(canvas);
      if (!f) return;
      const { ctx, w, h } = f;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const r = Math.min(w, h) / 2 - 10;
      const thickness = cfg.thickness || 14;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      let start = -Math.PI / 2;
      const gap = cfg.segments.length > 1 ? 0.06 : 0;
      cfg.segments.forEach((s) => {
        const angle = (s.value / total) * Math.PI * 2 - gap;
        if (angle <= 0) return;
        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.arc(cx, cy, r, start + gap / 2, start + gap / 2 + angle);
        ctx.stroke();
        start += angle + gap;
      });
      ctx.fillStyle = cssVar('--text') || '#e6edf3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 26px ' + MONO;
      ctx.fillText(String(cfg.centerValue == null ? '' : cfg.centerValue), cx, cy - 6);
      ctx.fillStyle = cssVar('--text-muted') || '#5c6b7c';
      ctx.font = '12px ' + cssVar('--font-body');
      ctx.fillText(String(cfg.centerTitle || ''), cx, cy + 16);
    }
    const ro = new ResizeObserver(draw);
    ro.observe(canvas.parentElement);
    draw();
    return { update() { draw(); }, destroy() { ro.disconnect(); } };
  }

  const ui = {
    icon, esc, hydrateIcons, tag,
    toast, openModal, drawer, confirm, state,
    pagination, lineChart, donut, hexA, cssVar,
    formValues, clearErrors, showErrors, setBtnLoading,
    fmt,
    statusLabel: (s) => (STATUS[s] ? STATUS[s][0] : s),
    statusTag: (s, dot) => (STATUS[s] ? tag(STATUS[s][0], STATUS[s][1], dot) : tag(s, 'neutral', dot)),
    levelLabel: (l) => (LEVEL[l] ? LEVEL[l][0] : l),
    levelTag: (l, dot) => (LEVEL[l] ? tag(LEVEL[l][0], LEVEL[l][1], dot) : tag(l, 'neutral', dot)),
    alertStatusLabel: (s) => (ALERT_STATUS[s] ? ALERT_STATUS[s][0] : s),
    alertStatusTag: (s, dot) => (ALERT_STATUS[s] ? tag(ALERT_STATUS[s][0], ALERT_STATUS[s][1], dot) : tag(s, 'neutral', dot)),
    typeLabel: (t) => DB.TYPE_LABEL[t] || t,
    typeTag: (t) => tag(DB.TYPE_LABEL[t] || t, 'neutral', false),
    typeIcon: (t) => ({ gateway: 'router', sensor: 'activity', camera: 'video', server: 'server', plc: 'cpu' }[t] || 'box'),
    levelIcon: (l) => ({ critical: 'alert-octagon', warning: 'alert-triangle', info: 'info' }[l] || 'info'),
    revealStagger(root) {
      const els = (root || document).querySelectorAll('.reveal:not([data-revealed])');
      els.forEach((el, i) => {
        el.style.animationDelay = i * 70 + 'ms';
        el.dataset.revealed = '1';
      });
    },
  };
  window.ui = ui;

  /* =====================================================
   * 4. App Shell 行为
   * ===================================================== */
  const PAGE_META = {
    dashboard: { title: '监控总览', subtitle: '实时运行态势与关键指标' },
    devices: { title: '设备管理', subtitle: '设备台账、状态与配置管理' },
    alerts: { title: '告警中心', subtitle: '告警推送、处置与跟踪' },
  };
  const alertCbs = [];
  const faultCbs = [];
  let pendingCount = 0;
  const $ = (s, r) => (r || document).querySelector(s);

  function setBadges(n) {
    pendingCount = n;
    const txt = n > 99 ? '99+' : n > 0 ? String(n) : '';
    ['#nav-alert-badge', '#top-alert-badge'].forEach((s) => {
      const el = $(s);
      if (!el) return;
      el.textContent = txt;
      el.hidden = n <= 0;
    });
  }

  function applyFaultUI(on) {
    const live = $('#live-indicator');
    const footer = $('.app-nav__footer');
    const connText = $('#conn-text');
    const toggle = $('#fault-toggle');
    if (live) {
      live.classList.toggle('is-fault', on);
      live.innerHTML = on
        ? '<span class="dot dot--danger dot--pulse"></span>实时推送已断开'
        : '<span class="dot dot--success dot--pulse"></span>实时推送已连接';
    }
    if (footer) footer.classList.toggle('is-fault', on);
    const dot = footer ? footer.querySelector('.app-conn .dot') : null;
    if (dot) dot.className = 'dot ' + (on ? 'dot--danger' : 'dot--success');
    if (connText) connText.textContent = on ? '后端服务不可用' : '后端服务正常';
    if (toggle) toggle.checked = on;
  }

  function initApiPanel() {
    const fab = $('#api-fab');
    const panel = $('#api-panel');
    const body = $('#api-log-body');
    const empty = $('#api-log-empty');
    const count = $('#api-fab-count');
    const latency = $('#conn-latency');
    if (!fab || !panel) return;
    let total = 0;
    const rows = [];

    const renderRow = (e) => {
      const t = new Date(e.ts);
      const hh = (n) => String(n).padStart(2, '0');
      const statusCls = e.status === 200 || e.status === 101 ? 'is-ok' : e.status === 401 || e.status === 404 ? 'is-warn' : 'is-err';
      const statusTxt = e.status === 0 ? 'ERR' : e.status === 101 ? 'PUSH' : String(e.status);
      return (
        '<tr><td class="t-time">' + hh(t.getHours()) + ':' + hh(t.getMinutes()) + ':' + hh(t.getSeconds()) + '</td>' +
        '<td><span class="m-chip m-chip--' + e.method + '">' + e.method + '</span></td>' +
        '<td class="t-path mono" title="' + esc(e.url) + '">' + esc(e.url) + '</td>' +
        '<td class="t-status ' + statusCls + '">' + statusTxt + '</td>' +
        '<td class="t-ms mono">' + (e.ms || 0) + ' ms</td></tr>'
      );
    };
    const render = () => {
      body.innerHTML = rows.join('');
      empty.hidden = rows.length > 0;
    };
    api.onRequest((e) => {
      rows.unshift(renderRow(e));
      if (rows.length > 80) rows.pop();
      total += 1;
      count.textContent = total > 99 ? '99+' : String(total);
      if (latency && !e.push) latency.textContent = e.ms + ' ms';
      if (!panel.hidden) render();
    });
    fab.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      fab.classList.toggle('is-active', !panel.hidden);
      if (!panel.hidden) render();
    });
    $('#api-close').addEventListener('click', () => {
      panel.hidden = true;
      fab.classList.remove('is-active');
    });
    $('#api-clear').addEventListener('click', () => {
      rows.length = 0;
      total = 0;
      count.textContent = '0';
      render();
    });
    $('#api-reset').addEventListener('click', () => {
      ui.toast('模拟数据已重置，页面即将刷新', 'success');
      setTimeout(() => {
        DB.reset();
        location.reload();
      }, 600);
    });
  }

  function initShell() {
    const page = document.body.dataset.page || '';
    const meta = PAGE_META[page];
    if (meta) {
      const h = $('#page-title');
      const s = $('#page-subtitle');
      if (h) h.textContent = meta.title;
      if (s) s.textContent = meta.subtitle;
    }
    /* 导航激活（唯一规则：按 body[data-page] 匹配 data-nav） */
    document.querySelectorAll('.app-menu__item[data-nav]').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === page);
      if (a.dataset.nav === page) a.setAttribute('aria-current', 'page');
    });
    /* 用户信息 */
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch (e) {
      user = null;
    }
    if (user) {
      const name = $('#user-name'), av = $('#user-avatar'), mn = $('#user-meta-name'), mr = $('#user-meta-role');
      if (name) name.textContent = user.name;
      if (av) av.textContent = user.avatarText || (user.name || '?').slice(0, 1);
      if (mn) mn.textContent = user.name;
      if (mr) mr.textContent = user.role === 'admin' ? '管理员 · 全部权限' : '运维员 · 只读权限';
    }
    const userBtn = $('#user-btn'), userMenu = $('#user-menu');
    if (userBtn && userMenu) {
      userBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userMenu.hidden = !userMenu.hidden;
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.app-user')) userMenu.hidden = true;
      });
    }
    const logout = $('#btn-logout');
    if (logout) {
      logout.addEventListener('click', () => {
        api.auth.logout().catch(() => {}).finally(() => {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          location.href = 'login.html';
        });
      });
    }
    const bell = $('#btn-alerts');
    if (bell) bell.addEventListener('click', () => (location.href = 'alerts.html'));

    /* 故障注入 */
    const toggle = $('#fault-toggle');
    if (toggle) {
      toggle.checked = api.isFault();
      applyFaultUI(api.isFault());
      toggle.addEventListener('change', () => {
        api.setFault(toggle.checked);
        ui.toast(toggle.checked ? '故障注入已开启：所有接口请求将失败' : '故障注入已关闭：接口恢复正常', toggle.checked ? 'error' : 'success', { duration: 2600 });
      });
    }
    api.onFaultChange((on) => {
      applyFaultUI(on);
      faultCbs.forEach((cb) => { try { cb(on); } catch (e) { /* ignore */ } });
    });

    /* 401 统一跳转 */
    api.onUnauthorized(() => {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      ui.toast('登录状态已过期，请重新登录', 'warning');
      setTimeout(() => (location.href = 'login.html'), 600);
    });

    /* 告警徽标 + 实时推送 */
    api.alerts
      .list({ status: 'pending', page: 1, pageSize: 1 })
      .then((r) => setBadges(r.data.total))
      .catch(() => setBadges(pendingCount));
    api.alerts.subscribe((alert) => {
      setBadges(pendingCount + 1);
      const t = alert.level === 'critical' ? 'error' : alert.level === 'warning' ? 'warning' : 'info';
      ui.toast('新告警：' + alert.title, t, { sub: alert.deviceName, onClick: () => (location.href = 'alerts.html') });
      alertCbs.forEach((cb) => { try { cb(alert); } catch (e) { /* ignore */ } });
    });

    initApiPanel();
    ui.revealStagger($('#page-content'));
  }

  function init() {
    hydrateIcons(document);
    if (document.querySelector('.app-nav')) initShell();
  }

  window.app = {
    init,
    page: document.body.dataset.page || '',
    onAlert(cb) { alertCbs.push(cb); },
    onFaultChange(cb) { faultCbs.push(cb); },
    getPendingCount: () => pendingCount,
    refreshAlertBadge() {
      api.alerts
        .list({ status: 'pending', page: 1, pageSize: 1 })
        .then((r) => setBadges(r.data.total))
        .catch(() => {});
    },
    setPending(n) { setBadges(n); },
    user() {
      try {
        return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      } catch (e) {
        return null;
      }
    },
    isLoggedIn() {
      return !!api.getToken();
    },
    loginUrl() {
      const f = location.pathname.split('/').pop() || 'index.html';
      return 'login.html?redirect=' + encodeURIComponent(f);
    },
  };

  /* 鉴权守卫：未登录访问业务页 → 登录页 */
  if (app.page !== 'login' && !api.getToken() && document.querySelector('.app-nav')) {
    location.replace(app.loginUrl());
  } else {
    init();
  }
})();
