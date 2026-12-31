/* marketing.js —— 营销活动：优惠券（新建/编辑/启停/删除）、满减活动（启停）、轮播图（新建/编辑/排序/启停/删除） */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const TYPE_COLOR = { full: 'blue', discount: 'orange', random: 'purple' };
  const POSITION_COLOR = { home: 'blue', category: 'orange' };
  const POSITION_TEXT = { home: '首页', category: '分类页' };
  const CAMPAIGN_STATUS = { ongoing: ['green', '进行中'], upcoming: ['blue', '未开始'], ended: ['gray', '已结束'] };
  const TABS = [{ key: 'coupon', label: '优惠券' }, { key: 'campaign', label: '满减活动' }, { key: 'banner', label: '轮播图' }];
  const qsTab = A.qs('tab');
  const state = { tab: TABS.some(t => t.key === qsTab) ? qsTab : 'coupon', coupons: null, campaigns: null, banners: null };
  const painted = {};
  const rv = (n, key) => painted[key] ? '' : `reveal d${n}`;
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const isInt = v => Number.isInteger(Number(v)) || '必须为整数';
  const typeOptions = () => Object.keys(dict.couponType).map(k => ({ value: k, label: dict.couponType[k] }));
  /* 优惠文案：满减券 / 随机券显示「减 X 元」，折扣券显示「X 折」 */
  const benefitText = c => c.type === 'discount' ? `${c.value} 折` : `减 ${A.fmt.money(c.value)}`;
  const switchHtml = (on, act, id, label) => `<label class="switch" title="${on ? '点击停用' : '点击启用'}"><input type="checkbox" data-act="${act}" data-id="${id}" ${on ? 'checked' : ''} aria-label="${label}启用状态"><span class="track"></span></label>`;
  const colorPick = (name, value, label) => `<input type="color" name="${name}" value="${value}" aria-label="${label}" style="width:44px;height:32px;padding:2px;border:1px solid var(--border);border-radius:4px;background:var(--surface);cursor:pointer">`;

  /* ---------- 外壳与页签 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div class="reveal d1">${A.pageHeader('营销活动', '优惠券、满减活动与首页轮播配置', `<button class="btn btn-primary" id="btn-new-coupon">${A.icon('plus', 14)}新建优惠券</button>`)}</div>
      <div id="mk-tabs" class="reveal d2"></div>
      <div id="panel-coupon">${panelSkeleton(3, 120)}</div>
      <div id="panel-campaign">${panelSkeleton(4, 220)}</div>
      <div id="panel-banner"><div class="card"><div class="card-body">${A.skeleton(5)}</div></div></div>`;
    renderTabs(); showPanels();
    bind();
  }
  function panelSkeleton(n, h) { return `<div class="card"><div class="card-body">${Array.from({ length: n }, () => `<div class="skeleton-line" style="height:${h}px"></div>`).join('')}</div></div>`; }
  function switchTab(key) { state.tab = key; renderTabs(); showPanels(); }
  function renderTabs() { A.tabs(A.$('#mk-tabs'), TABS, state.tab, switchTab); }
  function showPanels() { ['coupon', 'campaign', 'banner'].forEach(k => { A.$('#panel-' + k).style.display = k === state.tab ? '' : 'none'; }); }

  /* ---------- 优惠券 ---------- */
  async function loadCoupons() {
    const panel = A.$('#panel-coupon');
    if (!state.coupons) panel.innerHTML = panelSkeleton(3, 120);
    const r = await A.api.fetchCoupons();
    if (r.code !== 0) { A.toast.error(r.message || '优惠券加载失败'); return; }
    state.coupons = r.data; renderCoupons();
  }
  function renderCoupons() {
    const list = state.coupons; const day = today();
    const ongoing = list.filter(c => c.status === 'enabled' && A.fmt.day(c.validTo) >= day).length;
    const received = list.reduce((s, c) => s + c.received, 0), used = list.reduce((s, c) => s + c.used, 0);
    A.$('#panel-coupon').innerHTML = `
      <div class="card ${rv(3, 'coupon')}"><div class="card-body tight">
        <div class="stat-row">
          <div class="stat"><div class="stat-label">进行中</div><div class="stat-value">${A.fmt.num(ongoing)}<small>张</small></div></div>
          <div class="stat"><div class="stat-label">累计领取</div><div class="stat-value">${A.fmt.num(received)}<small>张</small></div></div>
          <div class="stat"><div class="stat-label">累计使用</div><div class="stat-value">${A.fmt.num(used)}<small>张</small></div></div>
        </div>
      </div></div>
      <div class="card mt-16 ${rv(3, 'coupon')}">
        <div class="card-head"><div class="card-title">${A.icon('ticket')}优惠券列表</div><div class="card-extra"><span class="text-ter fs-12">共 ${list.length} 张</span><button class="btn btn-primary" data-act="new-coupon">${A.icon('plus', 14)}新建优惠券</button></div></div>
        <div id="coupon-table"></div>
      </div>`;
    painted.coupon = true;
    A.table(A.$('#coupon-table'), {
      columns: [
        { title: '优惠券名称', render: c => `<div class="strong">${A.esc(c.name)}</div>` },
        { title: '类型', render: c => A.tag(TYPE_COLOR[c.type], dict.couponType[c.type]) },
        { title: '优惠', render: c => `<span class="num strong">${benefitText(c)}</span>` },
        { title: '使用门槛', render: c => c.minSpend > 0 ? `满 <span class="num">${A.fmt.money(c.minSpend)}</span> 可用` : '<span class="text-ter">无门槛</span>' },
        { title: '已领 / 总量', width: '220px', render: c => `${A.progress(c.total ? c.received / c.total * 100 : 0)}<div class="row-sub num">${A.fmt.num(c.received)} / ${A.fmt.num(c.total)}</div>` },
        { title: '已使用', align: 'right', render: c => `<span class="num">${A.fmt.num(c.used)}</span>` },
        { title: '有效期', render: c => `<span class="num fs-12">${A.fmt.day(c.validFrom)} ~ ${A.fmt.day(c.validTo)}</span>` },
        { title: '状态', render: c => switchHtml(c.status === 'enabled', 'toggle-coupon', c.id, '优惠券') },
        { title: '操作', render: c => `<div class="cell-actions"><button class="btn btn-link" data-act="edit-coupon" data-id="${c.id}">编辑</button><button class="btn btn-link text-danger" data-act="del-coupon" data-id="${c.id}">删除</button></div>` }
      ],
      rows: list, rowKey: 'id', emptyText: '暂无优惠券', emptyIcon: 'ticket'
    });
  }

  function openCouponForm(c) {
    const editing = !!c;
    const values = editing
      ? { name: c.name, type: c.type, value: c.value, minSpend: c.minSpend, total: c.total, validFrom: A.fmt.day(c.validFrom), validTo: A.fmt.day(c.validTo), status: c.status === 'enabled' }
      : { name: '', type: 'full', value: '', minSpend: '', total: 1000, validFrom: today(), validTo: '', status: true };
    A.formModal({
      title: editing ? '编辑优惠券' : '新建优惠券', width: 600, grid: true, okText: editing ? '保存' : '创建优惠券',
      extraHtml: `<div class="text-sub mb-16">${editing ? `编辑优惠券 <b>${A.esc(c.name)}</b>，修改后对新领取的券立即生效。` : '创建后可在商城「领券中心」展示，会员领取后自动发放至账户。'}</div>`,
      fields: [
        { name: 'name', label: '优惠券名称', required: true, placeholder: '如：新人专享满 99 减 20', full: true },
        { name: 'type', label: '优惠券类型', type: 'radio', required: true, options: typeOptions(), full: true },
        { name: 'value', label: '优惠面额', type: 'number', required: true, min: 0.1, step: 0.1, tip: '满减券 / 随机券填写减免金额（元）；折扣券填写 1～10 的数字，如 9 表示 9 折', validator: (v, all) => all.type === 'discount' && Number(v) > 10 ? '折扣券面额不能大于 10' : true },
        { name: 'minSpend', label: '使用门槛（元）', type: 'number', min: 0, placeholder: '留空或 0 表示无门槛' },
        { name: 'total', label: '发行总量', type: 'number', required: true, min: 1, validator: v => Number.isInteger(Number(v)) || '发行总量必须为整数' },
        { name: 'validFrom', label: '有效期开始', type: 'date', required: true },
        { name: 'validTo', label: '有效期结束', type: 'date', required: true, validator: (v, all) => !all.validFrom || v > all.validFrom || '结束日期必须晚于开始日期' },
        { name: 'status', label: editing ? '启用状态' : '创建后立即启用', type: 'switch', tip: '关闭则保存为停用状态，可在列表中随时开启' }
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
    const panel = A.$('#panel-campaign');
    if (!state.campaigns) panel.innerHTML = panelSkeleton(4, 220);
    const r = await A.api.fetchCampaigns();
    if (r.code !== 0) { A.toast.error(r.message || '活动加载失败'); return; }
    state.campaigns = r.data; renderCampaigns();
  }
  function renderCampaigns() {
    const list = state.campaigns;
    A.$('#panel-campaign').innerHTML = list.length ? `<div class="grid-2">${list.map((c, i) => {
      const st = CAMPAIGN_STATUS[c.status] || ['gray', c.status];
      const tip = c.status === 'ongoing' ? '活动进行中，关闭后立即结束' : c.status === 'upcoming' ? '活动尚未开始，开启后将立即生效' : '活动已结束，重新开启可继续生效';
      return `<div class="${rv(3 + (i % 2), 'campaign')}"><div class="card card-hover">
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
          <div class="flex items-center justify-between"><span class="text-ter fs-12">${tip}</span>${switchHtml(c.status === 'ongoing', 'toggle-campaign', c.id, '活动')}</div>
        </div>
      </div></div>`;
    }).join('')}</div>` : `<div class="card"><div class="card-body">${A.empty('暂无满减活动', { icon: 'percent' })}</div></div>`;
    painted.campaign = true;
  }

  /* ---------- 轮播图 ---------- */
  async function loadBanners() {
    const panel = A.$('#panel-banner');
    if (!state.banners) panel.innerHTML = `<div class="card"><div class="card-body">${A.skeleton(5)}</div></div>`;
    const r = await A.api.fetchBanners();
    if (r.code !== 0) { A.toast.error(r.message || '轮播图加载失败'); return; }
    state.banners = r.data; renderBanners();
  }
  function renderBanners() {
    const list = state.banners;
    const rows = list.map((b, i) => `
      <div class="list-row" style="padding:16px 24px;gap:16px">
        ${A.thumb(b.image, 'thumb-lg')}
        <div class="flex-1" style="min-width:0">
          <div class="flex items-center gap-8" style="flex-wrap:wrap"><span class="strong">${A.esc(b.title)}</span>${A.tag(POSITION_COLOR[b.position] || 'gray', POSITION_TEXT[b.position] || b.position)}${b.enabled ? A.tag('green', '启用中') : A.tag('gray', '已停用')}</div>
          <div class="text-ter fs-12 mt-8 flex items-center gap-4">${A.icon('link', 12)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">跳转：${A.esc(b.link || '未设置')}</span></div>
        </div>
        <div class="flex items-center gap-12">
          <span class="text-ter fs-12 num">排序 ${b.sort}</span>
          <button class="btn btn-icon-only btn-sm" data-act="sort-up" data-id="${b.id}" title="上移" aria-label="上移" ${i === 0 ? 'disabled' : ''}>${A.icon('arrow-up', 14)}</button>
          <button class="btn btn-icon-only btn-sm" data-act="sort-down" data-id="${b.id}" title="下移" aria-label="下移" ${i === list.length - 1 ? 'disabled' : ''}>${A.icon('arrow-down', 14)}</button>
          ${switchHtml(b.enabled, 'toggle-banner', b.id, 'Banner')}
          <button class="btn btn-sm" data-act="edit-banner" data-id="${b.id}">${A.icon('pencil', 12)}编辑</button>
          <button class="btn btn-sm" data-act="del-banner" data-id="${b.id}">${A.icon('trash-2', 12)}删除</button>
        </div>
      </div>`).join('');
    A.$('#panel-banner').innerHTML = `
      <div class="card ${rv(3, 'banner')}">
        <div class="card-head"><div class="card-title">${A.icon('image')}轮播图列表</div><div class="card-extra"><span class="text-ter fs-12">共 ${list.length} 个，按排序值从小到大展示</span><button class="btn btn-primary" data-act="new-banner">${A.icon('plus', 14)}新建 Banner</button></div></div>
        <div class="card-body no-pad">${rows || A.empty('暂无轮播图', { icon: 'image' })}</div>
      </div>`;
    painted.banner = true;
  }

  function openBannerForm(b) {
    const editing = !!b;
    const v = editing
      ? { title: b.title, position: b.position, imageFrom: b.image.from, imageTo: b.image.to, link: b.link, sort: b.sort, enabled: !!b.enabled }
      : { title: '', position: 'home', imageFrom: '#1890ff', imageTo: '#40a9ff', link: '', sort: (state.banners || []).reduce((mx, x) => Math.max(mx, x.sort), 0) + 1, enabled: true };
    const preview = (from, to, title) => A.thumb({ from, to, label: (title || '预览').slice(0, 2) }, 'thumb-lg');
    const m = A.formModal({
      title: editing ? '编辑 Banner' : '新建 Banner', width: 600, grid: true, okText: '保存',
      extraHtml: `<div class="form-item"><label class="form-label">Banner 图片</label>
        <div class="flex items-center gap-16" style="flex-wrap:wrap"><span id="bn-preview">${preview(v.imageFrom, v.imageTo, v.title)}</span>
          <div class="flex items-center gap-8">${colorPick('imageFrom', v.imageFrom, '图片主色')}<span class="text-ter fs-12">主色</span>
          ${colorPick('imageTo', v.imageTo, '图片辅色')}<span class="text-ter fs-12">辅色</span></div></div>
        <div class="form-explain">建议尺寸 1200 × 400；演示环境以渐变色占位，可点击色块调整配色。</div></div>`,
      fields: [
        { name: 'title', label: 'Banner 标题', required: true, placeholder: '如：年货节主会场', full: true },
        { name: 'position', label: '展示位置', type: 'radio', required: true, options: [{ value: 'home', label: '首页' }, { value: 'category', label: '分类页' }] },
        { name: 'sort', label: '排序值', type: 'number', min: 1, validator: v => v === '' || isInt(v), tip: '数字越小越靠前' },
        { name: 'link', label: '跳转链接', placeholder: '如：products.html?categoryId=c1-1', full: true },
        { name: 'enabled', label: '启用状态', type: 'switch', tip: '开启后在前台对应位置展示' }
      ],
      values: v,
      onOk: async vals => {
        const data = {
          title: vals.title, position: vals.position, link: vals.link, sort: Number(vals.sort) || 1, enabled: !!vals.enabled,
          image: { from: vals.imageFrom, to: vals.imageTo, label: (vals.title || '').slice(0, 2) }
        };
        if (editing) data.id = b.id;
        const r = await A.api.saveBanner(data);
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(editing ? 'Banner 已更新' : 'Banner 创建成功'); loadBanners();
      }
    });
    const update = () => {
      const body = m.body;
      A.$('#bn-preview', body).innerHTML = preview(A.$('[name="imageFrom"]', body).value, A.$('[name="imageTo"]', body).value, A.$('[name="title"]', body).value);
    };
    A.$$('input[type="color"], [name="title"]', m.body).forEach(inp => inp.addEventListener('input', update));
  }

  /* ---------- 事件 ---------- */
  function bind() {
    A.on('#btn-new-coupon', 'click', () => { switchTab('coupon'); openCouponForm(null); });
    A.delegate(page, 'input[data-act]', 'change', async (e, el) => {
      const act = el.dataset.act, id = el.dataset.id, on = el.checked;
      let r;
      if (act === 'toggle-coupon') {
        r = await A.api.toggleCoupon(id, on ? 'enabled' : 'disabled');
        if (r.code !== 0) { el.checked = !on; A.toast.error(r.message); return; }
        const c = state.coupons.find(x => x.id === id); if (c) c.status = on ? 'enabled' : 'disabled';
        A.toast.success(on ? '优惠券已启用' : '优惠券已停用'); renderCoupons();
      } else if (act === 'toggle-campaign') {
        r = await A.api.toggleCampaign(id, on ? 'ongoing' : 'ended');
        if (r.code !== 0) { el.checked = !on; A.toast.error(r.message); return; }
        const c = state.campaigns.find(x => x.id === id); if (c) c.status = on ? 'ongoing' : 'ended';
        A.toast.success(on ? '活动已开启' : '活动已结束'); renderCampaigns();
      } else if (act === 'toggle-banner') {
        r = await A.api.toggleBanner(id, on);
        if (r.code !== 0) { el.checked = !on; A.toast.error(r.message); return; }
        const b = state.banners.find(x => x.id === id); if (b) b.enabled = on;
        A.toast.success(on ? 'Banner 已启用' : 'Banner 已停用'); renderBanners();
      }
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
      else if (act === 'del-banner') {
        const b = banner(); if (!b) return;
        const yes = await A.confirm({ title: '确认删除该 Banner？', content: `删除后「${A.esc(b.title)}」将不再在前台展示，且不可恢复。`, okText: '删除', okType: 'danger' });
        if (!yes) return;
        A.db.banners = A.db.banners.filter(x => x.id !== b.id); A.saveDB();
        A.toast.success('Banner 已删除'); loadBanners();
      }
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
