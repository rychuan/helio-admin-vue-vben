/* profile.js —— 个人中心：左侧个人名片（头像/角色/简介/最近操作），右侧 基本信息 / 修改密码 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { tab: 'basic', data: null, fresh: true };
  const TABS = [{ key: 'basic', label: '基本信息' }, { key: 'pwd', label: '修改密码' }];
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE = /^1\d{10}$/;
  const basicRules = {
    name: [{ required: true, message: '请输入姓名' }],
    email: [{ pattern: EMAIL, message: '邮箱格式不正确' }],
    phone: [{ pattern: PHONE, message: '手机号格式不正确，应为 1 开头的 11 位数字' }]
  };
  const pwdRules = {
    oldPassword: [{ required: true, message: '请输入原密码' }],
    newPassword: [{ required: true, message: '请输入新密码' }, { validator: v => (String(v).length < 6 ? '新密码至少 6 位' : true) }],
    confirmPassword: [{ required: true, message: '请再次输入新密码' }, { validator: (v, all) => (v !== all.newPassword ? '两次输入的密码不一致' : true) }]
  };
  const focusError = form => { const first = A.$('.has-error input, .has-error select, .has-error textarea', form); if (first) first.focus(); };
  /* 保存按钮 loading（禁用 + 旋转） */
  async function withLoading(btn, fn) {
    const orig = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>保存中';
    const res = await fn();
    btn.disabled = false; btn.innerHTML = orig;
    return res;
  }

  function render(skeleton) {
    if (skeleton) {
      page.innerHTML = A.pageHeader('个人中心', '管理你的账号资料与登录安全')
        + '<div class="grid-1-3"><div class="skeleton-line skeleton-card" style="height:420px;margin:0"></div><div class="skeleton-line skeleton-card" style="height:360px;margin:0"></div></div>';
      return;
    }
    const p = state.data;
    page.innerHTML = `
      ${A.pageHeader('个人中心', '管理你的账号资料与登录安全')}
      <div class="grid-1-3">
        <div class="card ${state.fresh ? 'reveal d1' : ''}">
          <div class="card-body" style="text-align:center">
            ${A.avatar(p.name, 'avatar-lg')}
            <div class="fs-20 strong" style="margin-top:12px">${A.esc(p.name)}</div>
            <div class="mt-8">${A.tag('blue', p.role, 'badge-check')}</div>
            <div class="text-sub mt-8">${A.esc(p.dept)} · ${A.esc(p.position)}</div>
            <div class="text-ter fs-12 mt-16">${A.esc(p.bio)}</div>
          </div>
          <div class="card-body" style="border-top:1px solid var(--border-split)">${A.desc([
            { label: '加入时间', value: A.fmt.day(p.joinedAt) },
            { label: '所在地', value: p.location },
            { label: '邮箱', value: p.email },
            { label: '手机', value: p.phone }
          ], { cols: 1 })}</div>
          <div class="card-body" style="border-top:1px solid var(--border-split)">
            <div class="desc-title">最近操作</div>
            ${p.recent.length ? A.timeline(p.recent.map(r => ({ time: A.fmt.date(r.time), text: r.action }))) : A.empty('暂无操作记录', { small: true, icon: 'history' })}
          </div>
        </div>
        <div class="card tabs-card ${state.fresh ? 'reveal d2' : ''}" id="profile-card">
          <div id="tabs"></div>
          <div class="card-body" id="panel"></div>
        </div>
      </div>`;
    mountTabs();
    renderPanel();
    state.fresh = false;
  }

  /* A.tabs 内部以初始 active 判断是否触发 onChange，切换后需重新挂载以更新高亮并保持可再次切回 */
  function mountTabs() {
    A.tabs(A.$('#tabs'), TABS, state.tab, k => { state.tab = k; mountTabs(); renderPanel(); });
  }

  function renderPanel() {
    A.$('#panel').innerHTML = PANELS[state.tab].html();
    PANELS[state.tab].bind();
  }

  /* 同步顶栏头像与姓名（api 内已更新 A.db.user.name，此处仅刷新显示） */
  function syncHeaderName(name) {
    const el = A.$('.header-avatar');
    if (!el) return;
    el.innerHTML = `${A.avatar(name, 'avatar-sm')}<span class="name">${A.esc(name)}</span>${A.icon('chevron-down', 12)}`;
  }

  const PANELS = {
    /* ---------- 基本信息 ---------- */
    basic: {
      html: () => {
        const p = state.data;
        const fields = [
          { name: 'name', label: '姓名', required: true, placeholder: '请输入真实姓名' },
          { name: 'position', label: '职位', placeholder: '请输入职位' },
          { name: 'email', label: '邮箱', placeholder: '用于接收系统通知' },
          { name: 'phone', label: '手机号', placeholder: '请输入 11 位手机号' },
          { name: 'bio', label: '个人简介', type: 'textarea', rows: 4, placeholder: '介绍一下自己', full: true }
        ];
        return `<form class="form" id="profile-form" novalidate><div class="form-grid-2" style="row-gap:24px">${fields.map(f => `<div class="${f.full ? 'form-grid-span' : ''}">${A.fieldHtml(f, p[f.name])}</div>`).join('')}</div>
          <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('save', 14)}保存</button></div></form>`;
      },
      bind() {
        const form = A.$('#profile-form');
        A.liveValidate(form, basicRules);
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const r = A.validate(form, basicRules);
          if (!r.valid) { focusError(form); return; }
          const res = await withLoading(A.$('[type="submit"]', form), () => A.api.updateProfile(r.values));
          if (res.code !== 0) { A.toast.error(res.message); return; }
          state.data = Object.assign({}, state.data, r.values);
          syncHeaderName(r.values.name);
          render(false);
          A.toast.success('个人资料已更新');
        });
      }
    },
    /* ---------- 修改密码 ---------- */
    pwd: {
      html: () => `<form class="form" id="pwd-form" novalidate style="max-width:480px">
        ${A.fieldHtml({ name: 'oldPassword', label: '原密码', type: 'password', required: true, placeholder: '请输入当前登录密码' }, '')}
        ${A.fieldHtml({ name: 'newPassword', label: '新密码', type: 'password', required: true, placeholder: '至少 6 位，建议包含字母与数字' }, '')}
        ${A.fieldHtml({ name: 'confirmPassword', label: '确认新密码', type: 'password', required: true, placeholder: '请再次输入新密码' }, '')}
        <div class="alert-bar">${A.icon('info', 16)}<span>密码修改成功后，建议重新登录以确保账号安全。</span></div>
        <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('lock', 14)}确认修改</button></div>
      </form>`,
      bind() {
        const form = A.$('#pwd-form');
        A.liveValidate(form, pwdRules);
        // 新密码变动时同步刷新「确认新密码」的一致性校验结果
        form.addEventListener('input', e => {
          const confirm = A.$('[name="confirmPassword"]', form);
          if (e.target.name === 'newPassword' && confirm.closest('.form-item').classList.contains('has-error')) A.validate(form, pwdRules);
        });
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const r = A.validate(form, pwdRules);
          if (!r.valid) { focusError(form); return; }
          const res = await withLoading(A.$('[type="submit"]', form), () => A.api.changePassword({ oldPassword: r.values.oldPassword, newPassword: r.values.newPassword }));
          if (res.code !== 0) { A.toast.error(res.message); return; }
          A.toast.success('密码修改成功，请牢记新密码');
          form.reset();
        });
      }
    }
  };

  (async () => {
    render(true);
    const r = await A.api.fetchProfile();
    if (r.code !== 0) {
      A.toast.error(r.message);
      page.innerHTML = A.pageHeader('个人中心', '管理你的账号资料与登录安全') + `<div class="card">${A.empty('个人资料加载失败', { icon: 'alert-triangle', desc: r.message, action: '<a class="btn btn-primary" href="profile.html">重新加载</a>' })}</div>`;
      return;
    }
    state.data = r.data;
    render(false);
  })();
})();
