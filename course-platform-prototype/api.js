/* 知跃课堂 · API 桩
   每个函数的签名 / 返回形状即未来真实接口的形状；接入后端时把 delay + 读 DB 换成 fetch 即可。
   增删改通过 state.patches 写入 localStorage，刷新后仍然生效。 */
(function () {
  const delay = (ms = 400) => new Promise(r => setTimeout(r, ms));
  const ok = data => ({ code: 0, data });
  const catName = id => (DB.categories.find(c => c.id === id) || {}).name || '';
  const catIcon = id => (DB.categories.find(c => c.id === Number(id)) || {}).icon || 'book-open';

  const pad = n => String(n).padStart(2, '0');
  const nowStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const todayStr = () => nowStr().slice(0, 10);

  // 应用管理端补丁：按集合过滤已删除项、合并修改
  const withPatches = (coll, list) => {
    const p = state.patches;
    const removed = Array.isArray(p.removed) ? p.removed : (p.removed[coll] || []);
    return list.filter(x => !removed.includes(x.id)).map(x => ({ ...x, ...(p[coll][x.id] || {}) }));
  };
  const allCourses = () => withPatches('course', DB.courses).concat(state.patches.added);
  // 新建订单（只存在于补丁中）同样需要合并其后续状态变更
  const allOrders = () => withPatches('order', DB.orders).concat(state.patches.addedOrders.map(o => ({ ...o, ...(state.patches.order[o.id] || {}) })));
  const allStudents = () => withPatches('student', DB.students);
  const decorate = c => ({ ...c, category: catName(c.categoryId), chapters: DB.courseChapters[c.id] || [], reviews: DB.reviews.filter(r => r.courseId === c.id) });
  const decorateOrder = o => ({ ...o, student: allStudents().find(s => s.id === o.studentId), course: allCourses().find(c => c.id === o.courseId) });
  const sorters = {
    hot: (a, b) => b.students - a.students,
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    rating: (a, b) => b.rating - a.rating,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
  };

  const api = {
    // ======================= 学员端 =======================
    /** GET /api/courses?category=&level=&keyword=&sort=&page=&pageSize= */
    async listCourses({ category = 'all', level = 'all', keyword = '', sort = 'hot', page = 1, pageSize = 8 } = {}) {
      await delay(450);
      let list = allCourses().filter(c => c.published);
      if (category !== 'all') list = list.filter(c => String(c.categoryId) === String(category));
      if (level !== 'all') list = list.filter(c => c.level === level);
      const kw = keyword.trim().toLowerCase();
      if (kw) list = list.filter(c => `${c.title}${c.subtitle}${(c.teacher || {}).name || ''}${(c.tags || []).join('')}${catName(c.categoryId)}`.toLowerCase().includes(kw));
      list = [...list].sort(sorters[sort] || sorters.hot);
      const total = list.length;
      const start = (page - 1) * pageSize;
      return ok({ list: list.slice(start, start + pageSize).map(c => ({ ...c, category: catName(c.categoryId) })), total, page, pageSize });
    },
    /** GET /api/courses/:id → 课程详情（含章节、评价） */
    async getCourse(id) {
      await delay(400);
      const c = allCourses().find(x => x.id === Number(id));
      return ok(c ? decorate(c) : null);
    },
    /** GET /api/courses/:id/related */
    async getRelatedCourses(id, n = 4) {
      await delay(350);
      const cur = allCourses().find(x => x.id === Number(id));
      const pool = allCourses().filter(x => x.published && x.id !== Number(id) && (!cur || x.categoryId === cur.categoryId));
      const rest = allCourses().filter(x => x.published && x.id !== Number(id) && (!cur || x.categoryId !== cur.categoryId));
      return ok(pool.concat(rest).sort(sorters.hot).slice(0, n).map(x => ({ ...x, category: catName(x.categoryId) })));
    },
    /** GET /api/me/courses → 已购课程 + 进度 */
    async getMyCourses() {
      await delay(400);
      const list = state.enrolled.map(id => allCourses().find(x => x.id === id)).filter(Boolean);
      return ok(list.map(c => ({ ...decorate(c), progress: state.getProgress(c.id) })));
    },
    /** PUT /api/me/progress/:courseId  body { lessonId, seconds } */
    async saveProgress(courseId, { lessonId, seconds } = {}) {
      await delay(200);
      state.savePosition(courseId, lessonId, seconds);
      return ok(state.getProgress(courseId));
    },
    /** POST /api/me/progress/:courseId/complete  body { lessonId } */
    async completeLesson(courseId, lessonId) {
      await delay(200);
      return ok({ percent: state.markComplete(courseId, lessonId) });
    },
    /** GET /api/me/orders?status=&page=&pageSize= */
    async getMyOrders({ status = 'all', page = 1, pageSize = 5 } = {}) {
      await delay(400);
      let list = allOrders().filter(o => o.studentId === state.userId);
      if (status !== 'all') list = list.filter(o => o.status === status);
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const total = list.length;
      const start = (page - 1) * pageSize;
      return ok({ list: list.slice(start, start + pageSize).map(o => ({ ...o, course: allCourses().find(c => c.id === o.courseId) })), total, page, pageSize });
    },
    /** POST /api/orders  body { courseId } → 创建待支付订单 */
    async createOrder(courseId) {
      await delay(500);
      const c = allCourses().find(x => x.id === Number(courseId));
      if (!c) return { code: 1004, message: '课程不存在' };
      const d = new Date();
      const order = {
        id: `KO${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(100 + Math.floor(Math.random() * 899))}`,
        studentId: state.userId, courseId: c.id, amount: c.price, payMethod: '微信支付', status: 'pending', createdAt: nowStr(), paidAt: null,
      };
      state.addOrder(order);
      return ok(order);
    },
    /** POST /api/orders/:id/pay → 模拟支付成功并解锁课程 */
    async payOrder(id) {
      await delay(700);
      const o = allOrders().find(x => x.id === id && x.studentId === state.userId);
      if (!o) return { code: 1004, message: '订单不存在' };
      state.patch('order', id, { status: 'paid', paidAt: nowStr() });
      state.enroll(o.courseId);
      return ok({ ...o, status: 'paid', paidAt: nowStr() });
    },
    /** POST /api/orders/:id/refund */
    async refundOrder(id) {
      await delay(600);
      state.patch('order', id, { status: 'refunded' });
      return ok({ id, status: 'refunded' });
    },
    /** POST /api/auth/sms  body { phone } → 发送验证码（演示验证码固定 1234） */
    async sendSms(phone) { await delay(500); return ok({ sent: true }); },
    /** POST /api/auth/login  body { phone, code } */
    async login({ phone, code } = {}) {
      await delay(600);
      if (!/^1\d{10}$/.test(phone || '')) return { code: 1001, message: '手机号格式不正确' };
      if (code !== '1234') return { code: 1002, message: '验证码错误，演示验证码为 1234' };
      const me = DB.students.find(s => s.id === 1);
      state.login({ ...me });
      return ok({ token: 'mock-token-' + Date.now(), user: me });
    },
    /** POST /api/auth/logout */
    async logout() { await delay(200); state.logout(); return ok(true); },

    // ======================= 管理端 =======================
    /** GET /api/admin/dashboard */
    async getDashboard() {
      await delay(450);
      const latestOrders = [...allOrders()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map(decorateOrder);
      const topCourses = DB.dashboard.topCourseIds.map(id => allCourses().find(c => c.id === id)).filter(Boolean);
      return ok({ ...DB.dashboard, latestOrders, topCourses });
    },
    /** GET /api/admin/courses?keyword=&status=&page=&pageSize= */
    async adminListCourses({ keyword = '', status = 'all', page = 1, pageSize = 8 } = {}) {
      await delay(400);
      let list = allCourses();
      if (status === 'published') list = list.filter(c => c.published);
      else if (status === 'unpublished') list = list.filter(c => !c.published);
      const kw = keyword.trim().toLowerCase();
      if (kw) list = list.filter(c => `${c.title}${(c.teacher || {}).name || ''}${catName(c.categoryId)}`.toLowerCase().includes(kw));
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const total = list.length;
      const start = (page - 1) * pageSize;
      return ok({ list: list.slice(start, start + pageSize).map(c => ({ ...c, category: catName(c.categoryId) })), total, page, pageSize });
    },
    /** POST /api/admin/courses（新建，无 id） | PUT /api/admin/courses/:id（编辑） */
    async saveCourse(payload = {}) {
      await delay(500);
      if (payload.id) {
        state.patch('course', payload.id, payload);
        return ok(allCourses().find(c => c.id === payload.id));
      }
      const id = Math.max(...allCourses().map(c => c.id), 0) + 1;
      const item = { rating: 0, students: 0, sales: 0, bestseller: false, published: false, createdAt: todayStr(), cover: 'coral', icon: catIcon(payload.categoryId), ...payload, id };
      state.addCourse(item);
      return ok(item);
    },
    /** PUT /api/admin/courses/:id/publish  body { published } */
    async togglePublish(id) {
      await delay(300);
      const c = allCourses().find(x => x.id === Number(id));
      const published = !c.published;
      state.patch('course', Number(id), { published });
      return ok({ id: Number(id), published });
    },
    /** DELETE /api/admin/courses/:id */
    async deleteCourse(id) { await delay(400); state.removeCourse(Number(id)); return ok(true); },
    /** GET /api/admin/orders?status=&keyword=&page=&pageSize= */
    async adminListOrders({ status = 'all', keyword = '', page = 1, pageSize = 10 } = {}) {
      await delay(400);
      let list = allOrders().map(decorateOrder);
      if (status !== 'all') list = list.filter(o => o.status === status);
      const kw = keyword.trim().toLowerCase();
      if (kw) list = list.filter(o => `${o.id}${(o.student || {}).nickname || ''}${(o.course || {}).title || ''}`.toLowerCase().includes(kw));
      list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const total = list.length;
      const start = (page - 1) * pageSize;
      return ok({ list: list.slice(start, start + pageSize), total, page, pageSize });
    },
    /** GET /api/admin/orders/:id */
    async adminGetOrder(id) { await delay(300); return ok(decorateOrder(allOrders().find(o => o.id === id) || {})); },
    /** POST /api/admin/orders/:id/refund */
    async adminRefundOrder(id) {
      await delay(500);
      state.patch('order', id, { status: 'refunded' });
      return ok({ id, status: 'refunded' });
    },
    /** GET /api/admin/students?keyword=&level=&page=&pageSize= */
    async adminListStudents({ keyword = '', level = 'all', page = 1, pageSize = 10 } = {}) {
      await delay(400);
      let list = allStudents();
      if (level !== 'all') list = list.filter(s => s.level === level);
      const kw = keyword.trim().toLowerCase();
      if (kw) list = list.filter(s => `${s.nickname}${s.realName}${s.phone}${s.email}`.toLowerCase().includes(kw));
      list = [...list].sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
      const total = list.length;
      const start = (page - 1) * pageSize;
      return ok({ list: list.slice(start, start + pageSize), total, page, pageSize });
    },
    /** GET /api/admin/students/:id → 学员详情 + 已购课程 */
    async adminGetStudent(id) {
      await delay(300);
      const s = allStudents().find(x => x.id === Number(id));
      if (!s) return ok(null);
      const orders = allOrders().filter(o => o.studentId === s.id).map(decorateOrder);
      return ok({ ...s, orders });
    },
    /** PUT /api/admin/students/:id/status  body { status } */
    async updateStudentStatus(id, status) {
      await delay(300);
      state.patch('student', Number(id), { status });
      return ok({ id: Number(id), status });
    },
  };

  window.api = api;
})();
