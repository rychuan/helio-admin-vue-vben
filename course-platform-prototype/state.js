/* 知跃课堂 · 状态管理 + 通用 UI 工具
   加载顺序：icons.js → mock.js → state.js → api.js → shell.js
   全局：state（登录用户 / 收藏 / 学习进度 / 笔记 / 数据补丁，localStorage 持久化）
        ui（toast / modal / drawer / confirm / 分页 / 封面 / 头像 / 标签 …）
        fmt（金额 / 数字 / 时长格式化） */
(function () {
  const PREFIX = 'zy_';
  const store = {
    read(key, fallback) {
      try { const raw = localStorage.getItem(PREFIX + key); return raw === null ? fallback : JSON.parse(raw); }
      catch (e) { return fallback; }
    },
    write(key, val) { try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { /* 隐私模式等场景忽略 */ } },
    remove(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ } },
  };

  // 首次打开：以演示账号「林小满」自动登录，并预置学习进度（之后刷新不再重置）
  function seed() {
    if (store.read('seeded', false)) return;
    const me = DB.students.find(s => s.id === 1);
    store.write('user', { ...me });
    const mk = (courseId, percent) => {
      const all = (DB.courseChapters[courseId] || []).flatMap(ch => ch.lessons);
      const n = Math.min(all.length, Math.round(all.length * percent / 100));
      return { lessonId: all[Math.min(n, all.length - 1)]?.id || null, seconds: 0, completed: all.slice(0, n).map(l => l.id), percent };
    };
    store.write('progress', { 1: mk(1, 35), 7: mk(7, 100), 5: mk(5, 12) });
    store.write('enrolled', [1, 7, 5]);
    store.write('seeded', true);
  }
  seed();

  const emptyProgress = () => ({ lessonId: null, seconds: 0, completed: [], percent: 0 });

  const state = {
    store,
    page: document.body.dataset.page || '',

    // ---- 登录用户 ----
    get user() { return store.read('user', null); },
    get userId() { return (this.user || {}).id || 0; },
    login(u) { store.write('user', u); },
    logout() { store.remove('user'); },

    // ---- 收藏 ----
    get wishList() { return store.read('wish', []); },
    isWished(id) { return this.wishList.includes(Number(id)); },
    toggleWish(id) {
      const list = this.wishList; const i = list.indexOf(Number(id));
      if (i >= 0) list.splice(i, 1); else list.push(Number(id));
      store.write('wish', list);
      return i < 0; // true = 已加入收藏
    },

    // ---- 已购课程 ----
    get enrolled() { return store.read('enrolled', []); },
    enroll(courseId) {
      const e = this.enrolled;
      if (!e.includes(Number(courseId))) { e.push(Number(courseId)); store.write('enrolled', e); }
    },

    // ---- 学习进度 { [courseId]: { lessonId, seconds, completed: [], percent } } ----
    get progress() { return store.read('progress', {}); },
    getProgress(courseId) { return this.progress[courseId] || emptyProgress(); },
    savePosition(courseId, lessonId, seconds) {
      const p = this.progress;
      const cur = p[courseId] || emptyProgress();
      p[courseId] = { ...cur, lessonId, seconds };
      store.write('progress', p);
    },
    /** 标记某节课完成，并按章节总量重算百分比；返回新百分比 */
    markComplete(courseId, lessonId) {
      const p = this.progress;
      const cur = p[courseId] || emptyProgress();
      if (!cur.completed.includes(lessonId)) cur.completed.push(lessonId);
      const total = (DB.courseChapters[courseId] || []).flatMap(ch => ch.lessons).length || 1;
      cur.percent = Math.round(cur.completed.length / total * 100);
      p[courseId] = cur;
      store.write('progress', p);
      return cur.percent;
    },

    // ---- 笔记 { "courseId:lessonId": "text" } ----
    getNote(courseId, lessonId) { return (store.read('notes', {}))[`${courseId}:${lessonId}`] || ''; },
    setNote(courseId, lessonId, text) {
      const n = store.read('notes', {}); n[`${courseId}:${lessonId}`] = text; store.write('notes', n);
    },

    // ---- 管理端增删改补丁（刷新后保持）----
    get patches() {
      const p = store.read('patches', null) || { course: {}, order: {}, student: {}, removed: { course: [] }, added: [], addedOrders: [] };
      if (Array.isArray(p.removed)) p.removed = { course: p.removed }; // 兼容旧结构
      return p;
    },
    patch(coll, id, data) {
      const p = this.patches;
      p[coll][id] = { ...(p[coll][id] || {}), ...data };
      store.write('patches', p);
    },
    addCourse(item) { const p = this.patches; p.added.unshift(item); store.write('patches', p); },
    removeCourse(id) {
      const p = this.patches;
      const removed = p.removed.course = p.removed.course || [];
      if (!removed.includes(Number(id))) removed.push(Number(id));   // 删除记录按集合隔离，避免误伤其它集合的同 id 数据
      p.added = p.added.filter(c => c.id !== Number(id));
      store.write('patches', p);
    },
    addOrder(order) { const p = this.patches; p.addedOrders.unshift(order); store.write('patches', p); },
    /** 清空所有本地数据，恢复初始演示状态 */
    reset() {
      Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
      location.reload();
    },
  };

  // ---------- 格式化 ----------
  const fmt = {
    money(n) {
      const num = Number(n) || 0;
      return '¥' + num.toLocaleString('zh-CN', { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 });
    },
    num(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n); },
    date(s, withTime = false) { if (!s) return '-'; return withTime ? s : String(s).slice(0, 10); },
    duration(sec) {
      sec = Math.max(0, Math.floor(sec || 0));
      const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
      const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
      return h ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
    },
    percent(n) { return `${(Math.round((Number(n) || 0) * 10) / 10)}%`; },
    delta(n) { return `${n > 0 ? '+' : ''}${n}%`; },
    idMask(phone) { return phone || '-'; },
  };

  // ---------- UI 工具 ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function layer(kind, { title = '', body = '', footer = '', size = '', width } = {}) {
    const backdrop = document.createElement('div');
    backdrop.className = kind === 'drawer' ? 'drawer-backdrop' : 'modal-backdrop';
    const head = `<header class="${kind}__header"><h3>${title}</h3><button class="icon-btn" data-close aria-label="关闭">${icon('x', 20)}</button></header>`;
    const foot = footer ? `<footer class="${kind}__footer">${footer}</footer>` : '';
    if (kind === 'drawer') {
      backdrop.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" style="${width ? `--drawer-w:${width}px` : ''}">${head}<div class="drawer__body">${body}</div>${foot}</aside>`;
    } else {
      backdrop.innerHTML = `<div class="modal ${size ? 'modal--' + size : ''}" role="dialog" aria-modal="true">${head}<div class="modal__body">${body}</div>${foot}</div>`;
    }
    document.body.appendChild(backdrop);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => backdrop.classList.add('show'));
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      backdrop.classList.remove('show');
      setTimeout(() => { backdrop.remove(); if (!document.querySelector('.modal-backdrop, .drawer-backdrop')) document.body.classList.remove('no-scroll'); }, 220);
      backdrop.dispatchEvent(new CustomEvent('layer:close'));
    };
    backdrop.addEventListener('click', e => { if (e.target === backdrop || e.target.closest('[data-close]')) close(); });
    return { el: backdrop, close, q: sel => backdrop.querySelector(sel), qa: sel => Array.from(backdrop.querySelectorAll(sel)) };
  }

  const ui = {
    // ---- Toast ----
    toast(message, type = 'success', duration = 2600) {
      let wrap = document.querySelector('.toast-wrap');
      if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
      const el = document.createElement('div');
      el.className = `toast toast--${type}`;
      const ico = { success: 'check-circle', error: 'alert-circle', info: 'help-circle' }[type] || 'help-circle';
      el.innerHTML = `${icon(ico, 20)}<span>${esc(message)}</span>`;
      wrap.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 260); }, duration);
    },

    // ---- 弹层 ----
    modal(opts) { return layer('modal', opts); },
    drawer(opts) { return layer('drawer', opts); },
    confirm({ title = '确认操作', message = '', confirmText = '确认', cancelText = '取消', danger = false } = {}) {
      return new Promise(resolve => {
        const m = layer('modal', {
          title, size: 'sm',
          body: `<p class="confirm-message">${message}</p>`,
          footer: `<button class="btn btn-ghost" data-close>${cancelText}</button><button class="btn ${danger ? 'btn-danger-solid' : 'btn-primary'}" data-confirm>${confirmText}</button>`,
        });
        m.el.addEventListener('layer:close', () => resolve(false));
        m.q('[data-confirm]').addEventListener('click', () => { resolve(true); m.close(); });
      });
    },

    // ---- 分页 ----
    pagination(container, { total = 0, page = 1, pageSize = 10, onChange = () => {} } = {}) {
      if (!container) return;
      const pages = Math.max(1, Math.ceil(total / pageSize));
      if (total <= pageSize) { container.innerHTML = `<span class="muted">共 ${total} 条记录</span>`; return; }
      const nums = [];
      for (let i = 1; i <= pages; i++) {
        if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
        else if (nums[nums.length - 1] !== '…') nums.push('…');
      }
      container.innerHTML = `<span class="muted">共 ${total} 条 · 第 ${page} / ${pages} 页</span><div class="pagination__pages">
        <button class="page-btn" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="上一页">${icon('chevron-left', 16)}</button>
        ${nums.map(n => n === '…' ? '<span class="page-ellipsis">…</span>' : `<button class="page-btn ${n === page ? 'active' : ''}" data-p="${n}">${n}</button>`).join('')}
        <button class="page-btn" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="下一页">${icon('chevron-right', 16)}</button></div>`;
      container.querySelectorAll('.page-btn[data-p]').forEach(b => b.addEventListener('click', () => {
        const p = Number(b.dataset.p);
        if (p >= 1 && p <= pages && p !== page) onChange(p);
      }));
    },

    // ---- 头像 / 封面 / 价格 / 评分 ----
    avatar(name = '知', size = 36) {
      const palette = ['#FF5A36', '#0F8B8D', '#F5A623', '#3E4C5A', '#E8472A', '#17A0A2'];
      const s = String(name);
      let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
      return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;background:${palette[h % palette.length]}">${esc(s.slice(-2))}</span>`;
    },
    cover(c, { size = 'md', sticker = true } = {}) {
      const discount = c.originalPrice ? c.price / c.originalPrice : 1;
      const label = !sticker || size === 'sm' ? '' : c.bestseller ? '<span class="sticker sticker--amber">爆款</span>' : discount <= 0.6 ? '<span class="sticker sticker--coral">限时特价</span>' : '';
      const icoSize = size === 'sm' ? 24 : size === 'lg' ? 96 : 48;
      return `<div class="cover cover--${c.cover || 'coral'} ${size !== 'md' ? 'cover--' + size : ''}">${label}<span class="cover__icon">${icon(c.icon || 'book-open', icoSize)}</span></div>`;
    },
    price(c, { size = 'md' } = {}) {
      return `<span class="price ${size !== 'md' ? 'price--' + size : ''}"><b>${fmt.money(c.price)}</b>${c.originalPrice && c.originalPrice > c.price ? `<s>${fmt.money(c.originalPrice)}</s>` : ''}</span>`;
    },
    renderStars(rating = 5, size = 16, withNum = true) {
      const full = Math.round(Number(rating) || 0);
      let s = '<span class="stars">';
      for (let i = 1; i <= 5; i++) s += icon('star', size, i <= full ? 'fill' : '');
      return s + (withNum ? `<span class="num">${Number(rating).toFixed(1)}</span>` : '') + '</span>';
    },

    // ---- 标签 ----
    statusTag(status) {
      const map = { paid: ['已支付', 'green'], pending: ['待支付', 'amber'], refunded: ['已退款', 'gray'] };
      const [label, color] = map[status] || ['未知', 'gray'];
      return `<span class="tag tag--${color}">${label}</span>`;
    },
    levelTag(level) {
      const map = { '入门': 'green', '进阶': 'blue', '高级': 'coral' };
      return `<span class="tag tag--${map[level] || 'gray'}">${level}</span>`;
    },
    studentLevelTag(level) {
      const map = { 'VIP': 'amber', '会员': 'teal', '普通': 'gray' };
      return `<span class="tag tag--${map[level] || 'gray'}">${level === 'VIP' ? icon('crown', 12) : ''}${level}</span>`;
    },
    publishTag(published) { return published ? '<span class="tag tag--green">已上架</span>' : '<span class="tag tag--gray">已下架</span>'; },
    deltaTag(delta) {
      const up = Number(delta) >= 0;
      return `<span class="stat-card__delta ${up ? 'delta-up' : 'delta-down'}">${icon(up ? 'trending-up' : 'trending-down', 14)} ${fmt.delta(delta)}<span class="delta-label"> 较昨日</span></span>`;
    },

    // ---- 空态 / 骨架 ----
    emptyState({ icon: name = 'inbox', title = '暂无数据', text = '', action = '' } = {}) {
      return `<div class="empty"><span class="empty__icon">${icon(name, 32)}</span><h3>${title}</h3>${text ? `<p>${text}</p>` : ''}${action}</div>`;
    },
    skeletonCards(n = 4) {
      return Array.from({ length: n }, () => `<div class="card skeleton-card"><div class="skeleton skeleton-cover"></div><div class="skeleton skeleton-line w60"></div><div class="skeleton skeleton-line w40"></div></div>`).join('');
    },
    skeletonRows(n = 5, cols = 4) {
      return `<div class="skeleton-table">${Array.from({ length: n }, () => `<div class="skeleton-row">${Array.from({ length: cols }, (_, i) => `<div class="skeleton skeleton-line w${i === 0 ? 60 : 40}"></div>`).join('')}</div>`).join('')}</div>`;
    },

    debounce(fn, ms = 250) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; },
    qs: (sel, root = document) => root.querySelector(sel),
    qsa: (sel, root = document) => Array.from(root.querySelectorAll(sel)),
  };

  // Esc 关闭最上层弹层
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const layers = document.querySelectorAll('.modal-backdrop.show, .drawer-backdrop.show');
    const last = layers[layers.length - 1];
    if (last) last.querySelector('[data-close]')?.click();
  });

  window.state = state;
  window.ui = ui;
  window.fmt = fmt;
  window.esc = esc;
})();
