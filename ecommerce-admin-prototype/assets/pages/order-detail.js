/* order-detail.js —— 订单详情：状态步骤条、商品明细与金额汇总、订单/收货信息、物流轨迹、备注、打印、发货/关闭 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const dict = A.db.dict;
  const STEP_INDEX = { pending_pay: 1, pending_ship: 2, shipped: 3, completed: 4 };
  const state = { order: null, painted: false };
  const rv = n => state.painted ? '' : `reveal d${n}`;
  const companies = () => { const enabled = A.db.logisticsCompanies.filter(c => c.enabled !== false); return (enabled.length ? enabled : A.db.logisticsCompanies).map(c => ({ value: c.name, label: c.name })); };

  /* ---------- 渲染 ---------- */
  function renderSkeleton() {
    page.innerHTML = `
      <div class="page-header"><div><h1>订单详情</h1><div class="desc">数据加载中…</div></div></div>
      <div class="card"><div class="card-body">${A.skeleton(2, { widths: [100] })}</div></div>
      <div class="grid-2-1 mt-16">
        <div class="card"><div class="card-body">${A.skeleton(5)}</div></div>
        <div class="card"><div class="card-body">${A.skeleton(4)}</div></div>
      </div>`;
  }

  function renderNotFound() {
    page.innerHTML = `<div class="card reveal d1">${A.empty('订单不存在', { icon: 'alert-circle', desc: '该订单可能已被删除，或链接参数有误', action: '<a class="btn" href="orders.html">返回订单列表</a>' })}</div>`;
  }

  function render() {
    const o = state.order;
    const step = STEP_INDEX[o.status];
    const qty = o.items.reduce((s, it) => s + it.qty, 0);
    const payMethod = dict.payMethod[o.payMethod] || '-';
    page.innerHTML = `
      <div class="page-header ${rv(1)}">
        <div>
          <div class="flex items-center gap-8">
            <a class="btn btn-link" href="orders.html" style="padding:0;margin-right:4px">${A.icon('arrow-left', 14)}返回</a>
            <h1 class="num">${o.id}</h1>
            <span class="cell-link" id="btn-copy-id" role="button" title="复制订单号">${A.icon('copy', 14)}</span>
            ${A.orderTag(o.status)}
          </div>
          <div class="desc">下单时间 ${A.fmt.date(o.createdAt)} · 支付方式 ${A.esc(payMethod)} · 支付时间 ${o.payTime ? A.fmt.date(o.payTime) : '未支付'}</div>
        </div>
        <div class="actions">
          <button class="btn" id="btn-print">${A.icon('printer', 14)}打印订单</button>
          <button class="btn" id="btn-remark">${A.icon('message-square', 14)}添加备注</button>
          ${o.status === 'pending_ship' ? `<button class="btn btn-primary" id="btn-ship">${A.icon('truck', 14)}发货</button>` : ''}
          ${o.status === 'pending_pay' ? `<button class="btn btn-default btn-danger-outline" id="btn-close">${A.icon('x-circle', 14)}关闭订单</button>` : ''}
        </div>
      </div>
      ${o.status === 'closed' ? `<div class="alert-bar warning ${rv(2)}">${A.icon('alert-triangle', 16)}<span>该订单已关闭</span></div>` : ''}
      ${step !== undefined ? `<div class="card ${rv(2)}"><div class="card-body">${A.steps(step, ['提交订单', '付款', '发货', '完成'])}</div></div>` : ''}
      <div class="grid-2-1 mt-16">
        <div class="card ${rv(3)}">
          <div class="card-head"><div class="card-title">${A.icon('package')}商品明细</div><div class="card-extra"><span class="text-ter fs-12">共 ${qty} 件</span></div></div>
          <div id="items-table"></div>
          <div class="card-body" style="padding-top:8px">
            <div class="flex justify-end">
              <div style="width:300px">
                <div class="flex justify-between" style="padding:4px 0"><span class="text-sub">商品金额</span><span class="num">${A.fmt.money(o.amount)}</span></div>
                <div class="flex justify-between" style="padding:4px 0"><span class="text-sub">优惠</span><span class="num ${o.discount ? 'text-success' : ''}">- ${A.fmt.money(o.discount)}</span></div>
                <div class="flex justify-between" style="padding:4px 0"><span class="text-sub">运费</span><span class="num">${A.fmt.money(o.freight)}</span></div>
                <div class="divider"></div>
                <div class="flex justify-between"><span class="strong">实付金额</span><span class="num strong fs-20">${A.fmt.money(o.payAmount)}</span></div>
              </div>
            </div>
            <div class="divider"></div>
            <div class="flex gap-8"><span class="text-sub" style="flex:none">订单备注</span><div class="flex-1">${o.remark ? A.esc(o.remark) : '<span class="text-ter">暂无备注</span>'}<button class="btn btn-link btn-sm" id="btn-remark-2" style="margin-left:8px">${o.remark ? '编辑' : '添加'}</button></div></div>
          </div>
        </div>
        <div>
          <div class="card ${rv(3)}">
            <div class="card-head"><div class="card-title">${A.icon('file-text')}订单信息</div></div>
            <div class="card-body">${A.desc([
              { label: '订单号', value: o.id },
              { label: '下单时间', value: A.fmt.date(o.createdAt) },
              { label: '支付方式', value: payMethod },
              { label: '支付时间', value: o.payTime ? A.fmt.date(o.payTime) : '未支付' },
              { label: '发票', value: o.invoice ? `${o.invoice.type} · ${o.invoice.title}` : '不开发票' }
            ])}</div>
          </div>
          <div class="card ${rv(4)}">
            <div class="card-head"><div class="card-title">${A.icon('map-pin')}收货信息</div><div class="card-extra"><button class="btn btn-sm" id="btn-copy-addr">${A.icon('copy', 12)}复制地址</button></div></div>
            <div class="card-body">${A.desc([
              { label: '收货人', value: o.address.name },
              { label: '电话', value: A.fmt.phone(o.address.phone) },
              { label: '地址', html: true, value: A.esc(o.address.full) }
            ], { cols: 1 })}</div>
          </div>
        </div>
      </div>
      <div class="card mt-16 ${rv(4)}">
        <div class="card-head"><div class="card-title">${A.icon('truck')}物流信息</div>${o.logistics ? `<div class="card-extra"><span class="text-sub">${A.esc(o.logistics.company)}</span><span class="num strong">${A.esc(o.logistics.no)}</span></div>` : ''}</div>
        <div class="card-body">${o.logistics ? A.timeline(o.logistics.traces) : A.empty('暂无物流信息，等待商家发货', { small: true, icon: 'truck' })}</div>
      </div>`;
    A.table(A.$('#items-table'), {
      columns: [
        { title: '商品', render: it => `<div class="cell-flex">${A.thumb(it.image)}<div style="min-width:0"><div>${A.esc(it.name)}</div><div class="row-sub">${A.esc(it.spec)}</div></div></div>` },
        { title: '单价', align: 'right', render: it => `<span class="num">${A.fmt.money(it.price)}</span>` },
        { title: '数量', align: 'right', render: it => `<span class="num">× ${it.qty}</span>` },
        { title: '小计', align: 'right', render: it => `<span class="num strong">${A.fmt.money(it.price * it.qty)}</span>` }
      ],
      rows: o.items, rowKey: 'productId'
    });
    state.painted = true;
    bind();
  }

  /* ---------- 交互 ---------- */
  function copyText(text, msg) {
    const done = () => A.toast.success(msg);
    const fallback = () => {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { A.toast.error('复制失败，请手动复制'); }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }

  function openRemarkModal() {
    const o = state.order;
    A.formModal({
      title: '订单备注', width: 520, okText: '保存备注',
      extraHtml: `<div class="text-sub mb-16">订单号 <span class="num strong">${o.id}</span>，备注仅商家可见，不会展示给会员。</div>`,
      fields: [{ name: 'remark', label: '备注内容', type: 'textarea', rows: 4, placeholder: '如：发顺丰、勿放快递柜、发票要求等' }],
      values: { remark: o.remark || '' },
      onOk: async v => {
        const r = await A.api.updateOrderRemark(o.id, v.remark);
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success(v.remark ? '备注已保存' : '备注已清除'); load();
      }
    });
  }

  function openShipModal() {
    const o = state.order;
    A.formModal({
      title: '订单发货', width: 520, okText: '确认发货',
      extraHtml: `<div class="alert-bar" style="margin-bottom:20px">${A.icon('info', 16)}<span>收货人 ${A.esc(o.address.name)}，${A.esc(o.address.full)}</span></div>`,
      fields: [
        { name: 'company', label: '物流公司', type: 'select', required: true, options: companies() },
        { name: 'no', label: '运单号', required: true, placeholder: '请输入物流运单号', validator: v => /^[A-Za-z0-9]{10,}$/.test(v) ? true : '运单号至少 10 位数字或字母' }
      ],
      values: { company: companies()[0].value },
      onOk: async v => {
        const r = await A.api.shipOrder(o.id, { company: v.company, no: v.no });
        if (r.code !== 0) { A.toast.error(r.message); return false; }
        A.toast.success('发货成功，物流信息已更新'); load();
      }
    });
  }

  async function closeOrder() {
    const o = state.order;
    const yes = await A.confirm({ title: '确认关闭该订单？', content: `订单 <b class="num">${o.id}</b> 尚未付款，关闭后订单不可恢复。`, okText: '关闭订单', okType: 'danger' });
    if (!yes) return;
    const r = await A.api.closeOrder(o.id);
    if (r.code !== 0) { A.toast.error(r.message); return; }
    A.toast.success('订单已关闭'); load();
  }

  function bind() {
    A.on('#btn-copy-id', 'click', () => copyText(state.order.id, '订单号已复制'));
    A.on('#btn-copy-addr', 'click', () => copyText(`${state.order.address.name} ${state.order.address.phone} ${state.order.address.full}`, '收货地址已复制'));
    A.on('#btn-print', 'click', () => window.print());
    A.on('#btn-remark', 'click', openRemarkModal);
    A.on('#btn-remark-2', 'click', openRemarkModal);
    A.on('#btn-ship', 'click', openShipModal);
    A.on('#btn-close', 'click', closeOrder);
  }

  async function load() {
    const id = A.qs('id');
    if (!id) { renderNotFound(); return; }
    renderSkeleton();
    const r = await A.api.fetchOrder(id);
    if (r.code !== 0) { renderNotFound(); return; }
    state.order = r.data;
    render();
  }

  load();
})();
