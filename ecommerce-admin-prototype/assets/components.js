/* components.js —— 共享组件层：App Shell 挂载、图标渲染、反馈组件、表格、分页、表单校验、SVG 图表、格式化
   每个页面在 components.js 之后加载自己的页面脚本；页面脚本只填充 <main class="app-content">。 */
(function () {
  const A = window.A = window.A || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  A.$ = $; A.$$ = $$;
  A.on = (sel, evt, fn, root) => { const el = typeof sel === 'string' ? $(sel, root || document) : sel; if (el) el.addEventListener(evt, fn); return el; };
  A.delegate = (root, sel, evt, fn) => { (root || document).addEventListener(evt, e => { const t = e.target.closest(sel); if (t && (root || document).contains(t)) fn(e, t); }); };
  A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.qs = name => new URLSearchParams(location.search).get(name);
  A.go = url => { location.href = url; };
  A.nextTick = fn => setTimeout(fn, 0);

  /* ---------- 本地偏好（主题 / 侧栏折叠） ---------- */
  const store = A.store = {
    get(k, d) { try { const v = localStorage.getItem('ysop_pref_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ysop_pref_' + k, JSON.stringify(v)); } catch (e) { } }
  };

  /* ---------- 图标 ---------- */
  A.icon = (name, size = 16, cls = '') => `<svg class="ico ${cls}" data-icon="${name}" style="font-size:${size}px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(window.ICONS || {})[name] || window.ICONS.info}</svg>`;
  A.renderIcons = (root = document) => {
    $$('i.ico[data-icon]', root).forEach(el => {
      const name = el.dataset.icon; const size = el.dataset.size || 16; const extra = Array.from(el.classList).filter(c => c !== 'ico').join(' ');
      const html = A.icon(name, size, extra);
      el.insertAdjacentHTML('beforebegin', html); el.remove();
    });
  };

  /* ---------- 格式化 ---------- */
  const pad2 = n => String(n).padStart(2, '0');
  A.fmt = {
    money: (n, digits = 2) => '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits }),
    num: n => Number(n || 0).toLocaleString('zh-CN'),
    compact: n => { n = Number(n); if (Math.abs(n) >= 1e8) return (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + '亿'; if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(1).replace(/\.0$/, '') + '万'; return String(Math.round(n)); },
    pct: (n, d = 2) => Number(n || 0).toFixed(d) + '%',
    date: (str, fmt = 'YYYY-MM-DD HH:mm') => { if (!str) return '-'; const s = String(str); const [d, t] = s.split(/[T ]/); const [y, m, dd] = (d || '').split('-'); const [hh, mm, ss] = (t || '00:00:00').split(':'); return fmt.replace('YYYY', y).replace('MM', m).replace('DD', dd).replace('HH', hh).replace('mm', mm).replace('ss', ss); },
    day: str => (str || '').slice(0, 10),
    rel: str => { if (!str) return '-'; const t = new Date(String(str).replace(/-/g, '/')).getTime(); if (isNaN(t)) return str; const diff = (Date.now() - t) / 1000; if (diff < 60) return '刚刚'; if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前'; if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前'; if (diff < 86400 * 30) return Math.floor(diff / 86400) + ' 天前'; return A.fmt.day(str); },
    phone: p => String(p || '').replace(/(\d{3})\d{4}(\d{4})/, '$1****$2'),
    signed: (n, d = 1) => (n > 0 ? '+' : '') + Number(n || 0).toFixed(d)
  };

  /* ---------- 标签 / 状态 ---------- */
  A.tag = (color, text, icon) => `<span class="tag tag-${color}">${icon ? A.icon(icon, 12) : ''}${A.esc(text)}</span>`;
  A.dictTag = (dictKey, status, colorKey) => { const d = A.db.dict; return d[dictKey][status] ? A.tag(d[colorKey][status], d[dictKey][status]) : A.tag('gray', status); };
  A.orderTag = s => A.dictTag('orderStatus', s, 'orderStatusColor');
  A.productTag = s => A.dictTag('productStatus', s, 'productStatusColor');
  A.afterSaleTag = s => A.dictTag('afterSaleStatus', s, 'afterSaleStatusColor');
  A.shipmentTag = s => A.dictTag('shipmentStatus', s, 'shipmentStatusColor');
  A.levelTag = lv => A.tag(A.db.dict.levelColor[lv], A.db.dict.level[lv], 'award');
  A.txnTag = s => A.dictTag('txnType', s, 'txnTypeColor');
  A.statusDot = (color, text) => `<span class="status-dot status-${color}">${A.esc(text)}</span>`;
  A.delta = (v, { good = 'up', suffix = '%' } = {}) => {
    const n = Number(v) || 0; const dir = n > 0.0001 ? 'up' : n < -0.0001 ? 'down' : 'flat';
    const isGood = dir === 'flat' ? true : dir === good;
    const cls = dir === 'flat' ? 'flat' : (isGood ? 'up' : 'down');
    const icon = dir === 'flat' ? 'minus' : dir === 'up' ? 'arrow-up-right' : 'arrow-down-right';
    return `<span class="delta ${cls}">${A.icon(icon, 12)}${dir === 'flat' ? '0.0' : Math.abs(n).toFixed(1)}${suffix}</span>`;
  };
  A.thumb = (cover, size = '') => `<span class="thumb ${size}" style="background:linear-gradient(135deg,${cover.from},${cover.to})">${A.esc(cover.label || '')}</span>`;
  A.avatar = (name, size = '') => `<span class="avatar ${size}">${A.esc(String(name || '?').slice(-2))}</span>`;

  /* ---------- 区块 ---------- */
  A.empty = (text = '暂无数据', { icon = 'inbox', desc = '', action = '', small = false } = {}) => `<div class="empty ${small ? 'empty-sm' : ''}"><div class="empty-icon">${A.icon(icon, small ? 18 : 28)}</div><div class="empty-title">${A.esc(text)}</div>${desc ? `<div class="empty-desc">${A.esc(desc)}</div>` : ''}${action ? `<div class="empty-action">${action}</div>` : ''}</div>`;
  A.skeleton = (rows = 4, { widths = [80, 60, 40], height = '' } = {}) => `<div class="skeleton">${Array.from({ length: rows }, (_, i) => `<div class="skeleton-line w-${widths[i % widths.length]} ${height}" style="animation-delay:${i * 0.08}s"></div>`).join('')}</div>`;
  A.skeletonGrid = (n = 4, h = 160) => `<div class="grid-4" style="grid-template-columns:repeat(${n},1fr)">${Array.from({ length: n }, () => `<div class="skeleton-line skeleton-card" style="height:${h}px"></div>`).join('')}</div>`;
  A.loadingMask = el => { const m = document.createElement('div'); m.className = 'loading-mask'; m.innerHTML = '<div class="spin spin-lg"></div>'; if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.appendChild(m); return () => m.remove(); };
  A.pageHeader = (title, desc = '', actions = '') => `<div class="page-header"><div><h1>${title}</h1>${desc ? `<div class="desc">${desc}</div>` : ''}</div><div class="actions">${actions}</div></div>`;
  A.steps = (current, steps) => `<div class="steps">${steps.map((s, i) => `<div class="step ${i < current ? 'done' : ''} ${i === current ? 'active' : ''}"><div class="step-icon">${i < current ? A.icon('check', 14) : i + 1}</div><div class="step-title">${A.esc(s)}</div></div>`).join('')}</div>`;
  A.timeline = items => `<div class="timeline">${items.map((it, i) => `<div class="timeline-item ${i === 0 ? 'active' : ''} ${it.done ? 'done' : ''}"><span class="timeline-dot"></span><div class="timeline-time">${A.esc(it.time)}</div><div class="timeline-text">${A.esc(it.text)}</div></div>`).join('')}</div>`;
  A.desc = (items, { cols = 2, title = '' } = {}) => `${title ? `<div class="desc-title">${A.esc(title)}</div>` : ''}<div class="desc ${cols === 1 ? 'desc-1' : cols === 3 ? 'desc-3' : ''}">${items.map(i => `<div class="desc-item"><span class="desc-label">${A.esc(i.label)}</span><span class="desc-value">${i.html ? i.value : A.esc(i.value)}</span></div>`).join('')}</div>`;
  /* 页签/分段器：自身维护 active 状态（切换后再次点击其它项仍会触发 onChange） */
  A.tabs = (el, tabs, active, onChange) => {
    el.classList.add('tabs'); el.__active = active;
    el.innerHTML = tabs.map(t => `<div class="tab ${t.key === active ? 'active' : ''}" data-tab="${t.key}">${A.esc(t.label)}${t.count !== undefined && t.count !== null ? `<span class="tab-count">${t.count}</span>` : ''}</div>`).join('');
    el.onclick = e => { const t = e.target.closest('.tab'); if (!t) return; const k = t.dataset.tab; if (k === el.__active) return; el.__active = k; $$('.tab', el).forEach(x => x.classList.toggle('active', x.dataset.tab === k)); onChange(k); };
  };
  A.segmented = (el, opts, active, onChange) => {
    el.classList.add('segmented'); el.__active = active;
    el.innerHTML = opts.map(o => `<button type="button" class="${o.key === active ? 'active' : ''}" data-seg="${o.key}">${A.esc(o.label)}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-seg]'); if (!b) return; const k = b.dataset.seg; if (k === el.__active) return; el.__active = k; $$('[data-seg]', el).forEach(x => x.classList.toggle('active', x.dataset.seg === k)); onChange(k); };
  };
  A.progress = (pct, color = '') => `<div class="progress"><div class="progress-bar"><div class="progress-inner ${color}" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div><span class="progress-text">${Math.round(pct)}%</span></div>`;

  /* ---------- Toast ---------- */
  function overlays() { let o = $('#app-overlays'); if (!o) { o = document.createElement('div'); o.id = 'app-overlays'; document.body.appendChild(o); } return o; }
  A.overlays = overlays;
  function toast(type, msg, duration = 3000) {
    const icons = { success: 'check-circle', error: 'x-circle', info: 'info', warning: 'alert-triangle', loading: '' };
    let w = $('.toast-wrap', overlays()); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; overlays().appendChild(w); }
    const t = document.createElement('div'); t.className = `toast toast-${type}`;
    t.innerHTML = `${type === 'loading' ? '<span class="spin"></span>' : A.icon(icons[type] || 'info', 16)}<span>${A.esc(msg)}</span>`;
    w.appendChild(t);
    const close = () => { t.classList.add('leaving'); setTimeout(() => t.remove(), 200); };
    if (type !== 'loading') setTimeout(close, duration);
    return close;
  }
  A.toast = { success: m => toast('success', m), error: (m, d = 4000) => toast('error', m, d), info: m => toast('info', m), warning: m => toast('warning', m), loading: m => toast('loading', m), close: fn => fn && fn() };

  /* ---------- Modal / Drawer ---------- */
  A.modal = function ({ title = '', width = 520, content = '', footer, okText = '确定', cancelText = '取消', onOk, maskClosable = true, className = '', hideFooter = false, hideHeader = false, onClose } = {}) {
    const mask = document.createElement('div'); mask.className = 'modal-mask';
    mask.innerHTML = `<div class="modal ${className}" style="width:${width}px" role="dialog" aria-modal="true">${hideHeader ? '' : `<div class="modal-header"><div class="modal-title">${title}</div><span class="modal-close">${A.icon('x', 16)}</span></div>`}<div class="modal-body"></div>${hideFooter ? '' : footer !== undefined ? `<div class="modal-footer">${footer}</div>` : `<div class="modal-footer"><button type="button" class="btn" data-act="cancel">${cancelText}</button><button type="button" class="btn btn-primary" data-act="ok">${okText}</button></div>`}</div>`;
    const body = $('.modal-body', mask);
    if (typeof content === 'function') content(body); else if (content) body.innerHTML = content;
    A.renderIcons(mask);
    overlays().appendChild(mask);
    document.body.style.overflow = 'hidden';
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const close = () => { document.removeEventListener('keydown', onKey); mask.remove(); document.body.style.overflow = ''; if (onClose) onClose(); };
    const okBtn = $('[data-act="ok"]', mask);
    if (okBtn) okBtn.addEventListener('click', async () => {
      if (okBtn.disabled) return;
      if (!onOk) { close(); return; }
      const orig = okBtn.innerHTML; okBtn.disabled = true; okBtn.innerHTML = '<span class="spin"></span>处理中';
      try { const r = await onOk(body); if (r === false) { okBtn.disabled = false; okBtn.innerHTML = orig; } else close(); }
      catch (err) { console.error(err); okBtn.disabled = false; okBtn.innerHTML = orig; A.toast.error('操作失败，请稍后重试'); }
    });
    const cancelBtn = $('[data-act="cancel"]', mask); if (cancelBtn) cancelBtn.addEventListener('click', close);
    const x = $('.modal-close', mask); if (x) x.addEventListener('click', close);
    if (maskClosable) mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    const first = $('input,select,textarea', body); if (first) setTimeout(() => first.focus(), 50);
    return { el: mask, body, close };
  };
  A.confirm = ({ title = '确认操作', content = '', okText = '确定', cancelText = '取消', icon = 'warning', okType = 'danger' } = {}) => new Promise(resolve => {
    const icons = { info: 'info', warning: 'alert-triangle', danger: 'alert-triangle', success: 'check-circle' };
    const m = A.modal({
      hideHeader: true, width: 420, className: 'modal-confirm', onClose: () => resolve(false),
      content: `<div class="modal-confirm-icon ${icon}">${A.icon(icons[icon] || 'warning', 22)}</div><div><div class="modal-confirm-title">${title}</div><div class="modal-confirm-content">${content}</div></div>`,
      footer: `<button type="button" class="btn" data-act="cancel">${cancelText}</button><button type="button" class="btn ${okType === 'danger' ? 'btn-danger' : 'btn-primary'}" data-act="ok">${okText}</button>`,
      onOk: () => { resolve(true); }
    });
    $('[data-act="cancel"]', m.el).addEventListener('click', () => resolve(false));
    m.el.addEventListener('mousedown', e => { if (e.target === m.el) resolve(false); });
  });
  A.drawer = ({ title = '', width = 560, content = '', footer = '' } = {}) => {
    const mask = document.createElement('div'); mask.className = 'drawer-mask';
    mask.innerHTML = `<div class="drawer" style="width:${width}px" role="dialog"><div class="drawer-header"><div class="drawer-title">${title}</div><span class="modal-close">${A.icon('x', 16)}</span></div><div class="drawer-body"></div>${footer ? `<div class="drawer-footer">${footer}</div>` : ''}</div>`;
    const body = $('.drawer-body', mask);
    if (typeof content === 'function') content(body); else body.innerHTML = content;
    A.renderIcons(mask); overlays().appendChild(mask); document.body.style.overflow = 'hidden';
    const close = () => { mask.remove(); document.body.style.overflow = ''; };
    $('.modal-close', mask).addEventListener('click', close);
    mask.addEventListener('mousedown', e => { if (e.target === mask) close(); });
    document.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } });
    return { el: mask, body, close };
  };

  /* ---------- 表单 ---------- */
  A.validate = function (form, rules = {}) {
    const values = {}; const errors = {};
    $$('[name]', form).forEach(input => {
      const name = input.name; if (!name) return;
      if (input.type === 'checkbox') values[name] = input.checked;
      else if (input.type === 'radio') { if (input.checked) values[name] = input.value; else if (!(name in values)) values[name] = ''; }
      else if (input.type === 'number' || input.dataset.type === 'number') values[name] = input.value === '' ? '' : Number(input.value);
      else values[name] = input.value.trim();
    });
    Object.keys(rules).forEach(name => {
      const val = values[name]; let msg = '';
      for (const rule of rules[name]) {
        const empty = val === '' || val === undefined || val === null;
        if (rule.required && empty) { msg = rule.message || '该项为必填项'; break; }
        if (!empty) {
          if (rule.pattern && !rule.pattern.test(String(val))) { msg = rule.message || '格式不正确'; break; }
          if (rule.min !== undefined && Number(val) < rule.min) { msg = rule.message || `不能小于 ${rule.min}`; break; }
          if (rule.max !== undefined && Number(val) > rule.max) { msg = rule.message || `不能大于 ${rule.max}`; break; }
          if (rule.len && String(val).length !== rule.len) { msg = rule.message || `长度需为 ${rule.len} 位`; break; }
          if (rule.validator) { const r = rule.validator(val, values); if (typeof r === 'string') { msg = r; break; } }
        }
      }
      if (msg) errors[name] = msg;
    });
    $$('[name]', form).forEach(input => A.markError(input, errors[input.name]));
    return { valid: Object.keys(errors).length === 0, values, errors };
  };
  A.markError = function (input, msg) {
    const item = input.closest('.form-item'); if (!item) return;
    const name = input.name;
    const existing = Array.from(item.querySelectorAll('.form-explain.error')).filter(e => e.dataset.for === name)[0];
    if (msg) { item.classList.add('has-error'); if (existing) existing.textContent = msg; else { const el = document.createElement('div'); el.className = 'form-explain error'; el.dataset.for = name; el.textContent = msg; item.appendChild(el); } }
    else { item.classList.remove('has-error'); if (existing) existing.remove(); }
  };
  /* 输入即校验：只对已经出过错的字段实时修正 */
  A.liveValidate = function (form, rules) {
    form.addEventListener('input', e => { const input = e.target.closest('[name]'); if (!input) return; const item = input.closest('.form-item'); if (!item || !item.classList.contains('has-error')) return; const r = A.validate(form, rules); });
    form.addEventListener('change', e => { const input = e.target.closest('[name]'); if (!input) return; const item = input.closest('.form-item'); if (item && item.classList.contains('has-error')) A.validate(form, rules); });
  };
  A.fillForm = (form, values) => { Object.keys(values || {}).forEach(k => { const el = form.elements[k]; if (!el) return; if (el.type === 'checkbox') el.checked = !!values[k]; else if (el.type === 'radio') { const r = form.querySelector(`[name="${k}"][value="${values[k]}"]`); if (r) r.checked = true; } else el.value = values[k] ?? ''; }); };
  A.rulesFrom = fields => { const rules = {}; (fields || []).forEach(f => { const r = []; if (f.required) r.push({ required: true, message: `${f.label}不能为空` }); if (f.pattern) r.push({ pattern: f.pattern, message: f.patternMessage || `${f.label}格式不正确` }); if (f.min !== undefined) r.push({ min: f.min, message: f.minMessage || `${f.label}不能小于 ${f.min}` }); if (f.max !== undefined) r.push({ max: f.max, message: `${f.maxMessage || `${f.label}不能大于 ${f.max}`}` }); if (f.len) r.push({ len: f.len, message: f.lenMessage || `${f.label}长度需为 ${f.len} 位` }); if (f.validator) r.push({ validator: f.validator }); if (r.length) rules[f.name] = r; }); return rules; };
  function fieldHtml(f, v) {
    const id = 'f_' + f.name; const required = f.required ? ' required' : '';
    const control = () => {
      const opts = (f.options || []).map(o => `<option value="${A.esc(o.value)}" ${String(o.value) === String(v ?? '') ? 'selected' : ''}>${A.esc(o.label)}</option>`).join('');
      switch (f.type) {
        case 'select': return `<select class="select" id="${id}" name="${f.name}" ${f.disabled ? 'disabled' : ''}>${f.placeholder !== undefined ? `<option value="">${A.esc(f.placeholder || '请选择')}</option>` : ''}${opts}</select>`;
        case 'textarea': return `<textarea class="textarea" id="${id}" name="${f.name}" rows="${f.rows || 3}" placeholder="${A.esc(f.placeholder || '')}">${A.esc(v ?? '')}</textarea>`;
        case 'switch': return `<label class="switch"><input type="checkbox" id="${id}" name="${f.name}" ${v ? 'checked' : ''}><span class="track"></span></label>${f.hint ? `<span class="text-ter fs-12" style="margin-left:12px">${A.esc(f.hint)}</span>` : ''}`;
        case 'radio': return `<div class="radio-group">${(f.options || []).map(o => `<label><input type="radio" name="${f.name}" value="${A.esc(o.value)}" ${String(o.value) === String(v ?? '') ? 'checked' : ''}> ${A.esc(o.label)}</label>`).join('')}</div>`;
        case 'date': return `<input class="input" type="date" id="${id}" name="${f.name}" value="${A.esc(v ?? '')}" ${required}>`;
        case 'number': return `<input class="input" type="number" id="${id}" name="${f.name}" value="${A.esc(v ?? '')}" placeholder="${A.esc(f.placeholder || '请输入')}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.disabled ? 'disabled' : ''} ${required}>`;
        case 'password': return `<input class="input" type="password" id="${id}" name="${f.name}" value="${A.esc(v ?? '')}" placeholder="${A.esc(f.placeholder || '请输入')}" autocomplete="new-password" ${required}>`;
        default: return `<input class="input" id="${id}" name="${f.name}" value="${A.esc(v ?? '')}" placeholder="${A.esc(f.placeholder || '请输入')}" ${f.disabled ? 'disabled' : ''} ${required}>`;
      }
    };
    return `<div class="form-item"><label class="form-label" for="${id}"><span class="${f.required ? 'required' : ''}">${A.esc(f.label)}</span></label>${control()}${f.tip ? `<div class="form-explain">${A.esc(f.tip)}</div>` : ''}</div>`;
  }
  A.fieldHtml = fieldHtml;
  /* 带校验的表单弹窗：fields 定义见 rulesFrom；grid=true 两列布局（field.full=true 占满整行）；onOk(values, bodyEl) 返回 false 不关闭 */
  A.formModal = ({ title = '', fields = [], values = {}, width = 520, okText = '确定', cancelText = '取消', onOk, grid = false, extraHtml = '', extraFooter = '' }) => {
    const rules = A.rulesFrom(fields);
    const wrap = f => { const html = fieldHtml(f, values[f.name]); return grid ? `<div class="${f.full ? 'form-grid-span' : ''}">${html}</div>` : html; };
    const content = `<form class="form" novalidate>${extraHtml}<div class="${grid ? 'form-grid-2' : ''}">${fields.map(wrap).join('')}</div>${extraFooter}</form>`;
    const m = A.modal({
      title, width, okText, cancelText, content,
      onOk: async body => { const form = $('form', body); const r = A.validate(form, rules); if (!r.valid) { const first = $('.has-error input, .has-error select, .has-error textarea', form); if (first) first.focus(); return false; } const res = onOk ? await onOk(r.values, body) : true; return res === false ? false : true; }
    });
    const form = $('form', m.body);
    form.addEventListener('submit', e => e.preventDefault());
    A.liveValidate(form, rules);
    form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && !e.isComposing) { e.preventDefault(); const ok = $('[data-act="ok"]', m.el); if (ok) ok.click(); } });
    return m;
  };

  /* ---------- 表格 ---------- */
  A.table = function (el, opts) {
    const { columns = [], rows = [], rowKey = 'id', selectable = false, selected = [], emptyText = '暂无数据', emptyIcon = 'inbox', loading = false, sortKey = '', sortDir = '', rowSelectable } = opts;
    const canPick = r => !rowSelectable || rowSelectable(r);
    const pickable = rows.filter(canPick);
    const selSet = new Set(selected);
    const allChecked = pickable.length > 0 && pickable.every(r => selSet.has(r[rowKey]));
    const someChecked = pickable.some(r => selSet.has(r[rowKey]));
    let html = '<div class="table-wrap"><table class="table"><thead><tr>';
    if (selectable) html += `<th class="col-check"><input type="checkbox" data-check-all ${allChecked ? 'checked' : ''} ${someChecked && !allChecked ? 'data-indeterminate="1"' : ''} ${pickable.length ? '' : 'disabled'} aria-label="全选"></th>`;
    columns.forEach(c => {
      const sortable = !!c.sortable; const cls = [sortable ? 'sortable' : '', sortKey === c.key ? sortDir : ''].filter(Boolean).join(' ');
      const style = [c.width ? `width:${c.width}` : '', c.align ? `text-align:${c.align}` : ''].filter(Boolean).join(';');
      html += `<th class="${cls}" ${style ? `style="${style}"` : ''} ${sortable ? `data-sort="${c.key}"` : ''}>${c.title}${sortable ? `<span class="sort">${A.icon('chevron-up', 10, 'up')}${A.icon('chevron-down', 10, 'down')}</span>` : ''}</th>`;
    });
    html += '</tr></thead><tbody>';
    if (loading) html += `<tr><td colspan="${columns.length + (selectable ? 1 : 0)}">${A.skeleton(Math.min(Math.max(rows.length, 2), 5), { widths: [60, 80, 40] })}</td></tr>`;
    else if (!rows.length) html += `<tr><td colspan="${columns.length + (selectable ? 1 : 0)}">${A.empty(emptyText, { small: true, icon: emptyIcon })}</td></tr>`;
    else rows.forEach((r, i) => {
      html += `<tr data-row-key="${A.esc(r[rowKey])}" class="${selSet.has(r[rowKey]) ? 'selected' : ''}">`;
      if (selectable) html += `<td class="col-check"><input type="checkbox" data-check="${A.esc(r[rowKey])}" ${selSet.has(r[rowKey]) ? 'checked' : ''} ${canPick(r) ? '' : 'disabled'}></td>`;
      columns.forEach(c => { html += `<td ${c.align ? `style="text-align:${c.align}"` : ''}>${c.render ? c.render(r, i) : A.esc(r[c.key] == null ? '' : r[c.key])}</td>`; });
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    el.innerHTML = html;
    const all = $('[data-check-all]', el); if (all) all.indeterminate = someChecked && !allChecked;
    if (!el.__bound) {
      el.__bound = true;
      el.addEventListener('change', e => {
        const cb = e.target.closest('input[type="checkbox"]'); if (!cb) return;
        /* 只处理行选择框；表格内的 switch 等其它复选框不参与选择逻辑 */
        if (!cb.hasAttribute('data-check-all') && !cb.hasAttribute('data-check')) return;
        const cur = el.__opts || {}; const set = new Set(cur.selected || []); const keyOf = cur.rowKey || 'id';
        if (cb.hasAttribute('data-check-all')) { (cur.rows || []).filter(r => !cur.rowSelectable || cur.rowSelectable(r)).forEach(r => cb.checked ? set.add(r[keyOf]) : set.delete(r[keyOf])); }
        else { const k = cb.dataset.check; const row = (cur.rows || []).find(r => String(r[keyOf]) === k); const key = row ? row[keyOf] : k; cb.checked ? set.add(key) : set.delete(key); }
        el.__opts && el.__opts.onSelect && el.__opts.onSelect(Array.from(set));
      });
      el.addEventListener('click', e => { const th = e.target.closest('th.sortable'); if (!th || !el.__opts || !el.__opts.onSort) return; const key = th.dataset.sort; const dir = el.__opts.sortKey === key && el.__opts.sortDir === 'asc' ? 'desc' : 'asc'; el.__opts.onSort(key, dir); });
    }
    el.__opts = opts;
    return { update(next) { return A.table(el, Object.assign({}, opts, next)); } };
  };

  /* ---------- 分页 ---------- */
  A.pagination = function (el, { total = 0, page = 1, pageSize = 10, onChange, showTotal = true, sizeChanger = true, sizes = [10, 20, 50] } = {}) {
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const items = [];
    if (pages <= 7) { for (let i = 1; i <= pages; i++) items.push(i); }
    else { items.push(1); if (page > 4) items.push('...'); const s = Math.max(2, page - 2), e = Math.min(pages - 1, page + 2); for (let i = s; i <= e; i++) items.push(i); if (page < pages - 3) items.push('...'); items.push(pages); }
    let html = `<div class="pagination">${showTotal ? `<span class="page-total">共 ${A.fmt.num(total)} 条</span>` : ''}<span class="page-item ${page <= 1 ? 'disabled' : ''}" data-page="${page - 1}" aria-label="上一页">${A.icon('chevron-left', 12)}</span>`;
    items.forEach(p => { html += p === '...' ? '<span class="page-item jump">…</span>' : `<span class="page-item ${p === page ? 'active' : ''}" data-page="${p}">${p}</span>`; });
    html += `<span class="page-item ${page >= pages ? 'disabled' : ''}" data-page="${page + 1}" aria-label="下一页">${A.icon('chevron-right', 12)}</span>`;
    if (sizeChanger) html += `<select class="select page-sizer" data-size aria-label="每页条数">${sizes.map(s => `<option value="${s}" ${s === pageSize ? 'selected' : ''}>${s} 条/页</option>`).join('')}</select>`;
    html += '</div>';
    el.innerHTML = html;
    el.onclick = e => { const it = e.target.closest('.page-item[data-page]'); if (!it || it.classList.contains('disabled')) return; const p = Number(it.dataset.page); if (p >= 1 && p <= pages && p !== page && onChange) onChange(p, pageSize); };
    const sel = $('[data-size]', el); if (sel) sel.onchange = () => onChange && onChange(1, Number(sel.value));
  };

  /* ---------- CSV 导出 ---------- */
  A.downloadCSV = (filename, headers, rows) => {
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  };

  /* ---------- SVG 图表 ---------- */
  let uid = 0;
  const NS = 'http://www.w3.org/2000/svg';
  function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10; return m * p; }
  function smoothPath(pts) { if (pts.length < 2) return ''; let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1]; const dx = (p1[0] - p0[0]) / 3; d += ` C${p0[0] + dx},${p0[1]} ${p1[0] - dx},${p1[1]} ${p1[0]},${p1[1]}`; } return d; }
  const chart = A.chart = {};
  chart.line = function (el, { labels = [], series = [], height = 260, area = true, yFmt = v => A.fmt.compact(v), showLegend = true, xMax = 8 } = {}) {
    const gid = 'lg' + (++uid);
    const W = Math.max(el.clientWidth || 600, 320), H = height;
    const right = series.some(s => s.axis === 'right');
    const pad = { t: 16, r: right ? 56 : 16, b: 32, l: 52 };
    const leftSeries = series.filter(s => s.axis !== 'right'); const rightSeries = series.filter(s => s.axis === 'right');
    const max = niceMax(Math.max(1, ...leftSeries.flatMap(s => s.data)));
    const max2 = right ? niceMax(Math.max(1, ...rightSeries.flatMap(s => s.data))) : 1;
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b; const n = labels.length;
    const x = i => pad.l + (n <= 1 ? iw / 2 : i * iw / (n - 1)); const y = (v, m) => pad.t + ih - v / m * ih;
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
    let defs = '';
    for (let g = 0; g <= 4; g++) { const yy = pad.t + ih - ih * g / 4; svg += `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/><text x="${pad.l - 8}" y="${yy + 4}" text-anchor="end">${yFmt(max * g / 4)}</text>`; if (right) svg += `<text x="${W - pad.r + 8}" y="${yy + 4}" text-anchor="start">${yFmt(max2 * g / 4)}</text>`; }
    const step = Math.max(1, Math.ceil(n / xMax));
    labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) svg += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${A.esc(l)}</text>`; });
    series.forEach((s, si) => {
      const color = s.color || `var(--chart-${si + 1})`; const m = s.axis === 'right' ? max2 : max; const pts = s.data.map((v, i) => [x(i), y(v, m)]);
      if (area && si === 0) { defs += `<linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".25"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient>`; svg += `<path d="${smoothPath(pts)} L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z" fill="url(#${gid})" stroke="none"/>`; }
      svg += `<path d="${smoothPath(pts)}" fill="none" stroke="${color}" stroke-width="${s.axis === 'right' ? 1.5 : 2}" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="4 4"' : ''}/>`;
      pts.forEach((p, i) => { svg += `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}" stroke="var(--surface)" stroke-width="1.5"><title>${A.esc(labels[i])} · ${A.esc(s.name || '')}：${yFmt(s.data[i])}</title></circle>`; });
    });
    svg = `<defs>${defs}</defs>` + svg + '</svg>';
    el.innerHTML = svg + (showLegend && series.length > 1 ? `<div class="chart-legend">${series.map((s, i) => `<span><i style="background:${s.color || `var(--chart-${i + 1})`}"></i>${A.esc(s.name || '')}</span>`).join('')}</div>` : '');
    el.classList.add('chart');
  };
  chart.bar = function (el, { labels = [], series = [], height = 260, horizontal = false, yFmt = v => A.fmt.compact(v), showLegend = true, color, xMax = 10 } = {}) {
    const W = Math.max(el.clientWidth || 600, 320), H = height; const pad = horizontal ? { t: 8, r: 56, b: 8, l: 72 } : { t: 16, r: 16, b: 32, l: 52 };
    const all = series.flatMap(s => s.data); const max = niceMax(Math.max(1, ...all));
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`;
    if (horizontal) {
      const ih = H - pad.t - pad.b; const rh = ih / labels.length; const iw = W - pad.l - pad.r;
      labels.forEach((l, i) => { const s = series[0]; const v = s.data[i]; const w = v / max * iw; const yy = pad.t + rh * i + rh * .2; svg += `<text x="${pad.l - 8}" y="${yy + rh * .3 + 4}" text-anchor="end">${A.esc(l)}</text><rect x="${pad.l}" y="${yy}" width="${Math.max(w, 1)}" height="${rh * .6}" rx="2" fill="${s.color || color || 'var(--chart-1)'}"><title>${A.esc(l)}：${yFmt(v)}</title></rect><text x="${pad.l + Math.max(w, 1) + 6}" y="${yy + rh * .3 + 4}">${yFmt(v)}</text>`; });
    } else {
      const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b; const n = labels.length; const gw = iw / Math.max(n, 1); const bw = Math.min(gw * .55, 36); const sw = bw / series.length;
      for (let g = 0; g <= 4; g++) { const yy = pad.t + ih - ih * g / 4; svg += `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/><text x="${pad.l - 8}" y="${yy + 4}" text-anchor="end">${yFmt(max * g / 4)}</text>`; }
      const step = Math.max(1, Math.ceil(n / xMax));
      labels.forEach((l, i) => { if (!l) return; if (i % step !== 0 && i !== n - 1) return; const cx = pad.l + gw * i + gw / 2; series.forEach((s, si) => { const v = s.data[i]; const h = v / max * ih; svg += `<rect x="${cx - bw / 2 + sw * si}" y="${pad.t + ih - h}" width="${Math.max(sw - 2, 2)}" height="${Math.max(h, 0)}" rx="2" fill="${s.color || `var(--chart-${si + 1})`}"><title>${A.esc(l)} · ${A.esc(s.name || '')}：${yFmt(v)}</title></rect>`; }); svg += `<text x="${cx}" y="${H - 8}" text-anchor="middle">${A.esc(l)}</text>`; });
    }
    svg += '</svg>';
    el.innerHTML = svg + (showLegend && series.length > 1 ? `<div class="chart-legend">${series.map((s, i) => `<span><i style="background:${s.color || `var(--chart-${i + 1})`}"></i>${A.esc(s.name || '')}</span>`).join('')}</div>` : '');
    el.classList.add('chart');
  };
  chart.donut = function (el, { data = [], size = 180, thickness = 18, centerLabel = '', centerValue = '', showLegend = true, colors } = {}) {
    const total = data.reduce((s, d) => s + d.value, 0) || 1; const r = (size - thickness) / 2; const c = 2 * Math.PI * r; const palette = colors || ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-6)', 'var(--chart-5)', '#13c2c2', '#eb2f96'];
    let offset = 0; let circles = '';
    data.forEach((d, i) => { const len = d.value / total * c; const col = d.color || palette[i % palette.length]; circles += `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${thickness}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})"><title>${A.esc(d.name)}：${A.fmt.compact(d.value)}（${(d.value / total * 100).toFixed(1)}%）</title></circle>`; offset += len; });
    const svg = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="margin:0 auto">${circles}<text x="${size / 2}" y="${size / 2 - 4}" text-anchor="middle" style="fill:var(--text-ter);font-size:12px">${A.esc(centerLabel)}</text><text x="${size / 2}" y="${size / 2 + 16}" text-anchor="middle" style="fill:var(--text);font-size:20px;font-weight:600">${A.esc(centerValue)}</text></svg>`;
    el.classList.add('chart');
    el.innerHTML = `<div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap">${svg}${showLegend ? `<div class="flex-1" style="min-width:180px">${data.map((d, i) => `<div class="list-row" style="padding:8px 0"><span style="width:10px;height:10px;border-radius:2px;background:${d.color || palette[i % palette.length]};flex:none"></span><span class="flex-1">${A.esc(d.name)}</span><span class="text-ter fs-12 num" style="margin:0 12px">${(d.value / total * 100).toFixed(1)}%</span><span class="num strong">${A.fmt.compact(d.value)}</span></div>`).join('')}</div>` : ''}</div>`;
  };
  chart.spark = function (el, data, color = 'var(--primary)', height = 40) {
    const W = Math.max(el.clientWidth || 120, 40); const max = Math.max(1, ...data); const min = Math.min(...data); const pts = data.map((v, i) => [i * W / Math.max(data.length - 1, 1), 4 + (1 - (v - min) / Math.max(max - min, 1)) * (height - 8)]);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${height}" width="${W}" height="${height}"><path d="${smoothPath(pts)}" fill="none" stroke="${color}" stroke-width="1.5"/></svg>`; el.classList.add('chart');
  };
  chart.funnel = function (el, steps, color = 'var(--primary)') {
    const max = Math.max(...steps.map(s => s.value));
    el.classList.add('funnel');
    el.innerHTML = steps.map((s, i) => { const pct = i === 0 ? 100 : s.value / steps[i - 1].value * 100; const w = s.value / max * 100; return `<div class="funnel-row"><span class="funnel-label">${A.esc(s.name)}</span><div class="funnel-bar" style="width:${Math.max(w, 12)}%;opacity:${1 - i * .08};background:${color}"><span class="num">${A.fmt.compact(s.value)}</span></div><span class="funnel-rate">${i === 0 ? '100%' : pct.toFixed(1) + '%'}</span></div>`; }).join('');
  };

  /* ---------- App Shell ---------- */
  const NAV = [
    { key: 'dashboard', label: '运营总览', href: 'index.html', icon: 'layout-dashboard' },
    { group: '商品中心', items: [{ key: 'products', label: '商品管理', href: 'products.html', icon: 'package' }, { key: 'categories', label: '分类管理', href: 'categories.html', icon: 'tag' }] },
    { group: '订单交易', items: [{ key: 'orders', label: '订单管理', href: 'orders.html', icon: 'shopping-cart' }, { key: 'after-sales', label: '售后管理', href: 'after-sales.html', icon: 'rotate-ccw' }] },
    { group: '供应链', items: [{ key: 'inventory', label: '库存管理', href: 'inventory.html', icon: 'archive' }, { key: 'logistics', label: '物流管理', href: 'logistics.html', icon: 'truck' }] },
    { group: '客户运营', items: [{ key: 'members', label: '会员管理', href: 'members.html', icon: 'users' }, { key: 'marketing', label: '营销活动', href: 'marketing.html', icon: 'megaphone' }] },
    { group: '数据与财务', items: [{ key: 'analytics', label: '数据分析', href: 'analytics.html', icon: 'bar-chart-3' }, { key: 'finance', label: '财务对账', href: 'finance.html', icon: 'wallet' }] },
    { key: 'settings', label: '系统设置', href: 'settings.html', icon: 'settings' }
  ];
  const PAGE_TITLES = { dashboard: '运营总览', products: '商品管理', 'product-detail': '商品详情', categories: '分类管理', orders: '订单管理', 'order-detail': '订单详情', 'after-sales': '售后管理', inventory: '库存管理', logistics: '物流管理', members: '会员管理', marketing: '营销活动', analytics: '数据分析', finance: '财务对账', settings: '系统设置', profile: '个人中心' };
  A.NAV = NAV; A.PAGE_TITLES = PAGE_TITLES;
  const activeKey = () => document.body.dataset.nav || document.body.dataset.page;
  const groupOf = key => { for (const n of NAV) if (n.items && n.items.some(i => i.key === key)) return n.group; return ''; };
  const badgeFor = key => { const d = A.db.dashboard; if (key === 'after-sales') return d.pendingAfterSale; if (key === 'orders') return d.pendingShip; return 0; };

  function renderSidebar() {
    const el = $('#app-sidebar'); if (!el) return;
    const key = activeKey(); const collapsedGroups = store.get('navCollapsed', []);
    document.body.classList.toggle('app-collapsed', !!store.get('collapsed', false));
    const navItem = i => { const b = badgeFor(i.key); return `<a class="nav-item ${i.key === key ? 'active' : ''}" href="${i.href}" data-nav-key="${i.key}">${A.icon(i.icon, 16)}<span>${i.label}</span>${b ? `<span class="nav-badge">${b}</span>` : ''}</a>`; };
    el.innerHTML = `<a class="app-logo" href="index.html"><span class="app-logo-mark">${A.icon('store', 18)}</span><span class="app-logo-text">云商运营台<small>YUNSHANG OPS</small></span></a>
      <nav class="app-nav" aria-label="主导航">${NAV.map(n => {
        if (!n.items) return navItem(n);
        const isActive = n.items.some(i => i.key === key); const isCollapsed = !isActive && collapsedGroups.includes(n.group);
        return `<div class="nav-group ${isCollapsed ? 'collapsed' : ''}" data-group="${n.group}"><div class="nav-group-title" role="button"><span>${n.group}</span>${A.icon('chevron-down', 12)}</div><div class="nav-group-items">${n.items.map(navItem).join('')}</div></div>`;
      }).join('')}</nav>`;
    el.querySelector('.app-nav').addEventListener('click', e => { const t = e.target.closest('.nav-group-title'); if (!t) return; const g = t.parentElement; const name = g.dataset.group; const list = store.get('navCollapsed', []); const idx = list.indexOf(name); if (g.classList.contains('collapsed')) { g.classList.remove('collapsed'); if (idx >= 0) list.splice(idx, 1); } else { g.classList.add('collapsed'); if (idx < 0) list.push(name); } store.set('navCollapsed', list); });
  }

  function renderHeader() {
    const el = $('#app-header'); if (!el) return;
    const key = activeKey(); const group = groupOf(key); const title = PAGE_TITLES[key] || ''; const user = A.db.user;
    const unread = (A.db.notices || []).filter(n => !n.read).length;
    el.innerHTML = `<div class="app-header-left"><span class="header-trigger" data-act="toggle" title="收起/展开侧栏">${A.icon('panel-left', 18)}</span><nav class="breadcrumb" aria-label="面包屑"><span>${group || '首页'}</span>${group ? A.icon('chevron-right', 12) : ''}<span class="current">${title}</span></nav></div>
      <div class="app-header-right">
        <label class="header-search">${A.icon('search', 14)}<input id="header-search" placeholder="搜索商品、订单、会员…" aria-label="全局搜索"></label>
        <span class="header-trigger" data-act="theme" title="切换明暗主题">${A.icon(store.get('theme') === 'dark' ? 'sun' : 'moon', 18)}</span>
        <span class="header-trigger" data-act="help" title="帮助">${A.icon('help-circle', 18)}</span>
        <div class="dropdown" id="dd-notice"><span class="header-icon" data-toggle="dropdown" title="通知">${A.icon('bell', 18)}${unread ? '<span class="dot"></span>' : ''}</span>
          <div class="dropdown-menu dropdown-notice"><div class="dropdown-header" style="display:flex;justify-content:space-between;align-items:center"><span>通知</span><a href="#" id="notice-read-all" class="fs-12">全部已读</a></div>
            ${(A.db.notices || []).map(n => `<div class="notice-item ${n.read ? '' : 'unread'}" data-link="${n.link || '#'}" data-id="${n.id}"><span class="notice-icon" style="background:var(--surface-3);color:var(--primary)">${A.icon(n.type === 'order' ? 'shopping-cart' : n.type === 'after-sale' ? 'rotate-ccw' : n.type === 'stock' ? 'archive' : n.type === 'report' ? 'bar-chart-3' : 'info', 16)}</span><div class="flex-1"><div class="notice-title">${A.esc(n.title)}</div><div class="notice-time">${A.esc(n.time)}</div></div></div>`).join('')}
            <div class="dropdown-divider"></div><div style="padding:8px 12px;text-align:center"><a href="analytics.html" class="fs-12">查看全部</a></div></div></div>
        <div class="dropdown" id="dd-user"><span class="header-avatar" data-toggle="dropdown">${A.avatar(user.name, 'avatar-sm')}<span class="name">${A.esc(user.name)}</span>${A.icon('chevron-down', 12)}</span>
          <div class="dropdown-menu"><div class="dropdown-header">${A.esc(user.name)} · ${A.esc(user.role)}</div><div class="dropdown-divider"></div>
            <a class="dropdown-item" href="profile.html">${A.icon('user', 14)}个人中心</a><a class="dropdown-item" href="settings.html">${A.icon('settings', 14)}账号设置</a><div class="dropdown-item" data-act="reset">${A.icon('refresh-cw', 14)}重置演示数据</div><div class="dropdown-divider"></div><div class="dropdown-item danger" data-act="logout">${A.icon('log-out', 14)}退出登录</div></div></div>
      </div>`;
    const search = $('#header-search', el);
    search.addEventListener('keydown', e => { if (e.key === 'Enter' && search.value.trim()) { location.href = 'products.html?keyword=' + encodeURIComponent(search.value.trim()); } });
    if (el.__bound) return; /* 顶栏事件委托只绑定一次；重复渲染 innerHTML 不会重复触发 */
    el.__bound = true;
    el.addEventListener('click', async e => {
      const t = e.target.closest('[data-act]'); if (t) {
        const act = t.dataset.act;
        if (act === 'toggle') { if (window.innerWidth <= 768) { document.body.classList.toggle('app-mobile-open'); } else { const c = !store.get('collapsed', false); store.set('collapsed', c); document.body.classList.toggle('app-collapsed', c); window.dispatchEvent(new Event('resize')); } return; }
        if (act === 'theme') { const dark = store.get('theme') !== 'dark'; store.set('theme', dark ? 'dark' : 'light'); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; t.innerHTML = A.icon(dark ? 'sun' : 'moon', 18); window.dispatchEvent(new Event('themechange')); return; }
        if (act === 'help') { A.toast.info('演示原型：所有数据均为模拟数据，可随意操作'); return; }
        if (act === 'reset') { const yes = await A.confirm({ title: '重置演示数据？', content: '将清除本地修改并恢复初始演示数据，页面会自动刷新。', okType: 'primary' }); if (yes) { A.resetDB(); location.reload(); } return; }
        if (act === 'logout') { const yes = await A.confirm({ title: '确认退出登录？', content: '', okText: '退出', okType: 'danger' }); if (yes) { A.api.logout().then(() => { A.session.clear(); location.href = 'login.html'; }); } return; }
      }
      if (e.target.closest('#notice-read-all')) { e.preventDefault(); await A.api.markNoticesRead(); renderHeader(); A.toast.success('已全部标为已读'); return; }
      const n = e.target.closest('.notice-item'); if (n && n.dataset.link) { location.href = n.dataset.link; }
    });
  }

  /* 下拉开关（全局委托）：点击触发器切换；点击其它位置关闭 */
  document.addEventListener('click', e => {
    const toggle = e.target.closest('[data-toggle="dropdown"]');
    const inside = e.target.closest('.dropdown');
    $$('.dropdown.open').forEach(d => { if (!inside || d !== inside) d.classList.remove('open'); });
    if (toggle) { toggle.closest('.dropdown').classList.toggle('open'); e.preventDefault(); }
  });

  /* ---------- 启动：主题 / 登录守卫 / Shell 挂载 ---------- */
  document.documentElement.dataset.theme = store.get('theme') === 'dark' ? 'dark' : 'light';
  const page = document.body.dataset.page;
  if (page !== 'login' && A.storageOK && !A.session.get()) { location.replace('login.html'); return; }
  A.mountShell = function () { renderSidebar(); renderHeader(); A.renderIcons(document.body); };
  A.mountShell();
  /* 数据写入后自动刷新侧栏角标与顶栏未读红点（A.saveDB 由 api.js 定义，此处仅做包装） */
  const _saveDB = A.saveDB;
  A.saveDB = function () { const r = _saveDB.apply(this, arguments); if ($('#app-sidebar')) { renderSidebar(); renderHeader(); } return r; };
  window.addEventListener('themechange', () => window.dispatchEvent(new Event('resize')));
})();
