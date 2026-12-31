/* marketing.js —— 营销活动：优惠券（新建/编辑/启停/删除）、满减活动（启停）、轮播图（新建/编辑/排序/启停） */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const TYPE_COLOR = { full: 'blue', discount: 'orange', random: 'purple' };
  const POSITION = { home: '首页', category: '分类页' };
  const CAMPAIGN_STATUS = { ongoing: ['green', '进行中'], upcoming: ['blue', '未开始'], ended: ['gray', '已结束'] };
  const state = { tab: 'coupon', coupons: null, campaigns: null, banners: null };
  const painted = {};
  const rv = (n, key) => painted[key] ? '' : `reveal d${n}`;
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const isInt = v => Number.isInteger(Number(v)) || '必须为整数';
  const typeOptions = () => Object.keys(dict.couponType).map(k => ({ value: k, label: dict.couponType[k] }));
  const discountText = c => c.type === 'full' ? `减 ${A.fmt.money(c.value)}` : c.type === 'discount' ? `${c.value} 折` : `随机减 最高 ${A.fmt.money(c.value)}`;
  const randomColor = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');

  /* ---------- 外壳与页签 ---------- */
  function renderShell() {
    page.innerHTML = `
      ${A.pageHeader('营销活动', '优惠券、满减活动与首页轮播位管理', '')}
      <div id="mk-tabs" class="reveal d1"></div>
      <div id="panel-coupon">${panelSkeleton('grid-3', 3, 120)}</div>
      <div id="panel-campaign">${panelSkeleton('grid-2', 4, 220)}</div>
      <div id="panel-banner"><div class="card"><div class="card-body">${A.skeleton(5)}</div></div></div>`;
    renderTabs(); showPanels();
    bind();
  }
  function panelSkeleton(cls, n, h) { return `<div class="${cls}">${`<div class="skeleton-line skeleton-card" style="height:${h}px"></div>`.repeat(n)}</div>`; }
  function renderTabs() {
    A.tabs(A.$('#mk-tabs'), [{ key: 'coupon', label: '优惠券' }, { key: 'campaign', label: '满减活动' }, { key: 'banner', label: '轮播图' }], state.tab, k => { state.tab = k; renderTabs(); showPanels(); });
  }
  function showPanels() { ['coupon', 'campaign', 'banner'].forEach(k => { A.$('#panel-' + k).style.display = k === state.tab ? '' : 'none'; }); }

  /* ---------- 优惠券 ---------- */
  async function loadCoupons() {
    A.$('#panel-coupon').innerHTML = panelSkeleton('grid-3', 3, 120) + `<div class="card mt-16"><div class="card-body">${A.skeleton(5)}</div></div>`;
    const r = await A.api.fetchCoupons();
    if (r.code !== 0) { A.toast.error(r.message || '优惠券加载失败'); return; }
    state.coupons = r.data; renderCoupons();
  }
  function renderCoupons() {
    const list = state.coupons; const day = today();
    const ongoing = list.filter(c => c.status === 'enabled' && A.fmt.day(c.validTo) >= day).length;
    const received = list.reduce((s, c) => s + c.received, 0), used = list.reduce((s, c) => s + c.used, 0);
    const stats = [
      { label: '进行中活动', value: `${ongoing}`, unit: '个', sub: `共 ${list.length} 张优惠券`, icon: 'ticket', tone: '' },
      { label: '累计领取', value: A.fmt.compact(received), unit: '张', sub: '所有优惠券领取总量', icon: 'users', tone: 'green' },
      { label: '累计使用', value: A.fmt.compact(used), unit: '张', sub: `使用率 ${received ? A.fmt.pct(used / received * 100, 1) : '0.0%'}`, icon: 'check-circle', tone: 'orange' }
    ];
    A.$('#panel-coupon').innerHTML = `
      <div class="grid-3">${stats.map((s, i) => `<div class="${rv(2 + i, 'coupon')}"><div class="card card-hover"><div class="card-body flex items-center gap-16"><span class="kpi-icon ${s.tone}">${A.icon(s.icon, 20)}</span><div class="flex-1"><div class="stat"><div class="stat-label">${s.label}</div><div class="stat-value">${s.value}<small>${s.unit}</small></div></div><div class="text-ter fs-12 mt-8">${s.sub}</div></div></div></div></div>`).join('')}</div>
      <div class="card mt-16 ${rv(2, 'coupon')}">
        <div class="card-head"><div class="card-title">${A.icon('ticket')}优惠券列表</div><div class="card-extra"><button class="btn btn-primary" data-act="new-coupon">${A.icon('plus', 14)}新建优惠券</button></div></div>
        <div id="coupon-table"></div>
      </div>`;
    painted.coupon = true;
    A.table(A.$('#coupon-table'), {
      columns: [
        { title: '优惠券名称', render: c => `<div class="strong">${A.esc(c.name)}</div>` },
        { title: '类型', render: c => A.tag(TYPE_COLOR[c.type], dict.couponType[c.type]) },
        { title: '优惠', render: c => `<span class="num strong">${discountText(c)}</span>` },
        { title: '使用门槛', render: c => c.minSpend > 0 ? `满 <span class="num">${A.fmt.money(c.minSpend)}</span> 可用` : '<span class="text-ter">无门槛</span>' },
        { title: '领取进度', width: '220px', render: c => `${A.progress(c.total ? c.received / c.total * 100 : 0)}<div class="row-sub num">已领 ${A.fmt.num(c.received)} / ${A.fmt.num(c.total)}</div>` },
        { title: '已使用', align: 'right', render: c => `<span class="num">${A.fmt.num(c.used)}</span>` },
        { title: '有效期', render: c => `<span class="num fs-12">${A.fmt.day(c.validFrom)} ~ ${A.fmt.day(c.validTo)}</span>` },
        { title: '状态', render: c => `<div class="cell-flex"><label class="switch" title="${c.status === 'enabled' ? '点击停用' : '点击启用'}"><input type="checkbox" data-act="toggle-coupon" data-id="${c.id}" ${c.status === 'enabled' ? 'checked' : ''}><span class="track"></span></label><span class="fs-12 ${c.status === 'enabled' ? 'text-success' : 'text-ter'}">${c.status === 'enabled' ? '启用' : '停用'}</span></div>` },
        { title: '操作', render: c => `<div class="cell-actions"><button class="btn btn-link" data-act="edit-coupon" data-id="${c.id}">编辑</button><button class="btn btn-link text-danger" data-act="del-coupon" data-id="${c.id}">删除</button></div>` }
      ],
      rows: list, rowKey: 'id', emptyText: '暂无优惠券', emptyIcon: 'ticket'
    });
  }

  function openCouponForm(c) {
    const editing = !!c;
    const values = editing
      ? { name: c.name, type: c.type, value: c.value, minSpend: c.minSpend, total: c.total, validFrom: A.fmt.day(c.validFrom), validTo: A.fmt.day(c.validTo), status: c.status === 'enabled' }
      : { type: 'full', value: '', minSpend: 0, total: 1000, validFrom: today(), status: true };
    A.formModal({
      title: editing ? '编辑优惠券' : '新建优惠券', width: 600, grid: true, okText: editing ? '保存' : '创建优惠券',
      extraHtml: `<div class="text-sub mb-16">${editing ? `编辑优惠券 <b>${A.esc(c.name)}</b>，修改后对新领取的券立即生效。` : '创建后可在小程序 / 商城「领券中心」展示，会员领取后自动发放至账户。'}</div>`,
      fields: [
        { name: 'name', label: '优惠券名称', required: true, placeholder: '如：新人专享满 99 减 20', full: true },
        { name: 'type', label: '优惠券类型', type: 'radio', required: true, options: typeOptions(), full: true },
        { name: 'value', label: '优惠金额 / 折扣', type: 'number', required: true, min: 0.1, step: 0.1, tip: '满减券 / 随机券填写金额（元），折扣券填写折扣（如 9 表示 9 折）' },
        { name: 'minSpend', label: '使用门槛（元）', type: 'number', min: 0, placeholder: '0 表示无门槛' },
        { name: 'total', label: '发行总量', type: 'number', required: true, min: 1, validator: isInt },
        { name: 'validFrom', label: '有效期开始', type: 'date', required: true },
        { name: 'validTo', label: '有效期结束', type: 'date', required: true, validator: (v, all) => !all.validFrom || v > all.validFrom || '结束日期必须晚于开始日期' },
        { name: 'status', label: '创建后立即启用', type: 'switch', tip: '关闭则保存为停用状态，可在列表中随时开启' }
      ],
      values,
      onOk: async v => {
        const data = {
          name: v.name, type: v.type, value: Number(v.value), minSpend: Number(v.minSpend) || 0, total: Number(v.total),
          validFrom: v.validFrom, validTo: v.validTo, status: v.status ? 'enabled' : 'disabled'
        };
        if (editing) data.id = c.id;
        const r = await A.api.saveCoupon(data);
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(editing ? '优惠券已更新' : '优惠券创建成功'); loadCoupons();
      }
    });
  }

  /* ---------- 满减活动 ---------- */
  async function loadCampaigns() {
    A.$('#panel-campaign').innerHTML = panelSkeleton('grid-2', 4, 220);
    const r = await A.api.fetchCampaigns();
    if (r.code !== 0) { A.toast.error(r.message || '活动加载失败'); return; }
    state.campaigns = r.data; renderCampaigns();
  }
  function renderCampaigns() {
    const list = state.campaigns;
    A.$('#panel-campaign').innerHTML = list.length ? `<div class="grid-2">${list.map((c, i) => {
      const st = CAMPAIGN_STATUS[c.status] || ['gray', c.status];
      const tip = c.status === 'ongoing' ? '活动进行中，关闭后立即结束' : c.status === 'upcoming' ? '活动尚未开始，开启后将立即生效' : '活动已结束，重新开启可继续生效';
      return `<div class="${rv(2 + (i % 2), 'campaign')}"><div class="card card-hover">
        <div class="card-head"><div class="card-title">${A.esc(c.name)}</div><div class="card-extra">${A.tag(st[0], st[1])}${A.tag(c.type === '满减' ? 'blue' : 'purple', c.type)}</div></div>
        <div class="card-body">
          <div class="text-ter fs-12">活动规则</div>
          <div class="flex gap-8 mt-8" style="flex-wrap:wrap">${c.rules.map(r => `<span class="tag tag-blue">${A.esc(r.text)}</span>`).join('')}</div>
          <div class="divider"></div>
          ${A.desc([
            { label: '适用范围', value: c.scope },
            { label: '活动类型', value: c.type },
            { label: '开始时间', value: A.fmt.date(c.startAt) },
            { label: '结束时间', value: A.fmt.date(c.endAt) }
          ])}
          <div class="divider"></div>
          <div class="flex items-center justify-between"><span class="text-ter fs-12">${tip}</span><label class="switch"><input type="checkbox" data-act="toggle-campaign" data-id="${c.id}" ${c.status === 'ongoing' ? 'checked' : ''}><span class="track"></span></label></div>
        </div>
      </div></div>`;
    }).join('')}</div>` : `<div class="card">${A.empty('暂无满减活动', { icon: 'percent' })}</div>`;
    painted.campaign = true;
  }

  /* ---------- 轮播图 ---------- */
  async function loadBanners() {
    A.$('#panel-banner').innerHTML = `<div class="card"><div class="card-body">${A.skeleton(5)}</div></div>`;
    const r = await A.api.fetchBanners();
    if (r.code !== 0) { A.toast.error(r.message || '轮播图加载失败'); return; }
    state.banners = r.data; renderBanners();
  }
  function renderBanners() {
    const list = state.banners;
    const rows = list.length ? list.map((b, i) => `
      <div class="list-row" style="padding:16px 24px;gap:16px">
        ${A.thumb(b.image, 'thumb-lg')}
        <div class="flex-1" style="min-width:0">
          <div class="flex items-center gap-8" style="flex-wrap:wrap"><span class="strong">${A.esc(b.title)}</span>${A.tag(b.position === 'home' ? 'blue' : 'purple', POSITION[b.position])}${b.enabled ? A.tag('green', '启用中') : A.tag('gray', '已停用')}</div>
          <div class="text-ter fs-12 mt-8 flex items-center gap-4">${A.icon('link', 12)}<span class="cell-ellipsis">跳转：${A.esc(b.link || '未设置')}</span></div>
        </div>
        <div class="flex items-center gap-12">
          <span class="text-ter fs-12 num">排序 ${b.sort}</span>
          <button class="btn btn-icon-only btn-sm" data-act="sort-up" data-id="${b.id}" title="上移" aria-label="上移" ${i === 0 ? 'disabled' : ''}>${A.icon('arrow-up', 14)}</button>
          <button class="btn btn-icon-only btn-sm" data-act="sort-down" data-id="${b.id}" title="下移" aria-label="下移" ${i === list.length - 1 ? 'disabled' : ''}>${A.icon('arrow-down', 14)}</button>
          <label class="switch" title="启用 / 停用"><input type="checkbox" data-act="toggle-banner" data-id="${b.id}" ${b.enabled ? 'checked' : ''}><span class="track"></span></label>
          <button class="btn btn-sm" data-act="edit-banner" data-id="${b.id}">${A.icon('pencil', 12)}编辑</button>
        </div>
      </div>`).join('') : '';
    A.$('#panel-banner').innerHTML = `
      <div class="card ${rv(2, 'banner')}">
        <div class="card-head"><div class="card-title">${A.icon('image')}轮播图列表</div><div class="card-extra"><span class="text-ter fs-12">共 ${list.length} 个，按排序值从小到大展示</span><button class="btn btn-primary" data-act="new-banner">${A.icon('plus', 14)}新建 Banner</button></div></div>
        <div class="card-body no-pad">${rows || A.empty('暂无轮播图', { icon: 'image' })}</div>
      </div>`;
    painted.banner = true;
  }

  function openBannerForm(b) {
    const editing = !!b;
    const v = editing
      ? { title: b.title, position: b.position, link: b.link, sort: b.sort, imageFrom: b.image.from, imageTo: b.image.to }
      : { title: '', position: 'home', link: '', sort: (state.banners || []).reduce((mx, x) => Math.max(mx, x.sort), 0) + 1, imageFrom: randomColor(), imageTo: randomColor() };
    const preview = (from, to, title) => A.thumb({ from, to, label: (title || '预览').slice(0, 4) }, 'thumb-lg');
    const m = A.formModal({
      title: editing ? '编辑 Banner' : '新建 Banner', width: 600, grid: true, okText: '保存',
      extraHtml: `<div class="form-item"><label class="form-label">Banner 图片</label>
        <div class="flex items-center gap-16" style="flex-wrap:wrap"><span id="bn-preview">${preview(v.imageFrom, v.imageTo, v.title)}</span>
          <div class="flex items-center gap-8"><input type="color" name="imageFrom" value="${v.imageFrom}" style="width:48px;height:32px;padding:2px;border:1px solid var(--border);border-radius:4px;background:var(--surface);cursor:pointer"><span class="text-ter fs-12">起始色</span>
          <input type="color" name="imageTo" value="${v.imageTo}" style="width:48px;height:32px;padding:2px;border:1px solid var(--border);border-radius:4px;background:var(--surface);cursor:pointer"><span class="text-ter fs-12">结束色</span></div></div>
        <div class="form-explain">建议尺寸 1200 × 400，演示环境以渐变色占位，可点击色块调整配色。</div></div>`,
      fields: [
        { name: 'title', label: 'Banner 标题', required: true, placeholder: '如：年货节主会场', full: true },
        { name: 'position', label: '展示位置', type: 'radio', required: true, options: [{ value: 'home', label: '首页轮播' }, { value: 'category', label: '分类页轮播' }] },
        { name: 'sort', label: '排序值', type: 'number', required: true, min: 1, validator: isInt, tip: '数字越小越靠前' },
        { name: 'link', label: '跳转链接', placeholder: '如：products.html?categoryId=c1-1', full: true }
      ],
      values: v,
      onOk: async vals => {
        const image = { from: vals.imageFrom, to: vals.imageTo, label: (vals.title || '').slice(0, 4) };
        const data = { title: vals.title, position: vals.position, link: vals.link, sort: Number(vals.sort), image };
        if (editing) data.id = b.id;
        const r = await A.api.saveBanner(data);
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(editing ? 'Banner 已更新' : 'Banner 创建成功'); loadBanners();
      }
    });
    const update = () => {
      const from = A.$('[name="imageFrom"]', m.body).value, to = A.$('[name="imageTo"]', m.body).value;
      A.$('#bn-preview', m.body).innerHTML = preview(from, to, A.$('[name="title"]', m.body).value);
    };
    A.$$('input[type="color"], [name="title"]', m.body).forEach(inp => inp.addEventListener('input', update));
  }

  /* ---------- 事件 ---------- */
  async function toggleSwitch(el, api, on, off, okMsg) {
    const r = await api(el.dataset.id, el.checked ? on : off);
    if (r.code !== 0) { el.checked = !el.checked; A.toast.error(r.message); return; }
    A.toast.success(okMsg(el.checked));
  }
  function bind() {
    A.delegate(page, 'input[data-act]', 'change', async (e, el) => {
      if (el.dataset.act === 'toggle-coupon') { await toggleSwitch(el, (id, s) => A.api.toggleCoupon(id, s), 'enabled', 'disabled', on => on ? '优惠券已启用' : '优惠券已停用'); loadCoupons(); }
      else if (el.dataset.act === 'toggle-campaign') { await toggleSwitch(el, (id, s) => A.api.toggleCampaign(id, s), 'ongoing', 'ended', on => on ? '活动已开启' : '活动已结束'); loadCampaigns(); }
      else if (el.dataset.act === 'toggle-banner') { await toggleSwitch(el, (id, en) => A.api.toggleBanner(id, en), true, false, on => on ? 'Banner 已启用' : 'Banner 已停用'); loadBanners(); }
    });
    A.delegate(page, 'button[data-act]', 'click', async (e, el) => {
      const act = el.dataset.act, id = el.dataset.id;
      const coupon = () => (state.coupons || []).find(c => c.id === id);
      const banner = () => (state.banners || []).find(b => b.id === id);
      if (act === 'new-coupon') openCouponForm(null);
      else if (act === 'edit-coupon') { const c = coupon(); if (c) openCouponForm(c); }
      else if (act === 'del-coupon') {
        const c = coupon(); if (!c) return;
        const yes = await A.confirm({ title: '确认删除该优惠券？', content: `删除后「${A.esc(c.name)}」不可恢复，会员已领取未使用的券将同步失效。`, okText: '删除', okType: 'danger' });
        if (!yes) return;
        const r = await A.api.deleteCoupon(c.id);
        if (r.code !== 0) { A.toast.error(r.message); return; }
        A.toast.success('优惠券已删除'); loadCoupons();
      }
      else if (act === 'new-banner') openBannerForm(null);
      else if (act === 'edit-banner') { const b = banner(); if (b) openBannerForm(b); }
      else if (act === 'sort-up' || act === 'sort-down') {
        const r = await A.api.sortBanner(id, act === 'sort-up' ? 'up' : 'down');
        if (r.code !== 0) { A.toast.error(r.message); return; }
        loadBanners();
      }
    });
  }

  renderShell();
  loadCoupons(); loadCampaigns(); loadBanners();
})();
