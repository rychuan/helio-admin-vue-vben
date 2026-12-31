/*
 * NOVA Ops · api.js — 前端与后端之间的服务层（Mock 实现）
 * 原则：每个函数的签名、延迟、错误结构都和真实接口一致；接入真实后端时，
 * 只需把 request() 内部换成 fetch()，页面代码零改动。
 *
 * 统一响应：{ code: 0, message: 'ok', data, traceId }
 * 统一错误：抛出 api.ApiError { status, message, traceId, fields? }
 *   status: 0 网络错误 / 400 参数错误 / 401 未登录 / 404 不存在 / 500 服务端错误
 */
(function () {
  const TOKEN_KEY = 'novaops.token';
  const USER_KEY = 'novaops.user';

  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const jitter = (base) => Math.round(base * 0.7 + Math.random() * base * 0.6);
  const traceId = () => 'tr-' + Math.random().toString(16).slice(2, 10);

  class ApiError extends Error {
    constructor(status, message, extra) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      Object.assign(this, extra || {});
    }
  }

  /* ======================= 会话 ======================= */
  function getToken() {
    try {
      const t = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
      if (!t) return null;
      if (Date.now() > t.expiresAt) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        return null;
      }
      return t.value;
    } catch (e) {
      return null;
    }
  }
  function setToken(value, expiresIn) {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ value, expiresAt: Date.now() + expiresIn * 1000 }));
  }
  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  /* ======================= 事件总线 ======================= */
  const logListeners = [];
  const unauthListeners = [];
  const faultListeners = [];
  const pushSubscribers = new Set();
  let fault = false;
  let pushTimer = null;

  function emitLog(entry) {
    logListeners.forEach((fn) => {
      try {
        fn(entry);
      } catch (e) {
        /* ignore */
      }
    });
  }

  /* ======================= 路由表（= 后端接口清单） ======================= */
  const routes = [];
  function route(method, pattern, handler, opts) {
    const keys = [];
    const re = new RegExp(
      '^' + pattern.replace(/:([^/]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$'
    );
    routes.push({ method, re, keys, handler, auth: !(opts && opts.auth === false) });
  }

  const byCreatedDesc = (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);
  const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

  function validateDevice(body, partial) {
    const f = {};
    const has = (k) => !partial || body[k] !== undefined;
    if (has('name')) {
      const v = String(body.name || '').trim();
      if (!v) f.name = '请输入设备名称';
      else if (v.length < 2 || v.length > 40) f.name = '设备名称长度为 2~40 个字符';
    }
    if (has('type') && !DB.TYPE_LABEL[body.type]) f.type = '请选择设备类型';
    if (has('region') && !DB.REGIONS.includes(body.region)) f.region = '请选择所属区域';
    if (has('owner') && !String(body.owner || '').trim()) f.owner = '请输入负责人';
    if (has('ip') && !IPV4.test(String(body.ip || ''))) f.ip = '请输入合法的 IPv4 地址';
    if (Object.keys(f).length) throw new ApiError(400, '参数校验失败', { fields: f });
  }

  /* ---------- 鉴权 ---------- */
  route('POST', '/api/auth/login', (p, q, body) => {
    const user = DB.get().users.find((u) => u.username === String(body.username || '').trim());
    if (!user || user.password !== body.password) throw new ApiError(401, '用户名或密码错误');
    const expiresIn = 7200;
    const token = 'mock-' + traceId();
    setToken(token, expiresIn);
    const safe = Object.assign({}, user);
    delete safe.password;
    localStorage.setItem(USER_KEY, JSON.stringify(safe));
    return { token: token.slice(0, 10) + '…（已保存至 localStorage）', expiresIn, user: safe };
  }, { auth: false });

  route('POST', '/api/auth/logout', () => {
    clearToken();
    return { loggedOut: true };
  });

  route('GET', '/api/auth/me', () => {
    let user = null;
    try {
      user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch (e) {
      user = null;
    }
    if (!user) throw new ApiError(401, '登录状态已失效，请重新登录');
    return user;
  });

  /* ---------- 总览 ---------- */
  route('GET', '/api/overview', () => {
    const db = DB.get();
    const devices = db.devices;
    const count = (s) => devices.filter((d) => d.status === s).length;
    const active = devices.filter((d) => d.status !== 'offline');
    const avgLoad = active.length ? Math.round(active.reduce((s, d) => s + d.cpu, 0) / active.length) : 0;
    const online = count('online');
    return {
      deviceTotal: devices.length,
      onlineTotal: online,
      offlineTotal: count('offline'),
      faultTotal: count('fault'),
      onlineRate: devices.length ? Math.round((online / devices.length) * 100) : 0,
      alertPending: db.alerts.filter((a) => a.status === 'pending').length,
      avgLoad,
      statusDist: ['online', 'offline', 'fault'].map((s) => ({ status: s, count: count(s) })),
      typeDist: DB.TYPES.map((t) => ({ type: t, count: devices.filter((d) => d.type === t).length })),
      recentAlerts: db.alerts.slice().sort(byCreatedDesc).slice(0, 6),
    };
  });

  /* ---------- 指标（随机游走模拟的时序） ---------- */
  let series = null;
  function ensureSeries() {
    if (series) return series;
    const now = Date.now();
    let cpu = 42, mem = 55, net = 120, req = 380;
    series = [];
    for (let i = 0; i < 120; i++) {
      cpu = Math.min(95, Math.max(8, cpu + (Math.random() - 0.5) * 9));
      mem = Math.min(92, Math.max(25, mem + (Math.random() - 0.5) * 5));
      net = Math.min(600, Math.max(40, net + (Math.random() - 0.5) * 60));
      req = Math.min(1200, Math.max(120, req + (Math.random() - 0.5) * 90));
      series.push(point(now - (120 - i) * 60000, cpu, mem, net, req));
    }
    return series;
  }
  function point(ts, cpu, mem, net, req) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { ts: hh + ':' + mm, cpu: Math.round(cpu), mem: Math.round(mem), net: Math.round(net), requests: Math.round(req) };
  }
  route('GET', '/api/metrics/series', (p, q) => {
    const s = ensureSeries();
    const n = Math.min(Math.max(parseInt(q.points, 10) || 60, 10), s.length);
    return { points: s.slice(-n) };
  });
  route('GET', '/api/metrics/realtime', () => {
    const s = ensureSeries();
    const last = s[s.length - 1];
    const next = point(
      Date.now(),
      Math.min(95, Math.max(8, last.cpu + (Math.random() - 0.5) * 9)),
      Math.min(92, Math.max(25, last.mem + (Math.random() - 0.5) * 5)),
      Math.min(600, Math.max(40, last.net + (Math.random() - 0.5) * 60)),
      Math.min(1200, Math.max(120, last.requests + (Math.random() - 0.5) * 90))
    );
    s.push(next);
    if (s.length > 200) s.shift();
    return next;
  });

  /* ---------- 设备 ---------- */
  const SORTABLE = ['createdAt', 'cpu', 'mem', 'temp', 'uptime', 'name', 'id'];
  route('GET', '/api/devices', (p, q) => {
    const db = DB.get();
    const page = Math.max(1, parseInt(q.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(q.pageSize, 10) || 10));
    let list = db.devices.slice();
    if (q.keyword) {
      const k = String(q.keyword).toLowerCase();
      list = list.filter((d) => (d.name + d.id + d.ip + d.owner).toLowerCase().includes(k));
    }
    if (q.status) list = list.filter((d) => d.status === q.status);
    if (q.type) list = list.filter((d) => d.type === q.type);
    if (q.region) list = list.filter((d) => d.region === q.region);
    const [key, dir] = String(q.sort || 'createdAt:desc').split(':');
    if (SORTABLE.includes(key)) {
      list.sort((a, b) => {
        const x = a[key], y = b[key];
        const r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'zh-CN');
        return dir === 'asc' ? r : -r;
      });
    }
    const total = list.length;
    return { list: list.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize };
  });

  route('GET', '/api/devices/:id', (p) => {
    const device = DB.get().devices.find((d) => d.id === p.id);
    if (!device) throw new ApiError(404, '设备不存在或已被删除');
    let seedVal = 0;
    for (const ch of device.id) seedVal += ch.charCodeAt(0);
    const base = device.status === 'online' ? device.cpu : 12;
    const metrics = [];
    for (let i = 23; i >= 0; i--) {
      const wave = Math.sin((24 - i) / 3) * 10 + ((seedVal * (i + 3)) % 7) - 3;
      metrics.push({
        ts: String(i).padStart(2, '0') + 'h前',
        cpu: Math.max(2, Math.min(98, Math.round(base + wave))),
        mem: Math.max(5, Math.min(96, Math.round(device.mem + wave * 0.6))),
        temp: Math.max(24, Math.min(90, Math.round(device.temp + wave * 0.3))),
      });
    }
    const logs = [
      { ts: '2 分钟前', level: 'info', message: '心跳正常，延迟 38ms' },
      { ts: '18 分钟前', level: 'info', message: '配置轮询完成，无变更' },
      { ts: '1 小时前', level: device.status === 'fault' ? 'warning' : 'info', message: device.status === 'fault' ? 'CPU 使用率超过阈值 85%' : '指标上报成功' },
      { ts: '3 小时前', level: 'info', message: '固件版本检查：当前 ' + device.firmware },
      { ts: '昨天', level: 'info', message: '远程诊断完成，磁盘使用率 41%' },
      { ts: '2 天前', level: 'info', message: '设备完成注册并首次上线' },
    ];
    return { device, metrics, logs };
  });

  route('POST', '/api/devices', (p, q, body) => {
    validateDevice(body, false);
    const db = DB.get();
    const maxId = db.devices.reduce((m, d) => Math.max(m, parseInt(d.id.replace(/\D/g, ''), 10) || 0), 1023);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const device = {
      id: 'DEV-' + (maxId + 1),
      name: String(body.name).trim(),
      type: body.type,
      region: body.region,
      ip: body.ip,
      owner: String(body.owner).trim(),
      status: 'offline',
      cpu: 0,
      mem: 0,
      temp: 24,
      uptime: 0,
      firmware: body.firmware || 'v2.4.1',
      createdAt: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()),
      lastSeen: '从未上线',
    };
    db.devices.unshift(device);
    DB.save();
    return device;
  });

  route('PUT', '/api/devices/:id', (p, q, body) => {
    validateDevice(body, true);
    const db = DB.get();
    const device = db.devices.find((d) => d.id === p.id);
    if (!device) throw new ApiError(404, '设备不存在或已被删除');
    ['name', 'type', 'region', 'ip', 'owner', 'firmware'].forEach((k) => {
      if (body[k] !== undefined) device[k] = typeof body[k] === 'string' ? body[k].trim() : body[k];
    });
    DB.save();
    return device;
  });

  route('DELETE', '/api/devices/:id', (p) => {
    const db = DB.get();
    const idx = db.devices.findIndex((d) => d.id === p.id);
    if (idx < 0) throw new ApiError(404, '设备不存在或已被删除');
    db.devices.splice(idx, 1);
    db.alerts = db.alerts.filter((a) => a.deviceId !== p.id);
    DB.save();
    return { id: p.id };
  });

  route('POST', '/api/devices/batch-delete', (p, q, body) => {
    const ids = Array.isArray(body.ids) ? body.ids : [];
    if (!ids.length) throw new ApiError(400, '请选择要删除的设备');
    const db = DB.get();
    db.devices = db.devices.filter((d) => !ids.includes(d.id));
    db.alerts = db.alerts.filter((a) => !ids.includes(a.deviceId));
    DB.save();
    return { affected: ids.length };
  });

  route('POST', '/api/devices/:id/status', (p, q, body) => {
    const db = DB.get();
    const device = db.devices.find((d) => d.id === p.id);
    if (!device) throw new ApiError(404, '设备不存在或已被删除');
    if (!['online', 'offline'].includes(body.status)) throw new ApiError(400, '状态不合法');
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    device.status = body.status;
    if (body.status === 'online') {
      device.cpu = device.cpu || Math.round(10 + Math.random() * 40);
      device.mem = device.mem || Math.round(25 + Math.random() * 40);
      device.temp = device.temp || Math.round(40 + Math.random() * 15);
      device.lastSeen = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    }
    DB.save();
    return device;
  });

  /* ---------- 告警 ---------- */
  route('GET', '/api/alerts/summary', () => {
    const db = DB.get();
    const c = { total: db.alerts.length, pending: 0, acknowledged: 0, resolved: 0 };
    db.alerts.forEach((a) => {
      if (c[a.status] !== undefined) c[a.status] += 1;
    });
    return c;
  });

  route('GET', '/api/alerts', (p, q) => {
    const db = DB.get();
    const page = Math.max(1, parseInt(q.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(q.pageSize, 10) || 10));
    let list = db.alerts.slice().sort(byCreatedDesc);
    if (q.level) list = list.filter((a) => a.level === q.level);
    if (q.status) list = list.filter((a) => a.status === q.status);
    if (q.keyword) {
      const k = String(q.keyword).toLowerCase();
      list = list.filter((a) => (a.title + a.deviceName + a.id).toLowerCase().includes(k));
    }
    const total = list.length;
    return { list: list.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize };
  });

  route('POST', '/api/alerts/ack-all', () => {
    const db = DB.get();
    let affected = 0;
    db.alerts.forEach((a) => {
      if (a.status === 'pending') {
        a.status = 'acknowledged';
        affected += 1;
      }
    });
    DB.save();
    return { affected };
  });

  route('POST', '/api/alerts/:id/ack', (p) => {
    const db = DB.get();
    const alert = db.alerts.find((a) => a.id === p.id);
    if (!alert) throw new ApiError(404, '告警不存在');
    if (alert.status === 'resolved') throw new ApiError(400, '该告警已解决，无需处理');
    alert.status = 'acknowledged';
    DB.save();
    return alert;
  });

  /* ======================= 请求执行 ======================= */
  async function request(method, path, opts) {
    const o = opts || {};
    const started = performance.now();
    const qs = Object.keys(o.query || {})
      .filter((k) => o.query[k] !== undefined && o.query[k] !== null && o.query[k] !== '')
      .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(o.query[k]))
      .join('&');
    const url = qs ? path + '?' + qs : path;
    await delay(jitter(260));
    const tid = traceId();
    const finish = (status) => {
      emitLog({ ts: Date.now(), method, url, status, ms: Math.round(performance.now() - started), traceId: tid });
    };

    if (fault) {
      finish(0);
      throw new ApiError(0, '网络异常：无法连接到后端服务（故障注入已开启）', { traceId: tid, url });
    }
    const matched = routes.find((r) => r.method === method && r.re.test(path));
    if (!matched) {
      finish(404);
      throw new ApiError(404, '接口不存在：' + method + ' ' + path, { traceId: tid, url });
    }
    if (matched.auth && !getToken()) {
      finish(401);
      unauthListeners.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });
      throw new ApiError(401, '登录状态已失效，请重新登录', { traceId: tid, url });
    }
    const params = {};
    const m = path.match(matched.re);
    matched.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
    try {
      const data = await matched.handler(params, o.query || {}, o.body || {});
      finish(200);
      return { code: 0, message: 'ok', data, traceId: tid };
    } catch (e) {
      if (e instanceof ApiError) {
        finish(e.status);
        throw e;
      }
      finish(500);
      throw new ApiError(500, '服务器内部错误：' + ((e && e.message) || '未知错误'), { traceId: tid, url });
    }
  }

  /* ======================= 实时推送（模拟 WebSocket） ======================= */
  function schedulePush() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushAlert();
      schedulePush();
    }, jitter(11000));
  }
  function pushAlert() {
    const db = DB.get();
    if (fault) {
      emitLog({ ts: Date.now(), method: 'WS', url: '/ws/alerts', status: 0, ms: 0, traceId: traceId(), push: true });
      return;
    }
    const device = db.devices[Math.floor(Math.random() * db.devices.length)];
    if (!device) return;
    const r = Math.random();
    const level = r < 0.2 ? 'critical' : r < 0.62 ? 'warning' : 'info';
    const alert = DB.makeAlert(device, level, Date.now());
    if (alert.title === '设备离线') device.status = 'offline';
    if (alert.title === '设备重新上线' && device.status === 'offline') device.status = 'online';
    db.alerts.unshift(alert);
    DB.save();
    emitLog({ ts: Date.now(), method: 'WS', url: '/ws/alerts', status: 101, ms: 0, traceId: traceId(), push: true });
    pushSubscribers.forEach((cb) => { try { cb(alert); } catch (e) { /* ignore */ } });
  }

  /* ======================= 对外接口 ======================= */
  const api = {
    ApiError,
    setFault(on) {
      fault = !!on;
      faultListeners.forEach((fn) => { try { fn(fault); } catch (e) { /* ignore */ } });
    },
    isFault: () => fault,
    onRequest(fn) { logListeners.push(fn); return () => { const i = logListeners.indexOf(fn); if (i >= 0) logListeners.splice(i, 1); }; },
    onUnauthorized(fn) { unauthListeners.push(fn); },
    onFaultChange(fn) { faultListeners.push(fn); },
    getToken,

    auth: {
      login: (body) => request('POST', '/api/auth/login', { body }),
      logout: () => request('POST', '/api/auth/logout'),
      me: () => request('GET', '/api/auth/me'),
    },
    overview: {
      get: () => request('GET', '/api/overview'),
    },
    metrics: {
      getSeries: (query) => request('GET', '/api/metrics/series', { query }),
      getRealtime: () => request('GET', '/api/metrics/realtime'),
    },
    devices: {
      list: (query) => request('GET', '/api/devices', { query }),
      get: (id) => request('GET', '/api/devices/' + encodeURIComponent(id)),
      create: (body) => request('POST', '/api/devices', { body }),
      update: (id, body) => request('PUT', '/api/devices/' + encodeURIComponent(id), { body }),
      remove: (id) => request('DELETE', '/api/devices/' + encodeURIComponent(id)),
      batchRemove: (ids) => request('POST', '/api/devices/batch-delete', { body: { ids } }),
      setStatus: (id, status) => request('POST', '/api/devices/' + encodeURIComponent(id) + '/status', { body: { status } }),
    },
    alerts: {
      summary: () => request('GET', '/api/alerts/summary'),
      list: (query) => request('GET', '/api/alerts', { query }),
      ack: (id) => request('POST', '/api/alerts/' + encodeURIComponent(id) + '/ack'),
      ackAll: () => request('POST', '/api/alerts/ack-all'),
      subscribe(cb) {
        pushSubscribers.add(cb);
        if (pushSubscribers.size === 1) schedulePush();
        return () => {
          pushSubscribers.delete(cb);
          if (!pushSubscribers.size) clearTimeout(pushTimer);
        };
      },
    },
  };
  window.api = api;
})();
