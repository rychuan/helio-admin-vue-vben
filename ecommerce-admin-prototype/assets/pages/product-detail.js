/* product-detail.js —— 商品详情：基本信息与经营指标、SKU 缩略图与明细（改价）、近 30 日销量、库存分布、编辑/上下架/复制 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const ALERT_QTY = 50;
  let data = null, activeSkuId = '', firstRender = true, categories = [];

  const whName = id => (A.db.warehouses.find(w => w.id === id) || {}).name || id;
  const isSoldOut = p => p.status === 'out' || p.stock <= 0;
  const isInteger = v => v === '' || Number.isInteger(Number(v));
  function categoryOptions() {
    const opts = [];
    categories.forEach(c => { opts.push({ value: c.id, label: c.name }); (c.children || []).forEach(s => opts.push({ value: s.id, label: '\u3000\u3000\u2014 ' + s.name })); });
    return opts;
  }
  function findCategory(id) {
    for (const c of categories) {
      if (c.id === id) return { parent: c, child: null };
      for (const s of c.children || []) if (s.id === id) return { parent: c, child: s };
    }
    return { parent: null, child: null };
  }
  /* 近 30 日销量：按平台 GMV 趋势把商品累计销量分摊到每一天 */
  function salesTrend(p) {
    const t = A.db.dashboard.trend30 || []; const g = t.map(x => x.gmv); const sum = g.reduce((s, v) => s + v, 0) || 1;
    return t.map((x, i) => ({ date: x.date, qty: Math.round(p.sales * g[i] / sum) }));
  }

  function renderLoading() {
    page.innerHTML = `<div class="reveal d1">${A.pageHeader('商品详情', '正在加载商品信息…', '')}</div>
      <div class="grid-1-2"><div class="card"><div class="card-body">${A.skeleton(4, { widths: [60, 80, 40, 80] })}</div></div><div class="card"><div class="card-body">${A.skeleton(6, { widths: [40, 60, 80, 40, 60, 80] })}</div></div></div>`;
  }
  function renderMissing() {
    page.innerHTML = `<div class="card reveal d1"><div class="card-body">${A.empty('商品不存在', { icon: 'package', desc: '该商品可能已被删除，或链接参数有误', action: `<a class="btn" href="products.html">${A.icon('arrow-left', 14)}返回商品列表</a>` })}</div></div>`;
  }

  function render() {
    const p = data.product, st = data.stats;
    const rv = n => firstRender ? ` reveal d${n}` : '';
    const trend = salesTrend(p); const peak = trend.reduce((m, t) => t.qty > m.qty ? t : m, trend[0]) || { qty: 0, date: '-' };
    const stockRows = A.db.stocks.filter(s => s.productId === p.id).map(s => Object.assign({}, s, { key: s.skuId + '|' + s.warehouseId }));
    const catText = p.categoryName ? `${A.esc(p.categoryName)}${p.subCategoryName ? ' / ' + A.esc(p.subCategoryName) : ''}` : '未分类';
    const active = activeSku(p);
    page.innerHTML = `
      <div class="${rv(1).trim()}">
        ${A.pageHeader(`${A.esc(p.name)} ${A.productTag(p.status)}`, `商品编号 ${A.esc(p.sn)} · 分类 ${catText} · 创建于 ${A.fmt.date(p.createdAt)}`, `
          <a class="btn" href="products.html">${A.icon('arrow-left', 14)}返回商品列表</a>
          <button class="btn" data-act="edit">${A.icon('pencil', 14)}编辑</button>
          <button class="btn" data-act="toggle">${p.status === 'on' ? A.icon('arrow-down', 14) + '下架' : A.icon('arrow-up', 14) + '上架'}</button>
          <button class="btn" data-act="copy">${A.icon('copy', 14)}复制商品</button>`)}
      </div>
      <div class="grid-1-2">
        <div class="card${rv(2)}"><div class="card-head"><div class="card-title">${A.icon('image')}商品图与规格</div><div class="card-extra"><span class="text-ter fs-12">共 ${p.skus.length} 个 SKU</span></div></div>
          <div class="card-body">
            <div style="display:flex;justify-content:center;padding:8px 0 20px" id="pd-main-thumb">${A.thumb(skuCover(p, active), 'thumb-xl')}</div>
            <div class="text-sub mb-8">点击缩略图切换规格</div>
            <div class="thumb-gallery" id="pd-gallery">${p.skus.map(s => `<div class="thumb-gallery-item${s.id === active.id ? ' active' : ''}" data-sku="${s.id}" title="${A.esc(s.spec)}" style="cursor:pointer;border-radius:var(--radius-lg);overflow:hidden;box-shadow:${s.id === active.id ? '0 0 0 2px var(--primary)' : 'none'}">${A.thumb(skuCover(p, s))}</div>`).join('')}</div>
            <div id="pd-sku-caption" class="mt-16"></div>
          </div></div>
        <div class="card${rv(3)}"><div class="card-head"><div class="card-title">${A.icon('file-text')}基本信息</div></div>
          <div class="card-body">
            ${A.desc([
              { label: '售价', value: A.fmt.money(p.price), html: true },
              { label: '库存', value: `${A.fmt.num(p.stock)} 件${p.stock <= ALERT_QTY ? ' ' + A.tag('red', '预警') : ''}`, html: true },
              { label: '累计销量', value: `${A.fmt.num(p.sales)} 件`, html: true },
              { label: '重量', value: `${A.fmt.num(p.weight)} g` },
              { label: '分类', value: catText },
              { label: '状态', value: A.productTag(p.status), html: true }
            ])}
            <div class="divider"></div>
            <div class="text-sub mb-8">近 30 天经营指标</div>
            <div class="stat-row">
              <div class="stat"><div class="stat-label">浏览量</div><div class="stat-value">${A.fmt.compact(st.views)}</div></div>
              <div class="stat"><div class="stat-label">转化率</div><div class="stat-value">${A.fmt.pct(st.conversion)}</div></div>
              <div class="stat"><div class="stat-label">加购率</div><div class="stat-value">${A.fmt.pct(st.cartRate)}</div></div>
              <div class="stat"><div class="stat-label">退款率</div><div class="stat-value">${A.fmt.pct(st.refundRate)}</div></div>
            </div>
            ${p.description ? `<div class="divider"></div><div class="text-sub mb-8">商品描述</div><div class="text-sub" style="white-space:pre-wrap">${A.esc(p.description)}</div>` : ''}
          </div></div>
      </div>
      <div class="grid-2 mt-16">
        <div class="card${rv(3)}"><div class="card-head"><div class="card-title">${A.icon('layers')}SKU 明细</div><div class="card-extra"><span class="text-ter fs-12">SKU 库存合计 ${A.fmt.num(p.skus.reduce((s, x) => s + x.stock, 0))} 件</span></div></div>
          <div class="card-body no-pad"><div id="sku-table"></div></div></div>
        <div class="card${rv(4)}"><div class="card-head"><div class="card-title">${A.icon('trending-up')}近 30 日销量</div><div class="card-extra"><span class="text-ter fs-12 num">日均 ${A.fmt.num(Math.round(p.sales / 30))} 件 · 峰值 ${peak.qty} 件（${peak.date}）</span></div></div>
          <div class="card-body">
            <div id="trend-spark"></div>
            <div class="text-ter fs-12 mt-8">按平台成交趋势估算的每日销量分布，仅供参考</div>
          </div></div>
      </div>
      <div class="card mt-16${rv(4)}"><div class="card-head"><div class="card-title">${A.icon('archive')}库存分布</div><div class="card-extra"><span class="text-ter fs-12">共 ${stockRows.length} 个仓库存有该商品</span><a class="fs-12" href="inventory.html?keyword=${encodeURIComponent(p.name)}">前往库存管理 ${A.icon('arrow-right', 12)}</a></div></div>
        <div class="card-body no-pad"><div id="stock-table"></div></div></div>`;
    firstRender = false;

    A.table(A.$('#sku-table'), {
      columns: [
        { title: '规格', render: s => `<div class="cell-flex">${A.thumb(skuCover(p, s), 'thumb-sm')}<span>${A.esc(s.spec)}</span></div>` },
        { title: '价格', align: 'right', render: s => `<span class="num">${A.fmt.money(s.price)}</span>` },
        { title: '库存', align: 'right', render: s => `<span class="num${s.stock <= ALERT_QTY ? ' text-danger' : ''}">${A.fmt.num(s.stock)}</span>` },
        { title: '销量', align: 'right', render: s => `<span class="num">${A.fmt.num(s.sales)}</span>` },
        { title: '操作', render: s => `<div class="cell-actions"><button class="btn btn-link" data-act="price" data-id="${s.id}">改价</button></div>` }
      ],
      rows: p.skus, rowKey: 'id', emptyText: '暂无 SKU', emptyIcon: 'layers'
    });
    A.chart.spark(A.$('#trend-spark'), trend.map(t => t.qty), 'var(--primary)', 48);
    A.table(A.$('#stock-table'), {
      columns: [
        { title: '仓库', render: s => `<div class="cell-flex">${A.icon('archive', 14)}<span>${A.esc(whName(s.warehouseId))}</span></div>` },
        { title: '规格', render: s => A.esc(s.spec) },
        { title: '库存', align: 'right', render: s => `<span class="num">${A.fmt.num(s.qty)}</span>` },
        { title: '锁定', align: 'right', render: s => `<span class="num text-ter">${A.fmt.num(s.locked)}</span>` },
        { title: '可用', align: 'right', render: s => `<span class="num strong">${A.fmt.num(s.qty - s.locked)}</span>` },
        { title: '预警', render: s => s.qty <= s.alertQty ? A.tag('red', '低于预警', 'alert-triangle') : A.tag('green', '正常', 'check-circle') }
      ],
      rows: stockRows, rowKey: 'key', emptyText: '该商品暂无库存记录，请先入库', emptyIcon: 'archive'
    });
    renderCaption(p, active);
  }
  /* 当前选中 SKU：缩略图标签取规格首段（如「曜石黑 / 标准版」→「曜石黑」） */
  function activeSku(p) { return p.skus.find(s => s.id === activeSkuId) || p.skus[0] || {}; }
  function skuCover(p, s) { return Object.assign({}, p.cover, { label: String((s && s.spec) || p.name).split(' / ')[0].slice(0, 4) }); }
  function renderCaption(p, s) {
    const cap = A.$('#pd-sku-caption'); if (!cap) return;
    cap.innerHTML = s && s.id ? `<div class="flex items-center gap-12 flex-wrap"><span class="strong">${A.esc(s.spec)}</span><span class="num">${A.fmt.money(s.price)}</span><span class="text-sub num">库存 ${A.fmt.num(s.stock)} 件</span><span class="text-ter num fs-12">已售 ${A.fmt.num(s.sales)}</span></div>` : '';
  }

  /* ---------- 操作 ---------- */
  function openEdit() {
    const p = data.product;
    const statusOptions = [{ value: 'on', label: '上架' }, { value: 'off', label: '下架' }];
    if (p.status === 'out') statusOptions.push({ value: 'out', label: '已售罄' });
    const firstSku = p.skus[0] || null;
    A.formModal({
      title: '编辑商品', width: 640, grid: true, okText: '保存修改',
      fields: [
        { name: 'name', label: '商品名称', required: true, placeholder: '请输入商品名称' },
        { name: 'categoryId', label: '商品分类', type: 'select', required: true, placeholder: '请选择分类', options: categoryOptions() },
        { name: 'price', label: '售价（元）', type: 'number', required: true, min: 0.01, step: 0.01, placeholder: '0.00' },
        { name: 'stock', label: '库存（件）', type: 'number', required: true, min: 0, placeholder: '0', validator: v => isInteger(v) || '库存必须为非负整数' },
        { name: 'spec', label: '默认规格', placeholder: '默认规格', tip: '修改后同步更新首个 SKU 的规格名称与价格' },
        { name: 'weight', label: '重量（克）', type: 'number', min: 0, placeholder: '如 500' },
        { name: 'status', label: '上架状态', type: 'radio', options: statusOptions, validator: (v, all) => v === 'on' && all.stock !== '' && !(Number(all.stock) > 0) ? '库存为 0 的商品不能设为上架' : true },
        { name: 'description', label: '商品描述', type: 'textarea', full: true, rows: 3, placeholder: '请填写商品卖点、材质、规格参数等信息' }
      ],
      values: { name: p.name, categoryId: p.categoryId, price: p.price, stock: p.stock, spec: firstSku ? firstSku.spec : '', weight: p.weight, status: p.status, description: p.description || '' },
      onOk: async v => {
        const cat = findCategory(v.categoryId);
        const res = await A.api.saveProduct({
          id: p.id, name: v.name, categoryId: v.categoryId, categoryName: cat.parent ? cat.parent.name : '', subCategoryName: cat.child ? cat.child.name : '',
          price: v.price, stock: v.stock, weight: v.weight, status: v.status, spec: v.spec || '默认规格', description: v.description,
          skus: p.skus.map((s, i) => i === 0 ? Object.assign({}, s, { spec: v.spec || '默认规格', price: Number(v.price) }) : s)
        });
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(`商品「${v.name}」修改已保存`);
        load();
      }
    });
  }
  function openPrice(sku) {
    A.formModal({
      title: `修改价格 · ${A.esc(sku.spec)}`, width: 420, okText: '保存价格',
      fields: [{ name: 'price', label: 'SKU 售价（元）', type: 'number', required: true, min: 0.01, step: 0.01, placeholder: '0.00', tip: `当前价格 ${A.fmt.money(sku.price)}，修改后立即生效` }],
      values: { price: sku.price },
      onOk: async v => {
        const p = data.product;
        const res = await A.api.saveProduct({ id: p.id, skus: p.skus.map(s => s.id === sku.id ? Object.assign({}, s, { price: Number(v.price) }) : s) });
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(`SKU「${sku.spec}」价格已更新为 ${A.fmt.money(v.price)}`);
        load();
      }
    });
  }
  async function toggleStatus() {
    const p = data.product; const next = p.status === 'on' ? 'off' : 'on';
    if (next === 'on' && isSoldOut(p)) { A.toast.warning(`「${p.name}」已售罄，请先补充库存后再上架`); return; }
    const res = await A.api.updateProductStatus(p.id, next);
    if (res.code !== 0) { A.toast.error(res.message); return; }
    A.toast.success(`「${p.name}」已${next === 'on' ? '上架' : '下架'}`);
    load();
  }
  async function copyProduct() {
    const p = data.product; const first = p.skus[0] || {};
    const res = await A.api.saveProduct({ name: `${p.name}（副本）`, categoryId: p.categoryId, price: p.price, stock: p.stock, spec: first.spec || '默认规格', weight: p.weight, status: 'off', description: p.description || '' });
    if (res.code !== 0) { A.toast.error(res.message); return; }
    A.toast.success(`已复制为草稿「${res.data.name}」（${res.data.sn}），当前为下架状态，可在商品列表中编辑上架`);
  }

  A.delegate(page, '[data-act]', 'click', async (e, el) => {
    const act = el.dataset.act;
    if (act === 'edit') openEdit();
    else if (act === 'toggle') await toggleStatus();
    else if (act === 'copy') await copyProduct();
    else if (act === 'price') { const sku = data.product.skus.find(s => s.id === el.dataset.id); if (sku) openPrice(sku); }
  });
  A.delegate(page, '.thumb-gallery-item', 'click', (e, el) => {
    const p = data.product; const s = p.skus.find(x => x.id === el.dataset.sku); if (!s) return;
    activeSkuId = s.id;
    A.$$('.thumb-gallery-item', page).forEach(x => { const on = x.dataset.sku === activeSkuId; x.classList.toggle('active', on); x.style.boxShadow = on ? '0 0 0 2px var(--primary)' : 'none'; });
    A.$('#pd-main-thumb').innerHTML = A.thumb(skuCover(p, s), 'thumb-xl');
    renderCaption(p, s);
  });

  async function load() {
    let done = () => {};
    if (data) done = A.loadingMask(page); else renderLoading();
    const id = A.qs('id');
    const [res, cats] = await Promise.all([
      id ? A.api.fetchProduct(id) : Promise.resolve({ code: 1, message: '商品不存在' }),
      categories.length ? Promise.resolve(null) : A.api.fetchCategories()
    ]);
    if (cats && cats.code === 0) categories = cats.data || [];
    done();
    if (res.code !== 0 || !res.data || !res.data.product) { renderMissing(); return; }
    data = res.data;
    if (!data.product.skus.some(s => s.id === activeSkuId)) activeSkuId = data.product.skus[0] ? data.product.skus[0].id : '';
    render();
  }

  load();
})();
