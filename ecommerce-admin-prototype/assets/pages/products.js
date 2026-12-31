/* products.js —— 商品管理：筛选（关键字/分类/状态/排序）、批量上架/下架/删除、行内上下架切换、新增/编辑、删除 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const ALERT_QTY = 50;
  const SORTS = ['sales', 'price', 'stock'];
  const SORT_DIR = { sales: 'desc', price: 'desc', stock: 'asc' };
  const qs = (name, allowed) => { const v = A.qs(name); return allowed && !allowed.includes(v) ? '' : (v || ''); };
  const state = {
    page: 1, pageSize: 10,
    keyword: qs('keyword'), categoryId: qs('category'), status: qs('status', ['on', 'off', 'out']), sort: qs('sort', SORTS),
    list: [], total: 0, selected: [], categories: []
  };

  /* ---------- 工具 ---------- */
  const summary = () => { const all = A.db.products; return { total: all.length, alert: all.filter(p => p.stock <= ALERT_QTY).length }; };
  const isSoldOut = p => !p || p.status === 'out' || p.stock <= 0;
  const findProduct = id => state.list.find(p => p.id === Number(id));
  const isInteger = v => v === '' || Number.isInteger(Number(v));
  function categoryOptions() {
    const opts = [];
    state.categories.forEach(c => { opts.push({ value: c.id, label: c.name }); (c.children || []).forEach(s => opts.push({ value: s.id, label: '\u3000\u3000\u2014 ' + s.name })); });
    return opts;
  }
  function findCategory(id) {
    for (const c of state.categories) {
      if (c.id === id) return { parent: c, child: null };
      for (const s of c.children || []) if (s.id === id) return { parent: c, child: s };
    }
    return { parent: null, child: null };
  }

  /* ---------- 渲染 ---------- */
  function renderShell() {
    page.innerHTML = `
      <div id="pr-ph" class="reveal d1"></div>
      <div class="toolbar-card reveal d2">
        <div class="toolbar">
          <div class="toolbar-item"><label class="input-wrap">${A.icon('search', 14)}<input class="input" id="pr-keyword" placeholder="商品名称 / 商品编号" value="${A.esc(state.keyword)}"></label></div>
          <div class="toolbar-item"><select class="select" id="pr-category" aria-label="商品分类"></select></div>
          <div class="toolbar-item"><select class="select w-sm" id="pr-status" aria-label="商品状态">
            <option value="">全部状态</option>
            ${Object.keys(A.db.dict.productStatus).map(k => `<option value="${k}"${state.status === k ? ' selected' : ''}>${A.db.dict.productStatus[k]}</option>`).join('')}
          </select></div>
          <button class="btn btn-primary" data-act="search">${A.icon('search', 14)}查询</button>
          <button class="btn" data-act="reset">重置</button>
        </div>
      </div>
      <div class="table-card reveal d3">
        <div id="pr-table"></div>
        <div class="table-footer"><span class="text-sub fs-12" id="pr-selinfo"></span><div id="pr-pager"></div></div>
      </div>`;
    fillCategorySelect();
    renderHeader();
  }
  function fillCategorySelect() {
    const sel = A.$('#pr-category'); if (!sel) return;
    sel.innerHTML = '<option value="">全部分类</option>' + categoryOptions().map(o => `<option value="${A.esc(o.value)}"${state.categoryId === o.value ? ' selected' : ''}>${A.esc(o.label)}</option>`).join('');
  }
  function renderHeader() {
    const s = summary(); const has = state.selected.length > 0; const dis = has ? '' : ' disabled';
    A.$('#pr-ph').innerHTML = A.pageHeader('商品管理', `共 <b class="num">${A.fmt.num(s.total)}</b> 件商品，${s.alert ? `<b class="num text-danger">${s.alert}</b>` : '0'} 件库存预警`, `
      <button class="btn" data-act="batch-on"${dis}>${A.icon('arrow-up', 14)}批量上架</button>
      <button class="btn" data-act="batch-off"${dis}>${A.icon('arrow-down', 14)}批量下架</button>
      <button class="btn btn-default${has ? ' btn-danger-outline' : ''}" data-act="batch-del"${dis}>${A.icon('trash-2', 14)}批量删除</button>
      <button class="btn btn-primary" data-act="add">${A.icon('plus', 14)}新增商品</button>`);
  }
  function tableOpts(extra) {
    return Object.assign({
      columns: [
        { title: '商品', render: p => `<div class="cell-flex"><a href="product-detail.html?id=${p.id}" title="查看商品详情">${A.thumb(p.cover)}</a><div style="min-width:0"><div class="cell-ellipsis" style="max-width:240px"><a class="strong" style="color:var(--text)" href="product-detail.html?id=${p.id}">${A.esc(p.name)}</a></div><div class="row-sub num">${A.esc(p.sn)}</div></div></div>` },
        { title: '分类', render: p => p.categoryName ? `${A.esc(p.categoryName)}${p.subCategoryName ? `<span class="text-ter"> / ${A.esc(p.subCategoryName)}</span>` : ''}` : '<span class="text-ter">未分类</span>' },
        { title: '价格', key: 'price', align: 'right', sortable: true, render: p => `<span class="num">${A.fmt.money(p.price)}</span>` },
        { title: '库存', key: 'stock', align: 'right', sortable: true, render: p => `<span class="num${p.stock <= ALERT_QTY ? ' text-danger' : ''}">${A.fmt.num(p.stock)}</span>${p.stock <= ALERT_QTY ? ' ' + A.tag('red', '预警') : ''}` },
        { title: '销量', key: 'sales', align: 'right', sortable: true, render: p => `<span class="num">${A.fmt.num(p.sales)}</span>` },
        { title: '状态', render: p => `<div class="cell-flex">${A.productTag(p.status)}<label class="switch" title="${p.status === 'out' ? '已售罄，补充库存后可上架' : '切换上下架'}"><input type="checkbox" data-toggle-status data-id="${p.id}"${p.status === 'on' ? ' checked' : ''}${p.status === 'out' ? ' disabled' : ''}><span class="track"></span></label></div>` },
        { title: '创建时间', render: p => `<span class="text-ter num">${A.fmt.day(p.createdAt)}</span>` },
        { title: '操作', render: p => `<div class="cell-actions"><button class="btn btn-link" data-act="edit" data-id="${p.id}">编辑</button><span class="cell-divider">|</span><a class="btn btn-link" href="product-detail.html?id=${p.id}">详情</a><span class="cell-divider">|</span><button class="btn btn-link" data-act="del" data-id="${p.id}"><span class="text-danger">删除</span></button></div>` }
      ],
      rows: state.list, rowKey: 'id', selectable: true, selected: state.selected,
      onSelect: keys => {
        /* A.table 会把表格内任意 checkbox 的 change 当作行选择事件（含行内上下架 switch，并混入无效 key）：
           只接受当前页存在的商品 id；若选择集未变化则不重渲染，避免打断行内 switch 的 change 冒泡 */
        const next = keys.filter(k => state.list.some(p => p.id === k));
        if (next.length === state.selected.length && next.every(k => state.selected.includes(k))) return;
        state.selected = next; renderTable(); renderHeader();
      },
      onSort: key => { state.sort = state.sort === key ? '' : key; state.page = 1; state.selected = []; load(); },
      sortKey: state.sort, sortDir: SORT_DIR[state.sort] || '',
      emptyText: '暂无匹配商品，试试调整筛选条件', emptyIcon: 'package'
    }, extra || {});
  }
  function renderTable(opts) {
    A.table(A.$('#pr-table'), tableOpts(opts));
    const info = A.$('#pr-selinfo');
    info.innerHTML = state.selected.length ? `已选择 <b class="num">${state.selected.length}</b> 项` : '';
  }
  function renderPager() {
    A.pagination(A.$('#pr-pager'), { total: state.total, page: state.page, pageSize: state.pageSize, onChange: (p, ps) => { state.page = p; state.pageSize = ps; state.selected = []; load(); } });
  }

  /* ---------- 数据 ---------- */
  async function load(first) {
    const tbl = A.$('#pr-table');
    if (first) tbl.innerHTML = A.skeleton(6, { widths: [80, 60, 40, 70, 50, 60] });
    else renderTable({ loading: true });
    const [res, cats] = await Promise.all([
      A.api.fetchProducts({ page: state.page, pageSize: state.pageSize, keyword: state.keyword, categoryId: state.categoryId, status: state.status, sort: state.sort }),
      state.categories.length ? Promise.resolve(null) : A.api.fetchCategories()
    ]);
    if (cats) { if (cats.code === 0) { state.categories = cats.data || []; fillCategorySelect(); } else A.toast.error(cats.message); }
    if (res.code !== 0) { A.toast.error(res.message); tbl.innerHTML = ''; return; }
    if (!res.data.list.length && res.data.total > 0 && state.page > 1) { state.page = Math.ceil(res.data.total / state.pageSize); return load(); }
    state.list = res.data.list; state.total = res.data.total;
    state.selected = state.selected.filter(id => state.list.some(p => p.id === id));
    renderTable(); renderPager(); renderHeader();
  }
  function readFilters() {
    state.keyword = A.$('#pr-keyword').value.trim();
    state.categoryId = A.$('#pr-category').value;
    state.status = A.$('#pr-status').value;
  }

  /* ---------- 新增 / 编辑 ---------- */
  function openForm(product) {
    const isNew = !product;
    const statusOptions = [{ value: 'on', label: '上架' }, { value: 'off', label: '下架' }];
    if (!isNew && product.status === 'out') statusOptions.push({ value: 'out', label: '已售罄' });
    const firstSku = !isNew && product.skus[0] ? product.skus[0] : null;
    const values = isNew
      ? { status: 'on', spec: '默认规格', weight: 500 }
      : { name: product.name, categoryId: product.categoryId, price: product.price, stock: product.stock, spec: firstSku ? firstSku.spec : '', weight: product.weight, status: product.status, description: product.description || '' };
    A.formModal({
      title: isNew ? '新增商品' : '编辑商品', width: 640, grid: true, okText: isNew ? '创建商品' : '保存修改',
      fields: [
        { name: 'name', label: '商品名称', required: true, placeholder: '请输入商品名称' },
        { name: 'categoryId', label: '商品分类', type: 'select', required: true, placeholder: '请选择分类', options: categoryOptions() },
        { name: 'price', label: '售价（元）', type: 'number', required: true, min: 0.01, step: 0.01, placeholder: '0.00' },
        { name: 'stock', label: '库存（件）', type: 'number', required: true, min: 0, placeholder: '0', validator: v => isInteger(v) || '库存必须为非负整数' },
        { name: 'spec', label: '默认规格', placeholder: '默认规格', tip: isNew ? '新增时据此生成首个 SKU，如「白色 / 标准版」' : '修改后同步更新首个 SKU 的规格名称与价格' },
        { name: 'weight', label: '重量（克）', type: 'number', min: 0, placeholder: '如 500' },
        { name: 'status', label: '上架状态', type: 'radio', options: statusOptions, validator: (v, all) => v === 'on' && all.stock !== '' && !(Number(all.stock) > 0) ? '库存为 0 的商品不能设为上架' : true },
        { name: 'description', label: '商品描述', type: 'textarea', full: true, rows: 3, placeholder: '请填写商品卖点、材质、规格参数等信息' }
      ],
      values,
      onOk: async v => {
        const cat = findCategory(v.categoryId);
        const payload = {
          name: v.name, categoryId: v.categoryId, categoryName: cat.parent ? cat.parent.name : '', subCategoryName: cat.child ? cat.child.name : '',
          price: v.price, stock: v.stock, weight: v.weight, status: v.status, spec: v.spec || '默认规格', description: v.description
        };
        if (!isNew) { payload.id = product.id; payload.skus = product.skus.map((s, i) => i === 0 ? Object.assign({}, s, { spec: payload.spec, price: Number(v.price) }) : s); }
        const res = await A.api.saveProduct(payload);
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(isNew ? `商品「${v.name}」创建成功` : `商品「${v.name}」修改已保存`);
        state.selected = []; load();
      }
    });
  }

  /* ---------- 删除 ---------- */
  async function removeProducts(ids, label) {
    const yes = await A.confirm({
      title: ids.length > 1 ? `确认删除选中的 ${ids.length} 件商品？` : '确认删除该商品？',
      content: ids.length > 1 ? `将删除：${A.esc(label)}。删除后不可恢复，历史订单记录不受影响。` : `商品「${A.esc(label)}」删除后不可恢复，历史订单记录不受影响。`,
      okText: '删除'
    });
    if (!yes) return;
    const res = await A.api.deleteProducts(ids);
    if (res.code !== 0) { A.toast.error(res.message); return; }
    A.toast.success(`已删除 ${res.data.deleted} 件商品`);
    state.selected = []; load();
  }

  /* ---------- 事件 ---------- */
  A.delegate(page, '[data-act]', 'click', async (e, el) => {
    const act = el.dataset.act;
    if (act === 'search') { readFilters(); state.page = 1; state.selected = []; load(); }
    else if (act === 'reset') {
      state.keyword = ''; state.categoryId = ''; state.status = ''; state.sort = ''; state.page = 1; state.selected = [];
      A.$('#pr-keyword').value = ''; A.$('#pr-category').value = ''; A.$('#pr-status').value = '';
      load();
    }
    else if (act === 'add') openForm(null);
    else if (act === 'edit') { const p = findProduct(el.dataset.id); if (p) openForm(p); }
    else if (act === 'del') { const p = findProduct(el.dataset.id); if (p) removeProducts([p.id], p.name); }
    else if (act === 'batch-on' || act === 'batch-off') {
      const want = act === 'batch-on' ? 'on' : 'off';
      const ids = state.selected.slice();
      const blocked = want === 'on' ? ids.filter(id => isSoldOut(findProduct(id))) : [];
      const targets = ids.filter(id => !blocked.includes(id));
      if (blocked.length) A.toast.warning(`已跳过 ${blocked.length} 件已售罄商品，请先补充库存后再上架`);
      if (!targets.length) return;
      const results = await Promise.all(targets.map(id => A.api.updateProductStatus(id, want)));
      const n = results.filter(r => r.code === 0).length;
      if (!n) { A.toast.error(results[0].message || '操作失败'); return; }
      A.toast.success(`已${want === 'on' ? '上架' : '下架'} ${n} 件商品`);
      state.selected = []; load();
    }
    else if (act === 'batch-del') {
      const items = state.selected.map(id => findProduct(id)).filter(Boolean);
      removeProducts(items.map(p => p.id), items.map(p => p.name).join('、'));
    }
  });
  A.delegate(page, '#pr-keyword', 'keydown', e => { if (e.key === 'Enter') { readFilters(); state.page = 1; state.selected = []; load(); } });
  A.delegate(page, 'input[data-toggle-status]', 'change', async e => {
    const cb = e.target; const p = findProduct(cb.dataset.id); if (!p) return;
    const want = cb.checked ? 'on' : 'off';
    if (want === 'on' && isSoldOut(p)) { cb.checked = false; A.toast.warning(`「${p.name}」已售罄，请先补充库存后再上架`); return; }
    cb.disabled = true;
    const res = await A.api.updateProductStatus(p.id, want);
    if (res.code !== 0) { cb.disabled = false; A.toast.error(res.message); return; }
    A.toast.success(`「${p.name}」已${want === 'on' ? '上架' : '下架'}`);
    load();
  });

  renderShell();
  load(true);
})();
