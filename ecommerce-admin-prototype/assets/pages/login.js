/* login.js —— 登录页：表单校验、演示账号、记住账号、登录 loading */
(function () {
  const A = window.A;
  const form = A.$('#login-form');
  const rules = {
    username: [{ required: true, message: '请输入账号' }],
    password: [{ required: true, message: '请输入密码' }, { validator: v => String(v).length < 6 ? '密码至少 6 位' : true }]
  };
  const remembered = A.store.get('rememberedUser', '');
  if (remembered) { form.elements.username.value = remembered; form.elements.remember.checked = true; A.$('#password').focus(); } else A.$('#username').focus();

  A.liveValidate(form, rules);

  A.$('#toggle-pwd').addEventListener('click', () => { const p = A.$('#password'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; });
  A.$('#fill-demo').addEventListener('click', e => { e.preventDefault(); form.elements.username.value = 'admin'; form.elements.password.value = '123456'; A.validate(form, rules); A.$('#password').focus(); });
  A.$('#forgot').addEventListener('click', e => { e.preventDefault(); A.toast.info('演示原型：请使用演示账号 admin / 123456 登录'); });

  let busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const r = A.validate(form, rules); if (!r.valid) return;
    const btn = A.$('#login-btn'); busy = true;
    const orig = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>登录中…';
    try {
      // TODO: replace with real auth API（A.api.login 内部已标注 HTTP 方法与路径）
      const res = await A.api.login(r.values);
      if (res.code !== 0) { A.toast.error(res.message); btn.disabled = false; btn.innerHTML = orig; busy = false; return; }
      A.session.set(res.data.user);
      A.store.set('rememberedUser', r.values.remember ? r.values.username : '');
      A.toast.success('登录成功，正在进入运营台…');
      setTimeout(() => { location.href = 'index.html'; }, 500);
    } catch (err) { console.error(err); A.toast.error('网络异常，请稍后重试'); btn.disabled = false; btn.innerHTML = orig; busy = false; }
  });
})();
