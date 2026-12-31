/* settings.js —— 系统设置：左侧子导航切换 基础设置 / 支付配置 / 运费模板（只读）/ 消息通知 四个面板 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { tab: 'basic', data: null };
  const TABS = [
    { key: 'basic', label: '基础设置', icon: 'store', desc: '店铺主体信息与联系方式，将展示在店铺首页与订单页面' },
    { key: 'pay', label: '支付配置', icon: 'credit-card', desc: '配置买家可用的支付方式与商户参数，保存后立即生效' },
    { key: 'freight', label: '运费模板', icon: 'truck', desc: '运费模板在物流管理中统一维护，此处仅供查看' },
    { key: 'notify', label: '消息通知', icon: 'bell', desc: '配置订单、退款、库存与物流等业务消息的提醒方式' }
  ];
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE = /^1\d{10}$/;
  const basicRules = {
    shopName: [{ required: true, message: '请输入店铺名称' }],
    contact: [{ required: true, message: '请输入联系人' }],
    phone: [{ required: true, message: '请输入联系电话' }, { pattern: PHONE, message: '手机号格式不正确，应为 1 开头的 11 位数字' }],
    email: [{ pattern: EMAIL, message: '邮箱格式不正确' }]
  };
  /* 支付配置：商户号 / AppID 仅在对应支付方式启用时必填，规则随开关动态更新 */
  const payRules = { mchId: [], appId: [] };
  const notifyRules = { stockAlertQty: [{ required: true, message: '请输入库存预警阈值' }, { min: 0, message: '预警阈值不能小于 0' }] };

  function render(skeleton) {
    if (skeleton) {
      page.innerHTML = A.pageHeader('系统设置', '店铺基础信息、支付、运费与通知配置')
        + '<div class="grid-1-3"><div class="skeleton-line skeleton-card" style="height:200px;margin:0"></div><div class="skeleton-line skeleton-card" style="height:480px;margin:0"></div></div>';
      return;
    }
    page.innerHTML = `
      ${A.pageHeader('系统设置', '店铺基础信息、支付、运费与通知配置')}
      <div class="grid-1-3">
        <div class="card reveal d1"><div class="card-body tight"><div class="sub-nav" id="sub-nav">${TABS.map(t => `<div class="sub-nav-item ${t.key === state.tab ? 'active' : ''}" data-tab="${t.key}">${A.icon(t.icon, 16)}<span>${t.label}</span></div>`).join('')}</div></div></div>
        <div class="card reveal d2" id="panel-card">
          <div class="card-head"><div><div class="card-title" id="panel-title"></div><div class="text-ter fs-12 mt-8" id="panel-desc"></div></div></div>
          <div class="card-body" id="panel"></div>
        </div>
      </div>`;
    A.delegate(A.$('#sub-nav'), '.sub-nav-item', 'click', (e, el) => switchTab(el.dataset.tab));
    renderPanel();
  }

  function switchTab(key) {
    if (state.tab === key) return;
    state.tab = key;
    A.$$('.sub-nav-item', A.$('#sub-nav')).forEach(el => el.classList.toggle('active', el.dataset.tab === key));
    renderPanel();
  }

  function renderPanel() {
    const cur = TABS.find(t => t.key === state.tab) || TABS[0];
    A.$('#panel-title').innerHTML = `${A.icon(cur.icon)}${cur.label}`;
    A.$('#panel-desc').textContent = cur.desc;
    A.$('#panel').innerHTML = PANELS[cur.key].html();
    PANELS[cur.key].bind();
  }

  /* ---------- 通用片段 ---------- */
  const fieldsHtml = (fields, values) => `<div class="form-grid-2" style="row-gap:24px">${fields.map(f => `<div class="${f.full ? 'form-grid-span' : ''}">${A.fieldHtml(f, values[f.name])}</div>`).join('')}</div>`;
  const switchItem = (name, label, desc, checked) => `<div class="form-item" style="display:flex;align-items:center;justify-content:space-between;gap:24px"><div><div>${label}</div><div class="form-explain">${desc}</div></div><label class="switch"><input type="checkbox" name="${name}" id="f_${name}" ${checked ? 'checked' : ''}><span class="track"></span></label></div>`;
  const focusError = form => { const first = A.$('.has-error input, .has-error select, .has-error textarea', form); if (first) first.focus(); };
  const clearErrors = form => A.$$('[name]', form).forEach(i => A.markError(i, ''));
  /* 保存：校验通过后按钮进入 loading（禁用 + 旋转）→ 调用接口 → 同步本地状态并提示 */
  async function submit(form, rules, section, buildPayload) {
    const r = A.validate(form, rules);
    if (!r.valid) { focusError(form); return; }
    const payload = buildPayload(r.values);
    const btn = A.$('[type="submit"]', form);
    const orig = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>保存中';
    const res = await A.api.saveSettings(section, payload);
    btn.disabled = false; btn.innerHTML = orig;
    if (res.code !== 0) { A.toast.error(res.message); return; }
    state.data[section] = Object.assign({}, state.data[section], payload);
    A.toast.success('保存成功');
  }

  /* ---------- 基础设置 ---------- */
  const BASIC_FIELDS = [
    { name: 'shopName', label: '店铺名称', required: true, placeholder: '请输入店铺名称' },
    { name: 'contact', label: '联系人', required: true, placeholder: '请输入联系人姓名' },
    { name: 'phone', label: '联系电话', required: true, placeholder: '请输入 11 位手机号' },
    { name: 'email', label: '联系邮箱', placeholder: '用于接收订单与系统通知' },
    { name: 'address', label: '店铺地址', placeholder: '请输入省市区及详细地址', full: true },
    { name: 'icp', label: '备案号', placeholder: '如 浙ICP备XXXXXXXX号', full: true },
    { name: 'description', label: '店铺简介', type: 'textarea', rows: 4, placeholder: '简要介绍店铺定位与主营品类', full: true }
  ];
  /* ---------- 运费模板 ---------- */
  const isFree = t => !t.firstFee && !t.continueFee;
  const unit = t => (t.type === 'weight' ? 'kg' : '件');
  const ruleText = (t, w, fee) => `${t[w]} ${unit(t)} / ${A.fmt.money(t[fee])}`;

  const PANELS = {
    basic: {
      html: () => `<form class="form" id="basic-form" novalidate>${fieldsHtml(BASIC_FIELDS, state.data.basic)}
        <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('save', 14)}保存</button><button type="button" class="btn" id="basic-reset">重置</button></div></form>`,
      bind() {
        const form = A.$('#basic-form');
        A.liveValidate(form, basicRules);
        form.addEventListener('submit', e => { e.preventDefault(); submit(form, basicRules, 'basic', v => v); });
        A.on('#basic-reset', 'click', () => { A.fillForm(form, state.data.basic); clearErrors(form); A.toast.info('已恢复为上次保存的内容'); });
      }
    },
    pay: {
      html: () => {
        const p = state.data.pay;
        return `<form class="form" id="pay-form" novalidate>
          <div class="alert-bar">${A.icon('shield-check', 16)}<span>密钥信息已脱敏，原型环境不会真实调用支付接口。</span></div>
          <div class="form-section-title">微信支付</div>
          ${switchItem('wechatEnabled', '启用微信支付', '买家下单时可选择微信支付，需填写已开通的商户号', p.wechat.enabled)}
          ${A.fieldHtml({ name: 'mchId', label: '商户号 MchID', placeholder: '请输入微信支付商户号', tip: '可在微信支付商户平台「账户中心」查看' }, p.wechat.mchId)}
          <div class="form-section-title" style="margin-top:24px">支付宝</div>
          ${switchItem('alipayEnabled', '启用支付宝', '买家下单时可选择支付宝，需填写已签约的应用 AppID', p.alipay.enabled)}
          ${A.fieldHtml({ name: 'appId', label: '应用 AppID', placeholder: '请输入支付宝应用 AppID', tip: '可在支付宝开放平台「应用详情」查看' }, p.alipay.appId)}
          <div class="form-section-title" style="margin-top:24px">余额支付</div>
          ${switchItem('balanceEnabled', '启用余额支付', '允许买家使用账户余额抵扣订单金额', p.balance.enabled)}
          <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('save', 14)}保存</button></div>
        </form>`;
      },
      bind() {
        const form = A.$('#pay-form');
        const sync = () => {
          const wechat = form.elements.wechatEnabled.checked, alipay = form.elements.alipayEnabled.checked;
          payRules.mchId = wechat ? [{ required: true, message: '启用微信支付后需填写商户号' }] : [];
          payRules.appId = alipay ? [{ required: true, message: '启用支付宝后需填写 AppID' }] : [];
          form.elements.mchId.disabled = !wechat;
          form.elements.appId.disabled = !alipay;
        };
        sync();
        A.liveValidate(form, payRules);
        form.addEventListener('change', e => { if (e.target.type === 'checkbox') { sync(); A.validate(form, payRules); } });
        form.addEventListener('submit', e => {
          e.preventDefault();
          submit(form, payRules, 'pay', v => ({
            wechat: { enabled: !!v.wechatEnabled, mchId: v.mchId, apiKey: state.data.pay.wechat.apiKey },
            alipay: { enabled: !!v.alipayEnabled, appId: v.appId },
            balance: { enabled: !!v.balanceEnabled }
          }));
        });
      }
    },
    freight: {
      html: () => `<div class="flex items-center mb-16"><span class="text-sub fs-12">共 ${A.db.freightTemplates.length} 个运费模板，新增、编辑与启停请在物流管理中操作</span><span class="flex-1"></span><a class="btn btn-primary" href="logistics.html">${A.icon('truck', 14)}前往物流管理配置</a></div><div id="freight-table"></div>`,
      bind() {
        A.table(A.$('#freight-table'), {
          columns: [
            { title: '模板名称', render: r => `<span class="strong">${A.esc(r.name)}</span>` },
            { title: '计费方式', render: r => A.esc(A.db.dict.freightType[r.type] || r.type) },
            { title: '首重 / 首件', render: r => (isFree(r) ? '<span class="text-sub">包邮</span>' : ruleText(r, 'firstWeight', 'firstFee')) },
            { title: '续重 / 续件', render: r => (isFree(r) ? '<span class="text-ter">-</span>' : ruleText(r, 'continueWeight', 'continueFee')) },
            { title: '状态', render: r => (r.enabled ? A.tag('green', '已启用', 'check-circle') : A.tag('gray', '已停用')) }
          ],
          rows: A.db.freightTemplates, rowKey: 'id', emptyText: '暂无运费模板'
        });
      }
    },
    notify: {
      html: () => {
        const n = state.data.notify;
        return `<form class="form" id="notify-form" novalidate>
          <div class="form-section-title">订单与售后</div>
          ${switchItem('newOrderSms', '新订单短信通知', '买家支付成功后，向店铺联系人发送短信提醒', n.newOrderSms)}
          ${switchItem('newOrderVoice', '新订单语音播报', '运营后台收到新订单时语音播报，适用于客服值班场景', n.newOrderVoice)}
          ${switchItem('refundSms', '售后处理提醒', '退款/退货申请提交及处理完成时提醒客服跟进', n.refundSms)}
          <div class="form-section-title" style="margin-top:24px">库存与物流</div>
          ${switchItem('stockAlertMail', '库存预警邮件', '商品可用库存低于预警阈值时，向店铺邮箱发送预警邮件', n.stockAlertMail)}
          <div class="form-item"><label class="form-label" for="f_stockAlertQty"><span class="required">库存预警阈值</span></label><div class="flex items-center gap-8" style="max-width:320px"><input class="input" type="number" id="f_stockAlertQty" name="stockAlertQty" min="0" value="${A.esc(n.stockAlertQty)}"><span class="text-ter">件</span></div><div class="form-explain">当 SKU 可用库存低于该值时触发库存预警，填 0 表示关闭预警</div></div>
          ${switchItem('logisticsNotify', '物流状态通知', '包裹揽收、签收或派送异常时向买家推送物流状态', n.logisticsNotify)}
          <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('save', 14)}保存</button></div>
        </form>`;
      },
      bind() {
        const form = A.$('#notify-form');
        A.liveValidate(form, notifyRules);
        form.addEventListener('submit', e => { e.preventDefault(); submit(form, notifyRules, 'notify', v => v); });
      }
    }
  };

  (async () => {
    render(true);
    const r = await A.api.fetchSettings();
    if (r.code !== 0) {
      A.toast.error(r.message);
      page.innerHTML = A.pageHeader('系统设置', '店铺基础信息、支付、运费与通知配置') + `<div class="card">${A.empty('设置加载失败', { icon: 'alert-triangle', desc: r.message, action: '<a class="btn btn-primary" href="settings.html">重新加载</a>' })}</div>`;
      return;
    }
    state.data = r.data;
    render(false);
  })();
})();
