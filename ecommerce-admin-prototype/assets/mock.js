/* mock.js —— 演示数据单一来源（所有页面共用；跨页数据保持一致）
   所有数据由确定性伪随机生成，刷新后保持一致。禁止在页面中散落写死数据。 */
(function () {
  let seed = 20261231;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const pad = n => String(n).padStart(2, '0');
  const NOW = new Date(); NOW.setHours(10, 30, 0, 0);
  const H = 3600e3, D = 24 * H;
  function ts(t) { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; }
  const ago = h => ts(NOW.getTime() - h * H);
  const agoDay = d => ts(NOW.getTime() - d * D);

  /* ---------- 字典 ---------- */
  const dict = {
    orderStatus: { pending_pay: '待付款', pending_ship: '待发货', shipped: '已发货', completed: '已完成', closed: '已关闭' },
    orderStatusColor: { pending_pay: 'orange', pending_ship: 'blue', shipped: 'blue', completed: 'green', closed: 'gray' },
    productStatus: { on: '在售中', off: '已下架', out: '已售罄' },
    productStatusColor: { on: 'green', off: 'gray', out: 'red' },
    afterSaleType: { refund: '仅退款', return: '退货退款', exchange: '换货' },
    afterSaleStatus: { pending: '待处理', approved: '已同意', rejected: '已拒绝', done: '已完成' },
    afterSaleStatusColor: { pending: 'orange', approved: 'blue', rejected: 'red', done: 'green' },
    level: { 1: '普通会员', 2: '银卡会员', 3: '金卡会员', 4: '黑卡会员' },
    levelColor: { 1: 'gray', 2: 'blue', 3: 'orange', 4: 'red' },
    couponType: { full: '满减券', discount: '折扣券', random: '随机券' },
    payMethod: { wechat: '微信支付', alipay: '支付宝', balance: '余额支付', unionpay: '银联云闪付' },
    shipmentStatus: { pickup: '已揽收', transit: '运输中', delivered: '已签收' },
    shipmentStatusColor: { pickup: 'orange', transit: 'blue', delivered: 'green' },
    txnType: { income: '销售收入', refund: '退款支出', withdraw: '提现', fee: '平台服务费' },
    txnTypeColor: { income: 'green', refund: 'red', withdraw: 'blue', fee: 'gray' },
    freightType: { weight: '按重量计费', piece: '按件计费' }
  };

  /* ---------- 分类 ---------- */
  const categories = [
    { id: 'c1', name: '数码电器', icon: 'smartphone', sort: 1, status: 1, children: [{ id: 'c1-1', name: '手机配件', icon: 'smartphone', sort: 1, status: 1, productCount: 4 }, { id: 'c1-2', name: '智能设备', icon: 'zap', sort: 2, status: 1, productCount: 3 }, { id: 'c1-3', name: '电脑外设', icon: 'monitor', sort: 3, status: 1, productCount: 3 }] },
    { id: 'c2', name: '家居生活', icon: 'archive', sort: 2, status: 1, children: [{ id: 'c2-1', name: '厨房用品', icon: 'coffee', sort: 1, status: 1, productCount: 5 }, { id: 'c2-2', name: '灯具照明', icon: 'zap', sort: 2, status: 1, productCount: 1 }, { id: 'c2-3', name: '收纳整理', icon: 'layers', sort: 3, status: 1, productCount: 2 }] },
    { id: 'c3', name: '服饰鞋包', icon: 'shopping-bag', sort: 3, status: 1, children: [{ id: 'c3-1', name: '男装', icon: 'user', sort: 1, status: 1, productCount: 1 }, { id: 'c3-2', name: '女装', icon: 'user', sort: 2, status: 1, productCount: 2 }, { id: 'c3-3', name: '箱包', icon: 'shopping-bag', sort: 3, status: 1, productCount: 1 }] },
    { id: 'c4', name: '食品饮料', icon: 'gift', sort: 4, status: 1, children: [{ id: 'c4-1', name: '休闲零食', icon: 'gift', sort: 1, status: 1, productCount: 1 }, { id: 'c4-2', name: '冲调饮品', icon: 'coffee', sort: 2, status: 1, productCount: 1 }] },
    { id: 'c5', name: '美妆个护', icon: 'star', sort: 5, status: 0, children: [{ id: 'c5-1', name: '护肤', icon: 'star', sort: 1, status: 1, productCount: 2 }, { id: 'c5-2', name: '彩妆', icon: 'star', sort: 2, status: 1, productCount: 1 }] },
    { id: 'c6', name: '母婴亲子', icon: 'gift', sort: 6, status: 1, children: [{ id: 'c6-1', name: '玩具益智', icon: 'layers', sort: 1, status: 1, productCount: 1 }, { id: 'c6-2', name: '婴儿用品', icon: 'inbox', sort: 2, status: 1, productCount: 2 }] }
  ];

  /* ---------- 商品 ---------- */
  const palette = [['#4f7cf0', '#6f98ff'], ['#f08a5d', '#f6b28b'], ['#3fbf8f', '#6cd9b0'], ['#f4b63f', '#f8d06e'], ['#8a6ff0', '#a98cff'], ['#f06a8a', '#f79ab2'], ['#2bb3c0', '#5fd2dc'], ['#5c6bc0', '#7e8ad6'], ['#e07b39', '#eba96c'], ['#4caf7d', '#7ccba0'], ['#d9534f', '#e58885'], ['#607d8b', '#90a4ae']];
  // [名称, 分类id, 价格, 库存, 销量, 状态, 规格列表, 重量g]
  const P = [
    ['无线蓝牙耳机 Pro', 'c1-1', 299, 523, 1864, 'on', ['曜石黑 / 标准版', '冰霜白 / 标准版', '星空蓝 / 高配版'], 120],
    ['智能手环 S3', 'c1-2', 199, 0, 2310, 'out', ['黑色 / 标准版', '蓝色 / 标准版'], 60],
    ['机械键盘 87键', 'c1-3', 399, 148, 963, 'on', ['红轴 / 白色', '茶轴 / 黑色', '青轴 / 黑色'], 780],
    ['桌面升降支架', 'c1-3', 159, 320, 1240, 'on', ['铝合金 / 银色'], 950],
    ['无线充电器 15W', 'c1-1', 89, 812, 3260, 'on', ['白色 / 单线圈', '黑色 / 双线圈'], 180],
    ['智能门锁 X1', 'c1-2', 1299, 46, 318, 'on', ['深空灰 / 指纹版', '香槟金 / 人脸版'], 2400],
    ['便携咖啡机', 'c2-1', 459, 96, 540, 'on', ['雾灰色'], 1200],
    ['北欧风陶瓷马克杯', 'c2-1', 59, 1240, 4120, 'on', ['350ml / 雾白', '350ml / 墨绿', '450ml / 雾白'], 320],
    ['智能台灯 护眼款', 'c2-2', 239, 210, 1570, 'on', ['白色 / 触控版'], 1100],
    ['保温杯 500ml', 'c2-1', 129, 640, 2890, 'on', ['樱花粉', '太空银', '静谧蓝'], 380],
    ['空气炸锅 5L', 'c2-1', 499, 35, 806, 'on', ['黑色 / 触屏版'], 4200],
    ['便携榨汁杯', 'c2-1', 79, 430, 1975, 'on', ['绿色 / 300ml', '白色 / 300ml'], 420],
    ['桌面绿萝盆栽', 'c2-3', 39, 260, 1120, 'on', ['含陶瓷盆'], 900],
    ['多层收纳架', 'c2-3', 129, 0, 734, 'out', ['三层 / 白色', '三层 / 原木色'], 1600],
    ['轻薄羽绒服', 'c3-2', 699, 86, 412, 'on', ['米白 / M', '米白 / L', '黑色 / L', '黑色 / XL'], 680],
    ['防晒渔夫帽', 'c3-2', 69, 380, 1654, 'on', ['米色', '黑色'], 90],
    ['运动跑步鞋', 'c3-1', 469, 0, 728, 'off', ['白色 / 42', '白色 / 44', '黑色 / 43'], 620],
    ['帆布托特包', 'c3-3', 119, 290, 1310, 'on', ['米白 / 大号', '藏青 / 大号'], 450],
    ['真丝眼罩 礼盒装', 'c5-1', 169, 150, 620, 'on', ['香槟色', '墨绿色'], 110],
    ['防晒霜 SPF50+', 'c5-1', 129, 420, 2140, 'on', ['50ml'], 110],
    ['丝绒哑光口红', 'c5-2', 159, 230, 986, 'on', ['#301 砖红色', '#302 枫叶红', '#303 豆沙色'], 60],
    ['儿童益智积木 120粒', 'c6-1', 189, 130, 1032, 'on', ['经典款', '城市系列'], 1500],
    ['婴儿恒温壶 1.2L', 'c6-2', 259, 74, 512, 'on', ['白色'], 1300],
    ['儿童保温杯 吸管款', 'c6-2', 99, 0, 1420, 'off', ['恐龙绿', '小熊粉'], 260],
    ['坚果礼盒 8 袋装', 'c4-1', 158, 560, 1880, 'on', ['混合坚果 / 1.5kg'], 1600],
    ['速溶黑咖啡 30条', 'c4-2', 69, 980, 3560, 'on', ['原味', '拿铁味'], 330]
  ];
  const findCat = id => { for (const c of categories) { if (c.id === id) return [c.name, c.name]; for (const s of c.children) if (s.id === id) return [c.name, s.name]; } return ['', '']; };
  const products = P.map((p, i) => {
    const [catName, subName] = findCat(p[1]);
    const col = palette[i % palette.length];
    const skus = p[6].map((spec, j) => ({ id: `sku-${i + 1}-${j + 1}`, spec, price: j === p[6].length - 1 && p[6].length > 2 ? p[2] + 40 : p[2], stock: Math.round(p[3] / p[6].length) + (j === 0 ? p[3] % p[6].length : 0), sales: Math.round(p[4] / p[6].length) + ri(-40, 40) }));
    return { id: i + 1, name: p[0], sn: `SP-2026-${pad(i + 1).padStart(4, '0')}`, categoryId: p[1], categoryName: catName, subCategoryName: subName, price: p[2], stock: p[3], sales: p[4], status: p[5], cover: { from: col[0], to: col[1], label: p[0].slice(0, 2) }, weight: p[7], createdAt: agoDay(ri(40, 300)), skus };
  });
  const prodById = id => products.find(p => p.id === Number(id)) || products[0];

  /* ---------- 会员 ---------- */
  const NICK = ['星河漫步', '一只小鹿', 'Luna', '早起的虫儿', '阿柴', '柚子茶', '麦兜妈妈', '江畔何人', '热可可', '半糖去冰', '程序员小王', '云朵棉花糖', '老张', '橘子汽水', '安然', '周小姐', '北方的狼', '夏日限定', '木木', '小鹿乱撞'];
  const REAL = ['陈星', '陆晓', '卢娜', '周晨', '柴进', '林柚', '许麦', '江帆', '周可', '宋糖', '王小明', '苏云', '张建国', '朱奇', '李安', '周文文', '赵磊', '夏一', '沐沐', '鹿鸣'];
  const TAGS = [{ text: '高价值', color: 'orange' }, { text: '新客', color: 'blue' }, { text: '复购王', color: 'green' }, { text: '价格敏感', color: 'gray' }, { text: 'VIP', color: 'red' }];
  const ADDRESSES = [['浙江省 杭州市 西湖区 文三路 138 号 2 幢 501 室'], ['广东省 深圳市 南山区 科技园南区 8 栋 1203'], ['北京市 朝阳区 望京 阜通东大街 6 号院 3 号楼 802'], ['上海市 浦东新区 张江 高科中路 2988 号 1102'], ['四川省 成都市 高新区 天府三街 199 号 12 层'], ['江苏省 南京市 鼓楼区 中山北路 88 号 1501'], ['湖北省 武汉市 洪山区 光谷大道 77 号 902'], ['陕西省 西安市 雁塔区 高新一路 25 号 1803'], ['山东省 青岛市 市南区 香港中路 76 号 601'], ['福建省 厦门市 思明区 软件园二期 23 号 301']];
  const PHONES = ['139', '138', '136', '158', '186', '187', '135', '177'];
  const memPhone = () => `${pick(PHONES)}****${ri(1000, 9999)}`;
  const fullPhone = () => `${pick(PHONES)}${ri(10000000, 99999999)}`;
  const members = NICK.map((n, i) => {
    const lv = i < 3 ? 4 : i < 7 ? 3 : i < 13 ? 2 : 1;
    const orderCount = ri(2, 86); const totalSpend = Math.round(orderCount * ri(150, 420));
    return { id: i + 1, nickname: n, realName: REAL[i], phone: memPhone(), email: `user${1001 + i}@example.com`, level: lv, points: totalSpend, balance: Math.round(rnd() * 3200) / 100, orderCount, totalSpend, registeredAt: agoDay(ri(20, 700)), lastLoginAt: ago(ri(1, 400)), status: i === 16 ? 'disabled' : 'normal', tags: [TAGS[i % 5], TAGS[(i + 2) % 5]], addresses: [{ name: REAL[i], phone: fullPhone(), full: ADDRESSES[i % 10][0] }] };
  });

  /* ---------- 订单 ---------- */
  const COMPANIES = [{ id: 'sf', name: '顺丰速运', code: 'SF' }, { id: 'zt', name: '中通快递', code: 'ZT' }, { id: 'yto', name: '圆通速递', code: 'YTO' }, { id: 'jd', name: '京东物流', code: 'JD' }];
  const DEST = ['杭州市', '深圳市', '北京市', '上海市', '成都市'];
  function traces(company, startH) {
    const city = pick(['广州', '义乌', '东莞', '宁波']);
    const dest = pick(DEST);
    return [
      { time: ago(startH), text: `${company.name} 已揽收快件，揽件员：王师傅` },
      { time: ago(startH - 6), text: `快件已从【${city}】发出，下一站【${dest}转运中心】` },
      { time: ago(startH - 20), text: `快件已到达【${dest}】分拨中心，正在分拣` },
      { time: ago(startH - 44), text: `快件已到达【${dest}】派送网点，派送员：李文 ${138}${ri(10000000, 99999999)}` },
      { time: ago(startH - 50), text: `快件已签收，签收人：本人（丰巢代收），感谢使用${company.name}` }
    ];
  }
  const STATUS_POOL = ['pending_pay', 'pending_pay', 'pending_pay', 'pending_pay', 'pending_pay', 'pending_ship', 'pending_ship', 'pending_ship', 'pending_ship', 'pending_ship', 'pending_ship', 'pending_ship', 'pending_ship', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'shipped', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'completed', 'closed', 'closed', 'closed'];
  const orders = [];
  for (let i = 0; i < STATUS_POOL.length; i++) {
    const status = STATUS_POOL[i];
    const created = 2 + i * 19 + ri(0, 12); // 小时前
    const m = members[i % 20];
    const nItems = ri(1, 3);
    const items = []; const used = new Set();
    for (let k = 0; k < nItems; k++) { let p = pick(products); while (used.has(p.id)) p = pick(products); used.add(p.id); const sku = p.skus[0]; items.push({ productId: p.id, name: p.name, spec: sku.spec, price: sku.price, qty: ri(1, 3), image: p.cover }); }
    const amount = items.reduce((s, it) => s + it.price * it.qty, 0);
    const freight = amount >= 99 ? 0 : 10;
    const payMethod = pick(['wechat', 'alipay', 'wechat', 'balance', 'alipay']);
    const createdStr = ago(created);
    const o = { id: `SO${createdStr.slice(0, 10).replace(/-/g, '')}${String(1001 + i).slice(-4)}`, memberId: m.id, memberName: m.nickname, items, amount, discount: status === 'closed' ? 0 : (i % 4 === 0 ? 20 : 0), freight, payAmount: amount + freight - (i % 4 === 0 ? 20 : 0), status, payMethod, createdAt: createdStr, payTime: null, address: { name: m.realName, phone: m.addresses[0].phone, full: `${ADDRESSES[i % 10][0]}` }, remark: i % 7 === 0 ? '麻烦放快递柜，谢谢。' : (i % 9 === 0 ? '发票抬头：杭州云商科技有限公司' : ''), logistics: null, invoice: i % 9 === 0 ? { type: '增值税普通发票', title: '杭州云商科技有限公司' } : null };
    if (status !== 'pending_pay' && status !== 'closed') o.payTime = ago(created - ri(0, 1));
    if (status === 'shipped' || status === 'completed') { const c = pick(COMPANIES); const startH = status === 'completed' ? 5 * 24 + ri(0, 72) : ri(6, 40); o.logistics = { company: c.name, code: c.code, no: `${c.code}${ri(100000000000, 999999999999)}`, traces: status === 'completed' ? traces(c, startH) : traces(c, 0).slice(0, 3).map((t, idx) => ({ time: ago(startH - idx * 8), text: t.text })) }; }
    orders.push(o);
  }
  const shipments = orders.filter(o => o.logistics).map((o, i) => ({ id: `SH${10001 + i}`, orderId: o.id, company: o.logistics.company, no: o.logistics.no, status: o.status === 'completed' ? 'delivered' : (i % 2 ? 'transit' : 'pickup'), updatedAt: o.logistics.traces[o.logistics.traces.length - 1].time, traces: o.logistics.traces, receiver: o.address.name, phone: o.address.phone }));

  /* ---------- 售后 ---------- */
  const AS = [['return', 'pending'], ['refund', 'pending'], ['exchange', 'pending'], ['return', 'approved'], ['refund', 'approved'], ['return', 'rejected'], ['exchange', 'done'], ['refund', 'done'], ['return', 'done'], ['refund', 'pending'], ['return', 'pending'], ['exchange', 'approved']];
  const REASONS = ['尺码不合适，申请换码', '商品与描述不符', '七天无理由退货', '商品有轻微磕碰', '发货太慢，不想要了', '收到商品缺少配件'];
  const afterSales = AS.map((s, i) => { const o = orders[10 + i]; const it = o.items[0]; return { id: `AS${String(20261201 + i)}`, type: s[0], orderId: o.id, memberId: o.memberId, memberName: o.memberName, productId: it.productId, productName: it.name, spec: it.spec, image: it.image, reason: REASONS[i % 6], amount: it.price * it.qty, status: s[1], createdAt: ago(6 + i * 9), note: i === 5 ? '用户已寄回商品，物流单号 SF1234567890' : '' }; });

  /* ---------- 库存 ---------- */
  const warehouses = [{ id: 'wh-sh', name: '上海中心仓' }, { id: 'wh-sz', name: '深圳华南仓' }, { id: 'wh-cd', name: '成都西南仓' }];
  const stocks = []; const stockFlows = [];
  products.forEach(p => {
    const wids = p.id % 3 === 0 ? ['wh-sh', 'wh-sz'] : [pick(['wh-sh', 'wh-sz', 'wh-cd'])];
    wids.forEach((w, wi) => {
      const qty = wi === 0 ? p.stock : ri(0, Math.max(1, p.stock));
      stocks.push({ skuId: p.skus[0].id, productId: p.id, productName: p.name, spec: p.skus[0].spec, warehouseId: w, qty, locked: qty > 20 ? ri(0, 12) : 0, alertQty: 50, image: p.cover });
    });
  });
  for (let i = 0; i < 18; i++) { const s = pick(stocks); const type = i % 3 === 0 ? 'out' : 'in'; stockFlows.push({ id: `FL${2001 + i}`, time: ago(3 + i * 7), type, productName: s.productName, spec: s.spec, qty: ri(10, 200), operator: pick(['林晓婷', '赵子昂', '孙敏']), warehouseId: s.warehouseId, remark: type === 'in' ? '采购入库 · PO2026' + ri(1000, 9999) : '订单出库 · ' + pick(orders).id }); }

  /* ---------- 物流 ---------- */
  const logisticsCompanies = [{ id: 'sf', name: '顺丰速运', code: 'SF', enabled: true }, { id: 'zt', name: '中通快递', code: 'ZT', enabled: true }, { id: 'yto', name: '圆通速递', code: 'YTO', enabled: true }, { id: 'jd', name: '京东物流', code: 'JD', enabled: false }, { id: 'ems', name: 'EMS 特快', code: 'EMS', enabled: false }];
  const freightTemplates = [{ id: 'ft1', name: '全国通用模板', type: 'weight', firstWeight: 1, firstFee: 10, continueWeight: 1, continueFee: 2, enabled: true }, { id: 'ft2', name: '江浙沪包邮模板', type: 'piece', firstWeight: 0, firstFee: 0, continueWeight: 0, continueFee: 0, enabled: true }, { id: 'ft3', name: '偏远地区补差模板', type: 'weight', firstWeight: 1, firstFee: 18, continueWeight: 1, continueFee: 6, enabled: false }];

  /* ---------- 营销 ---------- */
  const coupons = [
    { id: 'cp1', name: '新人专享满 99 减 20', type: 'full', value: 20, minSpend: 99, total: 5000, received: 3268, used: 1894, validFrom: agoDay(30), validTo: agoDay(-30), status: 'enabled' },
    { id: 'cp2', name: '数码季满 599 减 80', type: 'full', value: 80, minSpend: 599, total: 2000, received: 1204, used: 562, validFrom: agoDay(10), validTo: agoDay(-20), status: 'enabled' },
    { id: 'cp3', name: '全场 9 折优惠券', type: 'discount', value: 9, minSpend: 0, total: 3000, received: 2980, used: 1420, validFrom: agoDay(60), validTo: agoDay(-1), status: 'enabled' },
    { id: 'cp4', name: '年货节随机立减', type: 'random', value: 88, minSpend: 199, total: 8000, received: 2155, used: 310, validFrom: agoDay(5), validTo: agoDay(-25), status: 'enabled' },
    { id: 'cp5', name: '会员日满 199 减 30', type: 'full', value: 30, minSpend: 199, total: 1500, received: 1500, used: 1102, validFrom: agoDay(45), validTo: agoDay(15), status: 'disabled' },
    { id: 'cp6', name: '母婴专场 85 折', type: 'discount', value: 8.5, minSpend: 0, total: 1000, received: 426, used: 158, validFrom: agoDay(3), validTo: agoDay(-27), status: 'enabled' },
    { id: 'cp7', name: '双十二满 299 减 50', type: 'full', value: 50, minSpend: 299, total: 4000, received: 4000, used: 2760, validFrom: agoDay(25), validTo: agoDay(5), status: 'disabled' },
    { id: 'cp8', name: '运费券 满 0 减 10', type: 'full', value: 10, minSpend: 0, total: 6000, received: 5210, used: 3350, validFrom: agoDay(50), validTo: agoDay(-10), status: 'enabled' }
  ];
  const campaigns = [
    { id: 'cm1', name: '年货节大促', type: '满减', rules: [{ text: '满 199 减 30' }, { text: '满 399 减 80' }, { text: '满 699 减 150' }], startAt: agoDay(5), endAt: agoDay(-25), status: 'ongoing', scope: '全品类' },
    { id: 'cm2', name: '数码配件周', type: '满减', rules: [{ text: '满 299 减 40' }, { text: '满 599 减 100' }], startAt: agoDay(10), endAt: agoDay(-4), status: 'ongoing', scope: '数码电器' },
    { id: 'cm3', name: '双十二预售', type: '定金膨胀', rules: [{ text: '定金 50 抵 100' }], startAt: agoDay(30), endAt: agoDay(18), status: 'ended', scope: '全品类' },
    { id: 'cm4', name: '会员日专享', type: '满减', rules: [{ text: '会员满 199 减 30' }], startAt: agoDay(-6), endAt: agoDay(-8), status: 'upcoming', scope: '会员专享' }
  ];
  const banners = [
    { id: 'bn1', title: '年货节主会场', position: 'home', image: { from: '#ff7a45', to: '#ffa940', label: '年货节' }, link: 'marketing.html', sort: 1, enabled: true },
    { id: 'bn2', title: '数码配件周', position: 'home', image: { from: '#1890ff', to: '#40a9ff', label: '数码周' }, link: 'products.html', sort: 2, enabled: true },
    { id: 'bn3', title: '冬季保暖专场', position: 'home', image: { from: '#36cfc9', to: '#5cdbd3', label: '保暖' }, link: 'products.html', sort: 3, enabled: true },
    { id: 'bn4', title: '母婴亲子日', position: 'category', image: { from: '#f759ab', to: '#ff85c0', label: '亲子' }, link: 'products.html', sort: 4, enabled: false },
    { id: 'bn5', title: '会员日福利', position: 'category', image: { from: '#722ed1', to: '#9254de', label: '会员日' }, link: 'members.html', sort: 5, enabled: true }
  ];

  /* ---------- 数据分析 ---------- */
  function trend(n, base, amp, offset) { const arr = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(NOW.getTime() - i * D); const wave = 1 + .25 * Math.sin(i / 3) + .12 * Math.cos(i * 1.7); const v = Math.round((base + rnd() * amp) * wave + offset); arr.push({ date: `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, gmv: v, orders: Math.round(v / 268), visitors: Math.round(v / 48) }); } return arr; }
  const catSales = [{ name: '数码电器', value: 486200 }, { name: '家居生活', value: 352800 }, { name: '服饰鞋包', value: 276400 }, { name: '食品饮料', value: 189300 }, { name: '美妆个护', value: 142600 }, { name: '母婴亲子', value: 118900 }];
  const analytics = {
    ranges: {
      '7d': { gmv: 486520, orders: 1815, visitors: 102400, conversion: 3.12, refundRate: 1.8, avgOrder: 268.1, growth: { gmv: 12.6, orders: 9.4, visitors: 6.2, conversion: 0.4, refundRate: -0.3 } },
      '30d': { gmv: 1968400, orders: 7342, visitors: 412800, conversion: 2.94, refundRate: 2.1, avgOrder: 268.1, growth: { gmv: 8.3, orders: 7.1, visitors: 11.5, conversion: -0.2, refundRate: 0.2 } },
      '90d': { gmv: 5421200, orders: 20211, visitors: 1186000, conversion: 2.72, refundRate: 2.3, avgOrder: 268.2, growth: { gmv: 21.4, orders: 18.9, visitors: 24.6, conversion: 0.1, refundRate: -0.1 } }
    },
    trend: { '7d': trend(7, 68000, 14000, 0), '30d': trend(30, 64000, 16000, 0), '90d': trend(90, 58000, 18000, 0) },
    categorySales: catSales,
    funnel: [{ name: '访问', value: 412800 }, { name: '浏览商品', value: 289600 }, { name: '加入购物车', value: 64800 }, { name: '提交订单', value: 24760 }, { name: '支付成功', value: 21530 }],
    topProducts: [1, 2, 3, 4, 5, 6, 7].map(i => { const p = products[[7, 0, 25, 23, 3, 1, 15][i - 1]]; return { id: p.id, name: p.name, gmv: p.sales * p.price, qty: p.sales, growth: ri(-15, 45) }; }),
    memberGrowth: trend(30, 380, 220, 0).map(t => ({ date: t.date, newMembers: t.gmv % 600 + 80, active: t.visitors % 9000 + 2000 })),
    regionSales: [{ name: '广东', value: 18.6 }, { name: '浙江', value: 15.2 }, { name: '江苏', value: 12.4 }, { name: '上海', value: 9.8 }, { name: '北京', value: 9.1 }, { name: '山东', value: 6.3 }, { name: '四川', value: 5.7 }, { name: '其他', value: 22.9 }],
    devices: [{ name: '移动端', value: 72 }, { name: '桌面端', value: 21 }, { name: '小程序', value: 7 }]
  };

  /* ---------- 财务 ---------- */
  const transactions = []; const TX_STATUS = ['done', 'done', 'done', 'done', 'pending'];
  for (let i = 0; i < 30; i++) { const type = i % 9 === 4 ? 'refund' : i % 11 === 7 ? 'fee' : i % 13 === 9 ? 'withdraw' : 'income'; const o = orders[i % 36]; const amount = type === 'income' ? o.payAmount : type === 'refund' ? Math.round(o.payAmount * .6) : type === 'fee' ? -Math.round(o.payAmount * .006 * 100) / 100 : -20000; transactions.push({ id: `TX${20261201001 + i}`, time: ago(2 + i * 15), type, amount, orderId: type === 'income' || type === 'refund' || type === 'fee' ? o.id : '', method: type === 'withdraw' ? '对公账户' : pick(['微信支付', '支付宝', '余额支付']), status: type === 'withdraw' ? (i % 5 ? 'done' : 'pending') : TX_STATUS[i % 5], remark: type === 'income' ? '订单收入' : type === 'refund' ? '售后退款' : type === 'fee' ? '交易手续费 0.6%' : '提现到招商银行 ****8821' }); }
  const withdrawals = [{ id: 'WD20261201', amount: 50000, account: '招商银行 尾号 8821', status: 'done', appliedAt: agoDay(28), doneAt: agoDay(27) }, { id: 'WD20261202', amount: 80000, account: '招商银行 尾号 8821', status: 'done', appliedAt: agoDay(21), doneAt: agoDay(20) }, { id: 'WD20261203', amount: 60000, account: '招商银行 尾号 8821', status: 'rejected', appliedAt: agoDay(14), doneAt: agoDay(14) }, { id: 'WD20261204', amount: 120000, account: '招商银行 尾号 8821', status: 'done', appliedAt: agoDay(7), doneAt: agoDay(6) }, { id: 'WD20261205', amount: 45000, account: '招商银行 尾号 8821', status: 'pending', appliedAt: agoDay(1), doneAt: null }];
  const statements = [['2026-12', 1968400, 41200, 11810], ['2026-11', 2213500, 48600, 13281], ['2026-10', 1876200, 39400, 11257], ['2026-09', 2031800, 45100, 12191], ['2026-08', 1752400, 36900, 10514], ['2026-07', 1689300, 35700, 10136]].map((s, i) => ({ id: 'ST' + (i + 1), month: s[0], income: s[1], refund: s[2], fee: s[3], net: s[1] - s[2] - s[3] }));

  /* ---------- 看板 ---------- */
  const dashboard = {
    kpi: { gmv: 1968400, orders: 7342, members: 20, refund: 41200 },
    kpiDelta: { gmv: 12.6, orders: 9.4, members: 18.2, refund: -3.1 },
    trend30: analytics.trend['30d'],
    categoryShare: catSales.map((c, i) => ({ name: c.name, value: c.value, color: ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#2f54eb', '#8c8c8c'][i] })),
    hotProducts: analytics.topProducts.slice(0, 6),
    todos: [{ id: 1, title: '审核 5 条待处理售后申请', time: '10 分钟前', level: 'high', link: 'after-sales.html' }, { id: 2, title: '处理 8 笔待发货订单', time: '30 分钟前', level: 'high', link: 'orders.html?status=pending_ship' }, { id: 3, title: '补充「空气炸锅 5L」库存（仅剩 35 件）', time: '1 小时前', level: 'normal', link: 'inventory.html' }, { id: 4, title: '确认「年货节大促」活动页配置', time: '2 小时前', level: 'normal', link: 'marketing.html' }, { id: 5, title: '导出 11 月对账单并发送财务', time: '昨天', level: 'normal', link: 'finance.html' }],
    notices: [{ id: 1, title: '新订单 SO20261231 已支付，等待发货', time: '5 分钟前', read: false, type: 'order', link: 'orders.html' }, { id: 2, title: '售后申请 AS20261203 等待处理', time: '20 分钟前', read: false, type: 'after-sale', link: 'after-sales.html' }, { id: 3, title: '库存预警：「智能手环 S3」已售罄', time: '1 小时前', read: false, type: 'stock', link: 'inventory.html' }, { id: 4, title: '系统将于今晚 02:00 进行例行维护', time: '3 小时前', read: true, type: 'system', link: 'settings.html' }, { id: 5, title: '本周经营周报已生成', time: '昨天', read: true, type: 'report', link: 'analytics.html' }],
    lowStock: stocks.filter(s => s.qty <= s.alertQty).length,
    pendingShip: orders.filter(o => o.status === 'pending_ship').length,
    pendingAfterSale: afterSales.filter(a => a.status === 'pending').length
  };

  /* ---------- 设置 / 个人 ---------- */
  const settings = {
    basic: { shopName: '云商严选旗舰店', contact: '林晓婷', phone: '13800138000', email: 'service@yunshang.example.com', address: '浙江省杭州市西湖区文三路 138 号', icp: '浙ICP备2026001234号', description: '专注品质好物，覆盖数码、家居、服饰、食品等全品类。' },
    pay: { wechat: { enabled: true, mchId: '1900001234', apiKey: '********************************' }, alipay: { enabled: true, appId: '2026001234567890', appId2: '' }, balance: { enabled: true } },
    notify: { newOrderSms: true, newOrderVoice: true, refundSms: true, stockAlertMail: true, stockAlertQty: 50, logisticsNotify: true }
  };
  const profile = { name: '林晓婷', username: 'admin', role: '超级管理员', email: 'xiaoting.lin@yunshang.example.com', phone: '13800138000', dept: '运营部', position: '运营负责人', joinedAt: agoDay(720), location: '浙江 杭州', bio: '负责云商严选旗舰店整体运营，专注用户体验与增长。', recent: [{ time: ago(1), action: '审核通过了售后申请 AS20261204' }, { time: ago(4), action: '编辑了商品「无线蓝牙耳机 Pro」价格' }, { time: ago(26), action: '导出了 11 月对账单' }, { time: ago(50), action: '创建了运费模板「全国通用模板」' }] };

  window.DB = { version: 3, user: { id: 1, name: profile.name, role: profile.role, username: profile.username }, dict, dashboard, categories, products, orders, shipments, afterSales, warehouses, stocks, stockFlows, logisticsCompanies, freightTemplates, members, coupons, campaigns, banners, analytics, finance: { summary: { income: 1968400, refund: 41200, withdraw: 355000, balance: 1571700 }, transactions, withdrawals, statements }, settings, profile, notices: dashboard.notices };
})();
