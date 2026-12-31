/* categories.js —— 分类管理：分类树（展开/收起/选中过滤）、分类列表（启用切换/编辑/新增子分类/删除）、新增与编辑弹窗 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const ICONS = [['smartphone', '手机数码'], ['monitor', '电脑显示器'], ['tablet', '平板设备'], ['zap', '智能设备'], ['archive', '收纳整理'], ['coffee', '厨房餐饮'], ['layers', '灯具照明'], ['shopping-bag', '服饰箱包'], ['user', '个人护理'], ['gift', '礼品节日'], ['star', '美妆个护'], ['inbox', '母婴用品'], ['package', '商品包裹'], ['tag', '通用标签'], ['store', '门店频道'], ['image', '图片素材'], ['rocket', '旅行户外'], ['globe', '全球直购'], ['credit-card', '金融礼品'], ['wallet', '钱包卡包'], ['truck', '物流运输'], ['bell', '通知提醒'], ['settings', '系统设置'], ['folder', '文件夹'], ['clipboard-list', '清单文档'], ['pie-chart', '数据图表'], ['trending-up', '增长趋势'], ['message-square', '消息通讯'], ['mail', '邮箱'], ['phone', '电话'], ['map-pin', '本地生活'], ['calendar', '日历节日'], ['clock', '钟表计时'], ['history', '历史回顾'], ['shield-check', '安全认证'], ['award', '荣誉勋章'], ['ticket', '票券卡'], ['percent', '折扣优惠'], ['send', '寄件配送'], ['file-text', '文档笔记']];
  const state = { tree: [], active: '', keyword: '', status: '', collapsed: [] };

  /* ---------- 工具 ---------- */
  const flat = () => {
    const rows = [];
    state.tree.forEach(c => {
      rows.push(Object.assign({}, c, { level: 1, parentId: '', parentName: '' }));
      (c.children || []).forEach(s => rows.push(Object.assign({}, s, { level: 2, parentId: c.id, parentName: c.name })));
    });
    return rows;
  };
  const findNode = id => flat().find(n => n.id === id);
  const activeNode = () => (state.active ? findNode(state.active) : null);
  const defaultParentId = () => { const n = activeNode(); return !n ? '' : n.level === 1 ? n.id : n.parentId; };
  const productCount = n => A.db.products.filter(p => n.level === 1 ? String(p.categoryId || '').startsWith(n.id + '-') : p.categoryId === n.id).length;
  const isInteger = v => v === '' || Number.isInteger(Number(v));
  function filteredRows() {
    let rows = flat();
    if (state.active) {
      const n = findNode(state.active);
      rows = n && n.level === 1 ? rows.filter(r => r.id === n.id || r.parentId === n.id) : rows.filter(r => r.id === state.active);
    }
    if (state.keyword) rows = rows.filter(r => r.name.toLowerCase().includes(state.keyword.toLowerCase()));
    if (state.status) rows = rows.filter(r => String(r.status) === state.status);
    return rows;
  }

  /* ---------- 渲染 ---------- */
  function renderLoading() {
    page.innerHTML = `<div class="reveal d1">${A.pageHeader('分类管理', '正在加载分类数据…', '')}</div>
      <div class="grid-1-3"><div class="card"><div class="card-body">${A.skeleton(5, { widths: [60, 80, 50, 70, 40] })}</div></div><div class="card"><div class="card-body">${A.skeleton(6, { widths: [80, 60, 40, 70, 50, 60] })}</div></div></div>`;
  }
  function treeHtml() {
    const all = flat();
    return `<div class="tree-row${state.active === '' ? ' active' : ''}" data-node=""><span style="width:16px"></span>${A.icon('layers', 14)}<span>全部分类</span><span class="tree-count">${all.length}</span></div>` + state.tree.map(c => `
      <div class="tree-node${state.collapsed.includes(c.id) ? ' collapsed' : ''}" data-node="${c.id}">
        <div class="tree-row${state.active === c.id ? ' active' : ''}" data-node="${c.id}"><span class="tree-toggle" data-toggle="${c.id}">${A.icon('chevron-down', 12)}</span>${A.icon(c.icon, 14)}<span>${A.esc(c.name)}</span><span class="tree-count">${productCount(Object.assign({ level: 1 }, c))}</span></div>
        <div class="tree-children">${(c.children || []).map(s => `<div class="tree-row${state.active === s.id ? ' active' : ''}" data-node="${s.id}"><span style="width:16px"></span>${A.icon(s.icon, 14)}<span>${A.esc(s.name)}</span><span class="tree-count">${productCount(Object.assign({ level: 2 }, s))}</span></div>`).join('')}</div>
      </div>`).join('');
  }
  function render() {
    const rows = flat(); const n1 = rows.filter(r => r.level === 1).length;
    const act = activeNode(); const childMode = !!(act && act.level === 1);
    page.innerHTML = `
      <div class="reveal d1">${A.pageHeader('分类管理', `共 ${n1} 个一级分类、${rows.length - n1} 个二级分类${act ? `，当前浏览「${A.esc(act.name)}」` : ''}`, '')}</div>
      <div class="grid-1-3">
        <div class="card reveal d2"><div class="card-head"><div class="card-title">${A.icon('tag')}商品分类</div><div class="card-extra"><button class="btn btn-sm btn-primary" data-act="add-root">${A.icon('plus', 12)}新增一级分类</button></div></div>
          <div class="card-body tight"><div class="tree" id="ct-tree">${treeHtml()}</div></div></div>
        <div class="table-card reveal d3">
          <div class="toolbar">
            <label class="input-wrap">${A.icon('search', 14)}<input class="input" id="ct-keyword" placeholder="分类名称" value="${A.esc(state.keyword)}"></label>
            <select class="select w-sm" id="ct-status" aria-label="分类状态"><option value="">全部状态</option><option value="1"${state.status === '1' ? ' selected' : ''}>启用</option><option value="0"${state.status === '0' ? ' selected' : ''}>停用</option></select>
            <button class="btn btn-primary" data-act="search">${A.icon('search', 14)}查询</button>
            <button class="btn" data-act="reset">重置</button>
            <span class="spacer"></span>
            <button class="btn" data-act="add">${A.icon('plus', 14)}${childMode ? '新增子分类' : '新增分类'}</button>
          </div>
          <div id="ct-table"></div>
        </div>
      </div>`;
    renderTable();
  }
  function renderTable() {
    A.table(A.$('#ct-table'), {
      columns: [
        { title: '分类名称', render: r => `<div class="cell-flex"${r.level === 2 ? ' style="padding-left:24px"' : ''}>${A.icon(r.icon, 16)}<span class="${r.status === 1 ? 'strong' : 'text-ter'}">${A.esc(r.name)}</span>${r.status === 0 ? A.tag('gray', '已停用') : ''}</div>` },
        { title: '类型', render: r => r.level === 1 ? A.tag('blue', '一级分类') : A.tag('gray', '二级分类') },
        { title: '上级分类', render: r => r.level === 1 ? '<span class="text-ter">—</span>' : A.esc(r.parentName) },
        { title: '排序', align: 'right', render: r => `<span class="num">${A.fmt.num(r.sort)}</span>` },
        { title: '商品数', align: 'right', render: r => `<a class="num" href="products.html?category=${encodeURIComponent(r.id)}" title="查看该分类下的商品">${A.fmt.num(productCount(r))}</a>` },
        { title: '状态', render: r => `<label class="switch" title="启用 / 停用分类"><input type="checkbox" data-ct-toggle data-id="${r.id}"${r.status === 1 ? ' checked' : ''}><span class="track"></span></label>` },
        { title: '操作', render: r => `<div class="cell-actions"><button class="btn btn-link" data-act="edit" data-id="${r.id}">编辑</button>${r.level === 1 ? `<span class="cell-divider">|</span><button class="btn btn-link" data-act="add-child" data-id="${r.id}">新增子分类</button>` : ''}<span class="cell-divider">|</span><button class="btn btn-link" data-act="del" data-id="${r.id}"><span class="text-danger">删除</span></button></div>` }
      ],
      rows: filteredRows(), rowKey: 'id', emptyText: '暂无匹配分类，试试调整筛选条件', emptyIcon: 'tag'
    });
  }
  function applyFilter() {
    state.keyword = A.$('#ct-keyword').value.trim();
    state.status = A.$('#ct-status').value;
    renderTable();
  }

  /* ---------- 新增 / 编辑 ---------- */
  function openForm(mode, target) {
    const isEdit = mode === 'edit';
    const node = isEdit ? target : null;
    const parentId = mode === 'child' ? target : '';
    const parent = parentId ? findNode(parentId) : null;
    const parentOptions = state.tree.map(c => ({ value: c.id, label: c.name }));
    const values = isEdit
      ? { name: node.name, parentId: node.level === 2 ? node.parentId : '', icon: node.icon, sort: node.sort, status: node.status === 1 }
      : { parentId, icon: parent ? parent.icon : 'tag', sort: parent ? (parent.children || []).length + 1 : state.tree.length + 1, status: true };
    const title = isEdit ? `编辑分类 · ${A.esc(node.name)}` : mode === 'child' ? `新增子分类 · ${A.esc(parent ? parent.name : '')}` : '新增一级分类';
    const m = A.formModal({
      title, width: 560, okText: isEdit ? '保存' : '创建',
      fields: [
        { name: 'name', label: '分类名称', required: true, placeholder: '请输入分类名称' },
        { name: 'parentId', label: '上级分类', type: 'select', placeholder: '无（作为一级分类）', options: parentOptions, disabled: isEdit, tip: isEdit ? '分类层级创建后不可变更' : '不选择上级分类则创建为一级分类' },
        { name: 'icon', label: '分类图标', type: 'select', options: ICONS.map(i => ({ value: i[0], label: i[1] })) },
        { name: 'sort', label: '排序', type: 'number', required: true, min: 0, validator: v => isInteger(v) || '排序必须为非负整数', tip: '数值越小越靠前' },
        { name: 'status', label: '启用状态', type: 'switch', hint: '停用后前台不再展示该分类' }
      ],
      values,
      extraHtml: `<div class="flex items-center gap-8" id="ct-preview" style="margin-bottom:16px;padding:12px 16px;background:var(--surface-3);border-radius:var(--radius-lg)"></div>`,
      onOk: async v => {
        const payload = { name: v.name, parentId: isEdit ? (node.level === 2 ? node.parentId : '') : v.parentId, icon: v.icon, sort: Number(v.sort), status: v.status ? 1 : 0 };
        if (isEdit) payload.id = node.id;
        const res = await A.api.saveCategory(payload);
        if (res.code !== 0) { A.toast.error(res.message); return false; }
        A.toast.success(isEdit ? `分类「${v.name}」修改已保存` : `分类「${v.name}」创建成功`);
        await load();
      }
    });
    const form = A.$('form', m.body);
    const preview = () => {
      const name = form.querySelector('[name="name"]').value.trim(); const icon = form.querySelector('[name="icon"]').value;
      A.$('#ct-preview', m.body).innerHTML = `<span style="color:var(--primary)">${A.icon(icon, 20)}</span><span class="text-sub">${A.esc(name || '分类名称预览')}</span>`;
    };
    form.addEventListener('input', e => { if (e.target.name === 'name') preview(); });
    form.addEventListener('change', e => { if (e.target.name === 'icon') preview(); });
    preview();
  }
  async function removeNode(n) {
    if (n.level === 1 && (n.children || []).length) { A.toast.warning(`「${n.name}」下还有 ${n.children.length} 个子分类，请先删除子分类`); return; }
    const yes = await A.confirm({ title: '确认删除该分类？', content: `删除「${A.esc(n.name)}」后不可恢复，该分类下的商品不会被删除，但需要重新归类。`, okText: '删除' });
    if (!yes) return;
    const res = await A.api.deleteCategory(n.id);
    if (res.code !== 0) { A.toast.error(res.message); return; }
    if (state.active === n.id) state.active = '';
    A.toast.success(`分类「${n.name}」已删除`);
    await load();
  }

  /* ---------- 事件 ---------- */
  A.delegate(page, '[data-toggle]', 'click', e => {
    e.stopPropagation();
    const id = e.target.closest('[data-toggle]').dataset.toggle;
    state.collapsed = state.collapsed.includes(id) ? state.collapsed.filter(x => x !== id) : state.collapsed.concat(id);
    A.$('#ct-tree').innerHTML = treeHtml();
  });
  A.delegate(page, '.tree-row', 'click', (e, el) => {
    if (e.target.closest('[data-toggle]')) return;
    state.active = el.dataset.node || '';
    if (state.active) state.collapsed = state.collapsed.filter(x => x !== state.active);
    render();
  });
  A.delegate(page, '[data-act]', 'click', async (e, el) => {
    const act = el.dataset.act; const id = el.dataset.id;
    if (act === 'search') applyFilter();
    else if (act === 'reset') { state.keyword = ''; state.status = ''; A.$('#ct-keyword').value = ''; A.$('#ct-status').value = ''; renderTable(); }
    else if (act === 'add-root') openForm('root');
    else if (act === 'add') { const pid = defaultParentId(); pid ? openForm('child', pid) : openForm('root'); }
    else if (act === 'add-child') openForm('child', id);
    else if (act === 'edit') { const n = findNode(id); if (n) openForm('edit', n); }
    else if (act === 'del') { const n = findNode(id); if (n) await removeNode(n); }
  });
  A.delegate(page, '#ct-keyword', 'keydown', e => { if (e.key === 'Enter') applyFilter(); });
  A.delegate(page, 'input[data-ct-toggle]', 'change', async e => {
    const cb = e.target; const n = findNode(cb.dataset.id); if (!n) return;
    cb.disabled = true;
    const res = await A.api.toggleCategory(n.id, cb.checked);
    if (res.code !== 0) { cb.checked = !cb.checked; cb.disabled = false; A.toast.error(res.message); return; }
    A.toast.success(`分类「${n.name}」已${cb.checked ? '启用' : '停用'}`);
    await load();
  });

  async function load() {
    const res = await A.api.fetchCategories();
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.tree = res.data || [];
    if (state.active && !findNode(state.active)) state.active = '';
    render();
  }

  renderLoading();
  load();
})();
