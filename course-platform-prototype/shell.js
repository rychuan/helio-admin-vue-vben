/* 知跃课堂 · 页面壳
   导航由本文件统一注入，页面不要手写任何导航（防止多页导航漂移）
   - body[data-surface="client"]：学员端（置顶导航 + 底部页脚）
   - body[data-surface="admin"] ：管理端（固定侧边栏 + 置顶工具栏）
   - active 规则（唯一）：body[data-page] 与 a[data-nav] 匹配 → .active + aria-current="page" */
(function () {
  const body = document.body;
  if (document.querySelector('[data-shell]')) return; // 幂等：已挂载则跳过

  const surface = body.dataset.surface === 'admin' ? 'admin' : 'client';
  const page = body.dataset.page || '';
  const root = surface === 'admin' ? '../' : '';
  const user = state.user;
  const userName = user ? user.nickname : '访客';

  // 全局下拉：点击触发器开合，点击其它区域关闭
  document.addEventListener('click', e => {
    const toggle = e.target.closest('[data-dropdown-toggle]');
    document.querySelectorAll('.dropdown.open').forEach(d => { if (!toggle || !d.contains(toggle)) d.classList.remove('open'); });
    if (toggle) { const d = toggle.closest('.dropdown'); if (d) d.classList.toggle('open'); }
  });

  if (surface === 'client') {
    const header = `
      <header class="site-header" data-shell>
        <div class="container site-header__inner">
          <a class="brand" href="${root}index.html"><span class="brand__mark">${icon('zap', 20)}</span><span class="brand__name">知跃课堂</span></a>
          <nav class="site-nav" id="site-nav" aria-label="主导航">
            <a href="${root}index.html" data-nav="home">首页</a>
            <a href="${root}learn.html" data-nav="learn">学习中心</a>
            <a href="${root}orders.html" data-nav="orders">我的订单</a>
          </nav>
          <div class="site-actions">
            <form class="search-box site-search" action="${root}index.html" method="get" role="search">
              ${icon('search', 18)}<input class="input" type="search" name="q" placeholder="搜索课程、讲师" aria-label="搜索课程">
            </form>
            <a class="btn btn-ghost btn-sm hide-sm" href="${root}admin/dashboard.html">${icon('layout-dashboard', 16)} 管理后台</a>
            ${user ? `
            <div class="dropdown">
              <button class="user-chip" data-dropdown-toggle type="button" aria-haspopup="menu">${ui.avatar(userName, 30)}<span>${esc(userName)}</span>${icon('chevron-down', 16)}</button>
              <div class="dropdown__menu dropdown__menu--right" role="menu">
                <div class="dropdown__head">会员等级：${esc(user.level || '普通')} · 已购 ${state.enrolled.length} 门</div>
                <a class="dropdown__item" href="${root}learn.html">${icon('book-open', 16)} 学习中心</a>
                <a class="dropdown__item" href="${root}orders.html">${icon('receipt', 16)} 我的订单</a>
                <div class="dropdown__divider"></div>
                <button class="dropdown__item" type="button" id="btn-logout">${icon('log-out', 16)} 退出登录</button>
              </div>
            </div>` : `<a class="btn btn-primary btn-sm" href="${root}login.html">${icon('log-in', 16)} 登录 / 注册</a>`}
            <button class="icon-btn menu-toggle" type="button" aria-label="打开菜单" aria-controls="site-nav">${icon('menu', 22)}</button>
          </div>
        </div>
      </header>`;
    body.insertAdjacentHTML('afterbegin', header);

    const footer = `
      <footer class="site-footer" data-shell>
        <div class="container">
          <div class="site-footer__inner">
            <div>
              <a class="brand" href="${root}index.html"><span class="brand__mark">${icon('zap', 20)}</span><span class="brand__name">知跃课堂</span></a>
              <p>让每一次学习，都向前一跃。<br>实战课程 · 一线讲师 · 永久回看</p>
            </div>
            <div>
              <h4>学习</h4>
              <ul><li><a href="${root}index.html">课程广场</a></li><li><a href="${root}learn.html">学习中心</a></li><li><a href="${root}orders.html">我的订单</a></li></ul>
            </div>
            <div>
              <h4>关于</h4>
              <ul><li><a href="${root}login.html">登录 / 注册</a></li><li><a href="${root}admin/dashboard.html">管理后台</a></li></ul>
            </div>
          </div>
          <div class="site-footer__bottom"><span>© 2026 知跃课堂 · 交互原型（演示数据）</span><span>客服时间 9:00–22:00 · support@zhiyue.example.com</span></div>
        </div>
      </footer>`;
    body.insertAdjacentHTML('beforeend', footer);

    body.querySelector('.menu-toggle').addEventListener('click', () => body.classList.toggle('nav-open'));
    const logout = document.getElementById('btn-logout');
    if (logout) logout.addEventListener('click', async () => {
      await api.logout();
      ui.toast('已退出登录', 'info');
      setTimeout(() => { location.href = `${root}login.html`; }, 600);
    });
  } else {
    const titles = { dashboard: '数据看板', courses: '课程管理', orders: '订单管理', students: '学员管理' };
    const nav = (key, label, ico) => `<a href="${root}admin/${key}.html" data-nav="${key}">${icon(ico, 20)} ${label}</a>`;
    const chrome = `
      <aside class="app-nav" data-shell>
        <a class="brand" href="${root}admin/dashboard.html"><span class="brand__mark">${icon('zap', 20)}</span><span class="brand__name">知跃课堂</span><span class="tag tag--coral">管理端</span></a>
        <nav class="app-nav__menu" aria-label="管理导航">
          <p class="app-nav__group">运营概览</p>${nav('dashboard', '数据看板', 'layout-dashboard')}
          <p class="app-nav__group">业务管理</p>${nav('courses', '课程管理', 'graduation-cap')}${nav('orders', '订单管理', 'receipt')}${nav('students', '学员管理', 'users')}
        </nav>
        <div class="app-nav__footer"><a class="btn btn-ghost btn-sm btn-block" href="${root}index.html">${icon('arrow-left', 16)} 返回学员端</a></div>
      </aside>
      <div class="app-nav__backdrop" data-shell></div>
      <header class="app-topbar" data-shell>
        <div class="app-topbar__inner">
          <button class="icon-btn app-nav__toggle" type="button" aria-label="切换侧栏">${icon('menu', 22)}</button>
          <div class="app-breadcrumb"><span>管理后台</span>${icon('chevron-right', 14)}<strong>${titles[page] || ''}</strong></div>
          <div class="app-topbar__actions">
            <div class="dropdown">
              <button class="icon-btn" data-dropdown-toggle type="button" aria-label="通知">${icon('bell', 20)}<i class="dot"></i></button>
              <div class="dropdown__menu dropdown__menu--right" style="min-width:260px">
                <div class="dropdown__head">今日提醒</div>
                <a class="dropdown__item" href="${root}admin/orders.html">${icon('receipt', 16)}<span>今日新增 36 笔订单，2 笔待处理退款</span></a>
                <a class="dropdown__item" href="${root}admin/students.html">${icon('users', 16)}<span>今日新增 186 名学员</span></a>
                <a class="dropdown__item" href="${root}admin/courses.html">${icon('graduation-cap', 16)}<span>2 门课程尚未上架</span></a>
              </div>
            </div>
            <div class="dropdown">
              <button class="user-chip" data-dropdown-toggle type="button" aria-haspopup="menu">${ui.avatar('运营小知', 30)}<span>运营小知</span><span class="tag tag--amber">${icon('crown', 12)}管理员</span>${icon('chevron-down', 16)}</button>
              <div class="dropdown__menu dropdown__menu--right">
                <div class="dropdown__head">超级管理员 · 全部权限</div>
                <a class="dropdown__item" href="${root}index.html">${icon('external-link', 16)} 查看学员端</a>
                <button class="dropdown__item" type="button" id="btn-reset">${icon('refresh-cw', 16)} 重置演示数据</button>
              </div>
            </div>
          </div>
        </div>
      </header>`;
    body.insertAdjacentHTML('afterbegin', chrome);
    const toggleNav = () => body.classList.toggle('admin-nav-open');
    body.querySelector('.app-nav__toggle').addEventListener('click', toggleNav);
    body.querySelector('.app-nav__backdrop').addEventListener('click', toggleNav);
    document.getElementById('btn-reset').addEventListener('click', async () => {
      if (await ui.confirm({ title: '重置演示数据', message: '将清空本地的收藏、学习进度、订单与管理端改动，恢复到初始演示状态。', confirmText: '重置', danger: true })) state.reset();
    });
  }

  // 唯一 active 规则
  document.querySelectorAll(`a[data-nav="${page}"]`).forEach(a => { a.classList.add('active'); a.setAttribute('aria-current', 'page'); });
})();
