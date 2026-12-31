/*
 * NOVA Ops · pages/login.js — 登录页（无 App Shell）
 * 表单校验、登录中状态、错误提示（toast + 密码框下方）、记住用户名、登录后回跳
 * 依赖全局：window.ui / window.api / window.app（由 app.js、api.js 提供）
 */
(function () {
  'use strict';

  const REMEMBER_KEY = 'novaops.remember';
  const DEFAULT_REDIRECT = 'index.html';
  const ALLOWED_REDIRECT = ['index.html', 'devices.html', 'alerts.html'];
  const DEMO_ACCOUNTS = {
    admin: { username: 'admin', password: 'admin123' },
    ops: { username: 'ops', password: 'ops123' },
  };

  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- 已登录 → 直接进入系统 ---------- */
  if (app.isLoggedIn()) {
    location.replace(DEFAULT_REDIRECT);
    return;
  }

  /* ---------- DOM ---------- */
  const form = $('#login-form');
  const usernameInput = $('#username');
  const passwordInput = $('#password');
  const remember = $('#remember');
  const btnLogin = $('#btn-login');
  const togglePwd = $('#toggle-pwd');

  /* ---------- 记住用户名：回填并勾选 ---------- */
  let remembered = '';
  try {
    remembered = localStorage.getItem(REMEMBER_KEY) || '';
  } catch (e) {
    remembered = '';
  }
  if (remembered) {
    usernameInput.value = remembered;
    remember.checked = true;
  }

  /* ---------- 显示 / 隐藏密码 ---------- */
  function renderEye() {
    const show = passwordInput.type === 'text';
    togglePwd.innerHTML = ui.icon(show ? 'eye-off' : 'eye');
    togglePwd.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    togglePwd.setAttribute('aria-pressed', show ? 'true' : 'false');
  }
  togglePwd.addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'text' ? 'password' : 'text';
    renderEye();
  });

  /* ---------- 演示账号：点击自动填充 ---------- */
  form.querySelectorAll('[data-fill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const acc = DEMO_ACCOUNTS[btn.dataset.fill];
      if (!acc) return;
      ui.clearErrors(form);
      usernameInput.value = acc.username;
      passwordInput.value = acc.password;
      btnLogin.focus();
    });
  });

  /* ---------- 回跳地址：仅允许白名单页面 ---------- */
  function redirectTarget() {
    let target = '';
    try {
      target = new URLSearchParams(location.search).get('redirect') || '';
    } catch (e) {
      target = '';
    }
    return ALLOWED_REDIRECT.indexOf(target) >= 0 ? target : DEFAULT_REDIRECT;
  }

  function saveRemember(name) {
    try {
      if (remember.checked) localStorage.setItem(REMEMBER_KEY, name);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch (e) {
      /* localStorage 不可用时忽略 */
    }
  }

  /* ---------- 提交 ---------- */
  let submitting = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    ui.clearErrors(form);
    const uname = usernameInput.value.trim();
    const pwd = passwordInput.value;
    const errors = {};
    if (!uname) errors.username = '请输入用户名';
    if (!pwd) errors.password = '请输入密码';
    if (Object.keys(errors).length) return ui.showErrors(form, errors);

    submitting = true;
    ui.setBtnLoading(btnLogin, true);
    usernameInput.disabled = true;
    passwordInput.disabled = true;
    try {
      await api.auth.login({ username: uname, password: pwd });
      saveRemember(uname);
      ui.toast('登录成功，正在进入系统', 'success');
      setTimeout(() => location.replace(redirectTarget()), 400);
    } catch (err) {
      submitting = false;
      ui.setBtnLoading(btnLogin, false);
      usernameInput.disabled = false;
      passwordInput.disabled = false;
      const msg = (err && err.message) || '登录失败，请稍后重试';
      ui.toast(msg, 'error');
      ui.showErrors(form, { password: msg }); // 显示在密码框下方并聚焦
      passwordInput.focus();
      passwordInput.select();
    }
  });

  renderEye();
})();
