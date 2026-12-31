/* profile.js —— 个人中心：左侧个人名片（头像/角色/简介/最近操作），右侧 基本信息 / 修改密码 / 账号安全 */
(function () {
  const A = window.A;
  const page = A.$('#page');
  const state = { tab: 'basic', data: null };
  const TABS = [{ key: 'basic', label: '基本信息' }, { key: 'pwd', label: '修改密码' }, { key: 'security', label: '账号安全' }];
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE = /^1\d{10}$/;
  const basicRules = {
    name: [{ required: true, message: '请输入姓名' }],
    email: [{ required: true, message: '请输入邮箱' }, { pattern: EMAIL, message: '邮箱格式不正确' }],
    phone: [{ required: true, message: '请输入手机号' }, { pattern: PHONE, message: '手机号格式不正确，应为 1 开头的 11 位数字' }]
  };
  const pwdRules = {
    oldPassword: [{ required: true, message: '请输入原密码' }],
    newPassword: [{ required: true, message: '请输入新密码' }, { validator: v => (String(v).length < 6 ? '新密码至少 6 位' : true) }],
    confirmPassword: [{ required: true, message: '请再次输入新密码' }, { validator: (v, all) => (v !== all.newPassword ? '两次输入的密码不一致' : true) }]
  };
  const fmtTime = ts => { const d = new Date(ts); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const focusError = form => { const first = A.$('.has-error input, .has-error select, .has-error textarea', form); if (first) first.focus(); };

  function render(skeleton) {
    if (skeleton) {
      page.innerHTML = A.pageHeader('个人中心', '管理您的个人资料与登录安全')
        + '<div class="grid-1-3"><div class="skeleton-line skeleton-card" style="height:420px;margin:0"></div><div class="skeleton-line skeleton-card" style="height:360px;margin:0"></div></div>';
      return;
    }
    const p = state.data;
    page.innerHTML = `
      ${A.pageHeader('个人中心', '管理您的个人资料与登录安全')}
      <div class="grid-1-3">
        <div class="card reveal d1">
          <div class="card-body" style="text-align:center">
            ${A.avatar(p.name, 'avatar-lg')}
            <div class="fs-20 strong" style="margin-top:12px">${A.esc(p.name)}</div>
            <div class="mt-8">${A.tag('blue', p.role, 'badge-check')}</div>
            <div class="text-sub mt-8">${A.esc(p.dept)} · ${A.esc(p.position)}</div>
            <div class="text-ter fs-12 mt-16">${A.esc(p.bio)}</div>
          </div>
          <div class="card-body" style="border-top:1px solid var(--border-split)">${A.desc([{ label: '加入时间', value: A.fmt.day(p.joinedAt) }, { label: '所在地', value: p.location }], { cols: 1 })}</div>
          <div class="card-body" style="border-top:1px solid var(--border-split)">
            <div class="desc-title">最近操作</div>
            ${A.timeline(p.recent.map(r => ({ time: A.fmt.rel(r.time), text: r.action })))}
          </div>
        </div>
        <div class="card tabs-card reveal d2" id="profile-card">
          <div id="tabs"></div>
          <div class="card-body" id="panel"></div>
        </div>
      </div>`;
    A.tabs(A.$('#tabs'), TABS, state.tab, switchTab);
    renderPanel();
  }

  function switchTab(key) {
    if (state.tab === key) return;
    state.tab = key;
    A.tabs(A.$('#tabs'), TABS, state.tab, switchTab); // 重新渲染页签以更新高亮
    renderPanel();
  }

  function renderPanel() {
    A.$('#panel').innerHTML = PANELS[state.tab].html();
    PANELS[state.tab].bind();
  }

  const PANELS = {
    /* ---------- 基本信息 ---------- */
    basic: {
      html: () => {
        const p = state.data;
        const fields = [
          { name: 'name', label: '姓名', required: true, placeholder: '请输入真实姓名' },
          { name: 'position', label: '职位', placeholder: '请输入职位' },
          { name: 'email', label: '邮箱', required: true, placeholder: '用于接收系统通知' },
          { name: 'phone', label: '手机号', required: true, placeholder: '请输入 11 位手机号' },
          { name: 'bio', label: '个人简介', type: 'textarea', rows: 4, placeholder: '介绍一下自己', full: true }
        ];
        return `<form class="form" id="profile-form" novalidate><div class="form-grid-2" style="row-gap:24px">${fields.map(f => `<div class="${f.full ? 'form-grid-span' : ''}">${A.fieldHtml(f, p[f.name])}</div>`).join('')}</div>
          <div class="form-actions"><button type="submit" class="btn btn-primary">${A.icon('save', 14)}保存修改</button></div></form>`;
      },
      bind() {
        const form = A.$('#profile-form');
        A.liveValidate(form, basicRules);
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const r = A.validate(form, basicRules);
          if (!r.valid) { focusError(form); return; }
          const done = A.loadingMask(A.$('#profile-card'));
          const res = await A.api.updateProfile(r.values);
          done();
          if (res.code !== 0) { A.toast.error(res.message); return; }
          state.data = Object.assign({}, state.data, r.values);
          A.toast.success('个人资料已更新，正在刷新页面以同步显示');
          setTimeout(() => location.reload(), 800); // 刷新以同步顶栏/侧栏显示的姓名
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
        form.addEventListener('input', e => {
          // 新密码变动时同步刷新「确认新密码」的一致性校验结果
          const confirm = A.$('[name="confirmPassword"]', form);
          if (e.target.name === 'newPassword' && confirm.closest('.form-item').classList.contains('has-error')) A.validate(form, pwdRules);
        });
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const r = A.validate(form, pwdRules);
          if (!r.valid) { focusError(form); return; }
          const done = A.loadingMask(A.$('#profile-card'));
          const res = await A.api.changePassword({ oldPassword: r.values.oldPassword, newPassword: r.values.newPassword });
          done();
          if (res.code !== 0) { A.toast.error(res.message); return; }
          A.toast.success('密码修改成功，请牢记新密码');
          form.reset();
        });
      }
    },
    /* ---------- 账号安全 ---------- */
    security: {
      html: () => {
        const p = state.data, s = A.session.get();
        return `<div class="desc-title">账号信息</div>${A.desc([
          { label: '登录账号', value: p.username },
          { label: '角色', value: p.role },
          { label: '所属部门', value: `${p.dept} · ${p.position}` },
          { label: '上次登录', value: s && s.loginAt ? fmtTime(s.loginAt) : '-' }
        ], { cols: 2 })}
        <div class="desc-title" style="margin-top:24px">安全操作</div>
        <div class="list-row"><span class="kpi-icon">${A.icon('lock', 18)}</span><div class="flex-1"><div>登录密码</div><div class="text-ter fs-12">建议定期更换密码，避免与其他平台共用</div></div><button type="button" class="btn" id="btn-goto-pwd">修改密码</button></div>
        <div class="list-row"><span class="kpi-icon orange">${A.icon('refresh-cw', 18)}</span><div class="flex-1"><div>重置演示数据</div><div class="text-ter fs-12">清除本地修改并恢复初始演示数据，页面会自动刷新</div></div><button type="button" class="btn" id="btn-reset">重置演示数据</button></div>
        <div class="list-row"><span class="kpi-icon red">${A.icon('log-out', 18)}</span><div class="flex-1"><div>退出登录</div><div class="text-ter fs-12">退出后需重新输入账号密码登录</div></div><button type="button" class="btn btn-danger" id="btn-logout">退出登录</button></div>`;
      },
      bind() {
        A.on('#btn-goto-pwd', 'click', () => switchTab('pwd'));
        A.on('#btn-reset', 'click', async () => {
          const yes = await A.confirm({ title: '重置演示数据？', content: '将清除本地修改并恢复初始演示数据，页面会自动刷新。', okText: '重置', okType: 'primary' });
          if (yes) { A.resetDB(); location.reload(); }
        });
        A.on('#btn-logout', 'click', async () => {
          const yes = await A.confirm({ title: '确认退出登录？', content: '退出后需要重新输入账号密码登录本系统。', okText: '退出登录' });
          if (!yes) return;
          await A.api.logout();
          A.session.clear(); location.href = 'login.html';
        });
      }
    }
  };

  (async () => {
    render(true);
    const r = await A.api.fetchProfile();
    if (r.code !== 0) { A.toast.error(r.message); return; }
    state.data = r.data;
    render(false);
  })();
})();
