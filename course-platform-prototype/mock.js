/* 知跃课堂 · 模拟数据（唯一数据源）
   页面不要直接读改 DB，统一通过 api.js 的异步桩函数访问 */
(function () {
  const categories = [
    { id: 1, name: '编程开发', icon: 'code' },
    { id: 2, name: '设计创意', icon: 'palette' },
    { id: 3, name: '数据分析', icon: 'bar-chart-3' },
    { id: 4, name: '职场技能', icon: 'briefcase' },
    { id: 5, name: '语言学习', icon: 'languages' },
    { id: 6, name: '摄影剪辑', icon: 'camera' },
  ];

  const courses = [
    { id: 1, title: 'Python 零基础到实战：30 天写出自己的数据分析工具', subtitle: '从安装环境到独立完成项目，手把手带你跨过编程第一道门槛', categoryId: 1, level: '入门', price: 199, originalPrice: 399, cover: 'coral', icon: 'code', rating: 4.9, students: 12480, teacher: { name: '周子航', title: '前字节跳动数据工程师' }, tags: ['零基础', '项目实战', '作业批改'], bestseller: true, published: true, sales: 12480, createdAt: '2026-03-12' },
    { id: 2, title: 'Vue 3 + TypeScript 企业级中台实战', subtitle: '权限、动态路由、表格表单二次封装，一套可直接落地的中台方案', categoryId: 1, level: '进阶', price: 399, originalPrice: 599, cover: 'ink', icon: 'layers', rating: 4.8, students: 8320, teacher: { name: '李沐阳', title: '8 年一线前端架构师' }, tags: ['TypeScript', '企业实战'], bestseller: true, published: true, sales: 8320, createdAt: '2026-01-08' },
    { id: 3, title: 'Figma 从入门到精通：UI 设计师工作流全景', subtitle: '组件、自动布局、原型交互，一次学完设计师每天都在用的功能', categoryId: 2, level: '入门', price: 169, originalPrice: 299, cover: 'teal', icon: 'palette', rating: 4.7, students: 6150, teacher: { name: '陈可欣', title: '前蚂蚁集团体验设计师' }, tags: ['Figma', '设计系统'], bestseller: false, published: true, sales: 6150, createdAt: '2026-02-20' },
    { id: 4, title: '品牌视觉升级实战：从 Logo 到完整 VI 系统', subtitle: '拆解 5 个真实品牌案例，交付一套可提案的 VI 手册', categoryId: 2, level: '高级', price: 499, originalPrice: 799, cover: 'peach', icon: 'pen-tool', rating: 4.9, students: 3920, teacher: { name: '赵一鸣', title: '独立品牌顾问' }, tags: ['品牌设计', 'VI'], bestseller: false, published: true, sales: 3920, createdAt: '2025-11-15' },
    { id: 5, title: 'SQL + Tableau 商业数据分析入门', subtitle: '从写第一条查询到搭建业务看板，用数据讲清楚一个业务问题', categoryId: 3, level: '入门', price: 249, originalPrice: 499, cover: 'amber', icon: 'bar-chart-3', rating: 4.6, students: 5470, teacher: { name: '孙悦然', title: '零售行业数据分析师' }, tags: ['SQL', 'Tableau', '商业分析'], bestseller: false, published: true, sales: 5470, createdAt: '2026-04-02' },
    { id: 6, title: '机器学习实战：用 Python 做推荐系统', subtitle: '协同过滤到深度学习，完成一个能跑起来的课程推荐系统', categoryId: 3, level: '高级', price: 599, originalPrice: 899, cover: 'ink', icon: 'cpu', rating: 4.8, students: 2860, teacher: { name: '吴一帆', title: '电商推荐算法专家' }, tags: ['机器学习', '推荐系统'], bestseller: true, published: true, sales: 2860, createdAt: '2025-09-18' },
    { id: 7, title: '职场表达课：让老板听懂你的方案', subtitle: '结构化表达、汇报框架、向上沟通，12 个可以直接套用的模板', categoryId: 4, level: '入门', price: 129, originalPrice: 199, cover: 'mint', icon: 'briefcase', rating: 4.7, students: 9930, teacher: { name: '何静怡', title: '前麦肯锡沟通教练' }, tags: ['沟通表达', '向上管理'], bestseller: false, published: true, sales: 9930, createdAt: '2026-05-10' },
    { id: 8, title: '高效能人士的时间管理：把一天过成 36 小时', subtitle: '告别低效忙碌，搭建属于你自己的任务管理系统', categoryId: 4, level: '入门', price: 99, originalPrice: 169, cover: 'amber', icon: 'target', rating: 4.5, students: 15620, teacher: { name: '何静怡', title: '前麦肯锡沟通教练' }, tags: ['时间管理', '效率'], bestseller: true, published: true, sales: 15620, createdAt: '2025-12-01' },
    { id: 9, title: '英语口语突破：3 个月流利表达日常话题', subtitle: '每日 15 分钟跟读 + 场景对话练习，摆脱"开口难"', categoryId: 5, level: '入门', price: 199, originalPrice: 349, cover: 'coral', icon: 'mic', rating: 4.6, students: 7210, teacher: { name: 'Emily 王', title: '剑桥认证口语考官' }, tags: ['口语', '日常对话'], bestseller: false, published: true, sales: 7210, createdAt: '2026-03-25' },
    { id: 10, title: '商务英语邮件写作：一封邮件搞定跨部门协作', subtitle: '20 个高频邮件模板，措辞、结构、语气一次讲透', categoryId: 5, level: '进阶', price: 179, originalPrice: 299, cover: 'teal', icon: 'mail', rating: 4.7, students: 4180, teacher: { name: 'Emily 王', title: '剑桥认证口语考官' }, tags: ['商务写作', '邮件'], bestseller: false, published: false, sales: 4180, createdAt: '2026-06-14' },
    { id: 11, title: '手机摄影进阶：拍出刷爆朋友圈的城市夜景', subtitle: '不换设备也能出大片，掌握光线、构图与手机后期', categoryId: 6, level: '入门', price: 139, originalPrice: 229, cover: 'ink', icon: 'camera', rating: 4.8, students: 11050, teacher: { name: '林远', title: '城市纪实摄影师' }, tags: ['手机摄影', '夜景'], bestseller: false, published: true, sales: 11050, createdAt: '2026-02-02' },
    { id: 12, title: '剪映专业版实战：3 天做出 10 万播放的短视频', subtitle: '脚本、剪辑、封面、发布，完整复刻一条爆款视频的诞生', categoryId: 6, level: '进阶', price: 159, originalPrice: 259, cover: 'coral', icon: 'video', rating: 4.7, students: 13760, teacher: { name: '林远', title: '城市纪实摄影师' }, tags: ['剪辑', '短视频'], bestseller: true, published: true, sales: 13760, createdAt: '2026-04-18' },
    { id: 13, title: 'AI 绘画入门：用 Midjourney 做商业海报', subtitle: '从提示词到成品输出，10 个可直接复用的商业场景', categoryId: 2, level: '入门', price: 299, originalPrice: 499, cover: 'peach', icon: 'sparkles', rating: 4.9, students: 1230, teacher: { name: '陈可欣', title: '前蚂蚁集团体验设计师' }, tags: ['AI 绘画', 'Midjourney'], bestseller: false, published: false, sales: 1230, createdAt: '2026-12-05' },
  ];

  const students = [
    { id: 1, nickname: '林小满', realName: '林小满', phone: '138****6621', email: 'linxm@example.com', level: '会员', coursesCount: 3, totalSpent: 577, registeredAt: '2026-10-08 20:14', lastActiveAt: '2026-12-30 21:06', status: 'active' },
    { id: 2, nickname: '阿泽', realName: '王泽宇', phone: '139****0231', email: 'wangzy@example.com', level: 'VIP', coursesCount: 9, totalSpent: 3248, registeredAt: '2026-03-02 09:40', lastActiveAt: '2026-12-31 08:12', status: 'active' },
    { id: 3, nickname: '柚子茶', realName: '李柚', phone: '136****8845', email: 'liyou@example.com', level: '普通', coursesCount: 2, totalSpent: 328, registeredAt: '2026-11-21 14:22', lastActiveAt: '2026-12-29 22:31', status: 'active' },
    { id: 4, nickname: '麦兜', realName: '陈麦', phone: '137****1120', email: 'chenmai@example.com', level: '会员', coursesCount: 5, totalSpent: 1246, registeredAt: '2026-07-19 11:05', lastActiveAt: '2026-12-30 19:48', status: 'active' },
    { id: 5, nickname: '江屿', realName: '周屿', phone: '135****7766', email: 'zhouyu@example.com', level: 'VIP', coursesCount: 12, totalSpent: 5198, registeredAt: '2026-01-15 10:30', lastActiveAt: '2026-12-31 07:55', status: 'active' },
    { id: 6, nickname: '小鹿乱撞', realName: '陆彤', phone: '158****3341', email: 'lutong@example.com', level: '普通', coursesCount: 1, totalSpent: 199, registeredAt: '2026-12-18 22:10', lastActiveAt: '2026-12-28 16:20', status: 'active' },
    { id: 7, nickname: '半糖去冰', realName: '苏甜', phone: '150****9087', email: 'sutian@example.com', level: '会员', coursesCount: 4, totalSpent: 876, registeredAt: '2026-09-03 18:44', lastActiveAt: '2026-12-27 20:02', status: 'active' },
    { id: 8, nickname: '陈一二', realName: '陈曦', phone: '186****4523', email: 'chenxi@example.com', level: '普通', coursesCount: 1, totalSpent: 129, registeredAt: '2026-12-22 08:15', lastActiveAt: '2026-12-30 12:40', status: 'active' },
    { id: 9, nickname: '一颗白菜', realName: '白露', phone: '133****2210', email: 'bailu@example.com', level: 'VIP', coursesCount: 7, totalSpent: 2876, registeredAt: '2026-04-26 16:00', lastActiveAt: '2026-12-29 09:10', status: 'active' },
    { id: 10, nickname: '茶泡饭', realName: '范宁', phone: '131****5566', email: 'fanning@example.com', level: '普通', coursesCount: 0, totalSpent: 0, registeredAt: '2026-12-30 10:05', lastActiveAt: '2026-12-30 10:05', status: 'active' },
    { id: 11, nickname: '夜航星', realName: '邢远', phone: '132****9988', email: 'xingyuan@example.com', level: '会员', coursesCount: 3, totalSpent: 847, registeredAt: '2026-08-11 21:30', lastActiveAt: '2026-12-26 23:15', status: 'disabled' },
    { id: 12, nickname: '西西里', realName: '沈黎', phone: '155****0032', email: 'shenli@example.com', level: '普通', coursesCount: 2, totalSpent: 368, registeredAt: '2026-10-30 13:20', lastActiveAt: '2026-11-12 09:50', status: 'active' },
    { id: 13, nickname: '周周', realName: '周宁', phone: '156****7711', email: 'zhoun@example.com', level: 'VIP', coursesCount: 6, totalSpent: 2360, registeredAt: '2026-02-14 15:45', lastActiveAt: '2026-12-31 09:20', status: 'active' },
    { id: 14, nickname: '木木夕', realName: '林夕', phone: '157****6600', email: 'linxi@example.com', level: '会员', coursesCount: 3, totalSpent: 727, registeredAt: '2026-06-08 10:10', lastActiveAt: '2026-12-25 18:30', status: 'active' },
    { id: 15, nickname: '清风徐来', realName: '徐清', phone: '159****1234', email: 'xuqing@example.com', level: '普通', coursesCount: 1, totalSpent: 159, registeredAt: '2026-12-27 19:00', lastActiveAt: '2026-12-27 19:00', status: 'disabled' },
    { id: 16, nickname: '大橙子', realName: '程澄', phone: '138****4412', email: 'chengc@example.com', level: '普通', coursesCount: 2, totalSpent: 398, registeredAt: '2026-11-05 17:25', lastActiveAt: '2026-12-30 23:10', status: 'active' },
  ];

  // 订单：id 规则 KO + yyyymmdd + 3 位序号
  const orders = [
    { id: 'KO202612310036', studentId: 13, courseId: 6, amount: 599, payMethod: '支付宝', status: 'paid', createdAt: '2026-12-31 09:21', paidAt: '2026-12-31 09:21' },
    { id: 'KO202612310035', studentId: 2, courseId: 13, amount: 299, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-31 08:16', paidAt: '2026-12-31 08:16' },
    { id: 'KO202612300034', studentId: 1, courseId: 3, amount: 169, payMethod: '微信支付', status: 'pending', createdAt: '2026-12-30 21:02', paidAt: null },
    { id: 'KO202612300033', studentId: 16, courseId: 12, amount: 159, payMethod: '苹果支付', status: 'paid', createdAt: '2026-12-30 23:10', paidAt: '2026-12-30 23:10' },
    { id: 'KO202612300032', studentId: 10, courseId: 8, amount: 99, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-30 10:07', paidAt: '2026-12-30 10:07' },
    { id: 'KO202612290031', studentId: 5, courseId: 4, amount: 499, payMethod: '支付宝', status: 'paid', createdAt: '2026-12-29 15:42', paidAt: '2026-12-29 15:42' },
    { id: 'KO202612290030', studentId: 3, courseId: 12, amount: 159, payMethod: '微信支付', status: 'refunded', createdAt: '2026-12-29 22:28', paidAt: '2026-12-29 22:28' },
    { id: 'KO202612280029', studentId: 6, courseId: 1, amount: 199, payMethod: '苹果支付', status: 'paid', createdAt: '2026-12-28 16:20', paidAt: '2026-12-28 16:20' },
    { id: 'KO202612270028', studentId: 15, courseId: 12, amount: 159, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-27 19:02', paidAt: '2026-12-27 19:02' },
    { id: 'KO202612270027', studentId: 4, courseId: 11, amount: 139, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-27 10:55', paidAt: '2026-12-27 10:55' },
    { id: 'KO202612250026', studentId: 14, courseId: 7, amount: 129, payMethod: '支付宝', status: 'paid', createdAt: '2026-12-25 18:33', paidAt: '2026-12-25 18:33' },
    { id: 'KO202612240025', studentId: 7, courseId: 3, amount: 169, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-24 20:19', paidAt: '2026-12-24 20:19' },
    { id: 'KO202612220024', studentId: 1, courseId: 5, amount: 249, payMethod: '支付宝', status: 'paid', createdAt: '2026-12-22 20:36', paidAt: '2026-12-22 20:36' },
    { id: 'KO202612200023', studentId: 9, courseId: 2, amount: 399, payMethod: '微信支付', status: 'paid', createdAt: '2026-12-20 11:08', paidAt: '2026-12-20 11:08' },
    { id: 'KO202612180022', studentId: 2, courseId: 6, amount: 599, payMethod: '支付宝', status: 'paid', createdAt: '2026-12-18 09:47', paidAt: '2026-12-18 09:47' },
    { id: 'KO202612120021', studentId: 1, courseId: 9, amount: 199, payMethod: '苹果支付', status: 'refunded', createdAt: '2026-12-12 09:18', paidAt: '2026-12-12 09:18' },
    { id: 'KO202611280020', studentId: 1, courseId: 7, amount: 129, payMethod: '微信支付', status: 'paid', createdAt: '2026-11-28 21:45', paidAt: '2026-11-28 21:45' },
    { id: 'KO202610080019', studentId: 1, courseId: 1, amount: 199, payMethod: '微信支付', status: 'paid', createdAt: '2026-10-08 20:20', paidAt: '2026-10-08 20:20' },
  ];

  const reviews = [
    { id: 1, courseId: 1, studentId: 2, rating: 5, content: '讲得很细，跟着做完项目后真的能自己处理 Excel 数据了，作业批改也很认真。', createdAt: '2026-12-18' },
    { id: 2, courseId: 1, studentId: 5, rating: 5, content: '零基础友好，每节课十几分钟不累，推荐给想转数据分析的同学。', createdAt: '2026-12-02' },
    { id: 3, courseId: 1, studentId: 9, rating: 4, content: '内容扎实，就是希望后面能加一些练习题的参考答案。', createdAt: '2026-11-20' },
    { id: 4, courseId: 2, studentId: 4, rating: 5, content: '权限和动态路由那几章讲得特别清楚，已经用到公司项目里了。', createdAt: '2026-12-25' },
    { id: 5, courseId: 3, studentId: 7, rating: 5, content: '从组件到自动布局一气呵成，现在做设计稿效率至少翻倍。', createdAt: '2026-12-09' },
    { id: 6, courseId: 5, studentId: 13, rating: 4, content: 'Tableau 部分很实用，SQL 入门稍微有点快，适合有一点基础的。', createdAt: '2026-12-21' },
    { id: 7, courseId: 6, studentId: 5, rating: 5, content: '推荐系统从原理到代码都有，课后自己复现了一遍，收获很大。', createdAt: '2026-12-14' },
    { id: 8, courseId: 7, studentId: 16, rating: 5, content: '汇报模板直接能用，上周用结构化表达做了一次周会汇报，被老板点名表扬。', createdAt: '2026-12-27' },
    { id: 9, courseId: 12, studentId: 3, rating: 4, content: '剪映操作讲得很清楚，案例有点少，希望多加几条不同类型的爆款拆解。', createdAt: '2026-12-29' },
    { id: 10, courseId: 11, studentId: 8, rating: 5, content: '夜景那节课改变了我对手机摄影的看法，现在出门必带三脚架。', createdAt: '2026-12-23' },
  ];

  const dashboard = {
    todayRevenue: 28640, todayRevenueDelta: 12.4,
    totalRevenue: 1286500, totalRevenueDelta: 8.2,
    newStudents: 186, newStudentsDelta: -3.1,
    completionRate: 68.5, completionRateDelta: 2.3,
    activeStudents: 9340,
    revenueTrend: [
      { date: '12-17', amount: 18200 }, { date: '12-18', amount: 22100 }, { date: '12-19', amount: 19800 },
      { date: '12-20', amount: 26400 }, { date: '12-21', amount: 20300 }, { date: '12-22', amount: 24150 },
      { date: '12-23', amount: 21700 }, { date: '12-24', amount: 28900 }, { date: '12-25', amount: 31200 },
      { date: '12-26', amount: 27600 }, { date: '12-27', amount: 24800 }, { date: '12-28', amount: 21300 },
      { date: '12-29', amount: 25400 }, { date: '12-30', amount: 23100 }, { date: '12-31', amount: 28640 },
    ],
    categoryDistribution: [
      { name: '编程开发', value: 42 }, { name: '设计创意', value: 23 }, { name: '数据分析', value: 15 },
      { name: '职场技能', value: 10 }, { name: '语言学习', value: 6 }, { name: '摄影剪辑', value: 4 },
    ],
    topCourseIds: [8, 12, 1, 2, 11],
  };

  // ---- 章节目录：确定性伪随机生成，保证每次打开一致 ----
  function seeded(seed) {
    let s = seed * 7919 + 17;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  const chapterNames = {
    1: ['环境搭建与学习路线', '核心语法与数据结构', '函数、模块与工程化', '文件读写与数据处理', '实战项目：需求拆解', '实战项目：核心功能开发', '总结与进阶路线'],
    2: ['设计基础与审美训练', '工具核心功能详解', '组件与设计系统', '真实项目拆解', '作品集与提案技巧'],
    3: ['数据思维与问题定义', 'SQL 基础到进阶', '数据清洗与建模', '可视化与看板搭建', '业务案例复盘'],
    4: ['认知升级：重新理解效率', '核心方法与工具', '场景实战：工作与生活', '习惯养成与长期主义'],
    5: ['发音与听力基础', '高频场景表达', '进阶：复杂情境沟通', '实战演练与反馈'],
    6: ['器材与基础设置', '光线、构图与色彩', '后期与剪辑实战', '作品打磨与发布'],
  };
  const specialChapters = {
    1: ['开课前必看：环境搭建与学习路线', 'Python 基础语法：变量、数据类型与控制流', '函数与模块：写出可复用的代码', '文件与数据处理：CSV / Excel / JSON', 'Pandas 实战：清洗 10 万行销售数据', '数据可视化：用 Matplotlib 做出专业图表', '毕业项目：搭建个人财务分析工具'],
  };
  const lessonTopics = {
    1: ['课程导读与学习方法', '知识点精讲', '代码演示', '常见错误排查', '随堂练习', '课后作业讲解'],
    2: ['设计原理讲解', '工具操作演示', '案例临摹', '作业点评', '阶段小结'],
    3: ['概念讲解', 'SQL 查询演示', '数据练习', '看板搭建演示', '业务解读'],
    4: ['方法讲解', '真实案例分享', '模板使用演示', '练习与复盘'],
    5: ['发音要点', '跟读练习', '场景对话', '表达反馈'],
    6: ['参数设置演示', '实拍案例', '后期调色演示', '作品复盘'],
  };
  const courseChapters = {};
  courses.forEach((c, idx) => {
    const rnd = seeded(c.id + idx * 3);
    const names = specialChapters[c.id] || chapterNames[c.categoryId];
    const topics = lessonTopics[c.categoryId];
    const list = c.level === '高级' ? names.concat(['进阶专题与行业前沿']) : names;
    let total = 0; let totalSec = 0;
    courseChapters[c.id] = list.map((name, ci) => {
      const count = 4 + Math.floor(rnd() * 5); // 4–8 节
      const lessons = Array.from({ length: count }, (_, li) => {
        const seconds = 240 + Math.floor(rnd() * 900); // 4–19 分钟
        total++; totalSec += seconds;
        return { id: `c${c.id}-ch${ci + 1}-l${li + 1}`, title: topics[(ci + li) % topics.length], seconds, free: (ci === 0 && li === 0) || rnd() < 0.12 };
      });
      return { id: `c${c.id}-ch${ci + 1}`, title: `第 ${ci + 1} 章 · ${name}`, lessons };
    });
    c.lessons = total;
    const h = Math.floor(totalSec / 3600); const m = Math.round((totalSec % 3600) / 60);
    c.duration = h ? `${h} 小时 ${m} 分` : `${m} 分钟`;
  });

  window.DB = { categories, courses, students, orders, reviews, dashboard, courseChapters };
})();
