/*
 * NOVA Ops · mock.js — 模拟后端的"数据库"（整个原型唯一的数据源）
 * - 首次加载用固定随机种子生成设备 / 告警数据，保证各页面看到的数据一致
 * - 任何增删改都会持久化到 localStorage(novaops.db.v1)，跨页面共享
 * - 对接真实后端后，本文件可整体删除
 */
(function () {
  const KEY = 'novaops.db.v1';

  const TYPES = ['gateway', 'sensor', 'camera', 'server', 'plc'];
  const TYPE_LABEL = { gateway: '网关', sensor: '传感器', camera: '摄像头', server: '服务器', plc: '控制器' };
  const REGIONS = ['华东', '华北', '华南', '西南'];
  const CITIES = {
    华东: ['上海', '杭州', '南京', '苏州'],
    华北: ['北京', '天津', '石家庄'],
    华南: ['深圳', '广州', '东莞'],
    西南: ['成都', '重庆', '昆明'],
  };
  const OWNERS = ['张伟', '李娜', '王强', '刘洋', '陈静', '赵磊', '周婷'];
  const FIRMWARE = ['v1.9.8', 'v2.0.3', 'v2.3.0', 'v2.4.1', 'v3.0.0-beta'];

  const ALERT_POOL = {
    critical: ['CPU 温度过高', '设备离线', '磁盘空间不足', '服务进程崩溃', '电源模块异常'],
    warning: ['内存使用率过高', '网络延迟升高', '固件版本过旧', '温度接近阈值', '心跳包丢失'],
    info: ['固件升级完成', '设备重新上线', '配置已同步', '例行巡检完成'],
  };
  const ALERT_MSG = {
    'CPU 温度过高': '核心温度连续 5 分钟超过 78°C，已触发降频保护',
    '设备离线': '心跳中断超过 90 秒，设备状态切换为离线',
    '磁盘空间不足': '系统分区使用率超过 92%，请及时清理日志',
    '服务进程崩溃': '采集服务 agent 异常退出，已尝试自动重启 3 次',
    '电源模块异常': '电源模块 B 输出电压波动超出 ±5% 范围',
    '内存使用率过高': '内存占用连续 10 分钟高于 88%',
    '网络延迟升高': 'P95 延迟达到 320ms，高于基线 3 倍',
    '固件版本过旧': '当前固件存在已知安全漏洞，建议升级至最新稳定版',
    '温度接近阈值': '运行温度 70°C，距告警阈值 75°C 不足 5°C',
    '心跳包丢失': '最近 1 分钟丢包率 6.2%，链路质量下降',
    '固件升级完成': '固件已升级至 v2.4.1，运行正常',
    '设备重新上线': '设备恢复心跳，重新接入平台',
    '配置已同步': '远程配置下发成功，设备已应用新配置',
    '例行巡检完成': '例行自检通过，未发现异常项',
  };

  /* ---------- 工具 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pad = (n, w) => String(n).padStart(w, '0');
  function fmt(ts) {
    const d = new Date(ts);
    return (
      d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2) +
      ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2)
    );
  }
  const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

  /* ---------- 告警构造（种子生成与实时推送共用） ---------- */
  function makeAlert(state, device, level, at) {
    const title = pick(Math.random, ALERT_POOL[level]);
    state.seq.alert += 1;
    const d = new Date(at);
    return {
      id: 'AL-' + d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + '-' + pad(state.seq.alert, 4),
      deviceId: device.id,
      deviceName: device.name,
      level,
      title,
      message: ALERT_MSG[title],
      status: 'pending',
      createdAt: fmt(at),
    };
  }

  /* ---------- 初始数据 ---------- */
  function seed() {
    const rnd = mulberry32(20261231);
    const now = Date.now();
    const state = { devices: [], alerts: [], users: [], seq: { alert: 0 } };

    for (let i = 0; i < 46; i++) {
      const type = pick(rnd, TYPES);
      const region = pick(rnd, REGIONS);
      const city = pick(rnd, CITIES[region]);
      const r = rnd();
      const status = r < 0.62 ? 'online' : r < 0.86 ? 'offline' : 'fault';
      const online = status === 'online';
      const lastSeenAgo = online
        ? rnd() * 5 * 60e3
        : status === 'fault'
          ? rnd() * 30 * 60e3
          : (2 + rnd() * 70) * 3600e3;
      state.devices.push({
        id: 'DEV-' + (1024 + i),
        name: region + '·' + city + '·' + TYPE_LABEL[type] + '·' + pad(i + 1, 2),
        type,
        status,
        region,
        ip: '10.' + (10 + REGIONS.indexOf(region)) + '.' + (Math.floor(rnd() * 20) + 1) + '.' + (Math.floor(rnd() * 200) + 2),
        owner: pick(rnd, OWNERS),
        cpu: online ? Math.round(8 + rnd() * 62) : status === 'fault' ? Math.round(72 + rnd() * 26) : 0,
        mem: online ? Math.round(20 + rnd() * 60) : status === 'fault' ? Math.round(70 + rnd() * 25) : 0,
        temp: online ? Math.round(38 + rnd() * 28) : status === 'fault' ? Math.round(70 + rnd() * 14) : Math.round(20 + rnd() * 8),
        uptime: online ? Math.round(100 + rnd() * 4000) : Math.round(rnd() * 100),
        firmware: pick(rnd, FIRMWARE),
        createdAt: fmt(now - Math.floor(rnd() * 90) * 86400e3 - Math.floor(rnd() * 86400e3)),
        lastSeen: fmt(now - Math.floor(lastSeenAgo)),
      });
    }

    for (let i = 0; i < 34; i++) {
      const r = rnd();
      const level = r < 0.22 ? 'critical' : r < 0.62 ? 'warning' : 'info';
      const at = now - Math.floor(i * 47 + rnd() * 120) * 60e3;
      const alert = makeAlert(state, pick(rnd, state.devices), level, at);
      const s = rnd();
      alert.status = s < 0.5 ? 'pending' : s < 0.8 ? 'acknowledged' : 'resolved';
      state.alerts.push(alert);
    }
    state.alerts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    state.users.push({ id: 1, username: 'admin', password: 'admin123', name: '系统管理员', role: 'admin', avatarText: '管' });
    state.users.push({ id: 2, username: 'ops', password: 'ops123', name: '运维值班', role: 'operator', avatarText: '运' });
    return state;
  }

  /* ---------- 读写 ---------- */
  let cache = null;
  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.devices) && Array.isArray(parsed.alerts)) {
          cache = parsed;
          return cache;
        }
      }
    } catch (e) {
      /* localStorage 不可用时退化为内存模式 */
    }
    cache = seed();
    save();
    return cache;
  }
  function save() {
    if (!cache) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch (e) {
      /* ignore */
    }
  }
  function reset() {
    cache = null;
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
      /* ignore */
    }
    return load();
  }

  window.DB = {
    KEY,
    TYPE_LABEL,
    REGIONS,
    OWNERS,
    TYPES,
    get: load,
    save,
    reset,
    makeAlert: (device, level, at) => makeAlert(load(), device, level, at),
  };
})();
