/* 核心工具：缓动、手机壳、代码高亮、背景、连线、顶栏 */
const V = (window.V = {
  W: 1920,
  H: 1080,
  ASSET: '../../assets',
  scenes: [],
  sceneDefs: [],
  pending: [],
});

V.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
V.lin = (t, a, b) => V.clamp((t - a) / Math.max(1e-6, b - a));
V.eo = (x) => 1 - Math.pow(1 - V.clamp(x), 3);
V.ei = (x) => Math.pow(V.clamp(x), 3);
V.eio = (x) => {
  x = V.clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
V.eob = (x) => {
  x = V.clamp(x);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
V.lerp = (a, b, p) => a + (b - a) * p;
V.TAU = Math.PI * 2;

V.el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

/* 进入/退出组合动画 */
V.fx = (el, t, o = {}) => {
  let op = 1, tx = 0, ty = 0, sc = 1;
  if (o.in) {
    const [t0, dur = 0.45, type = 'up', dist = 34] = o.in;
    const p = V.eo(V.lin(t, t0, t0 + dur));
    op *= p;
    if (type === 'up') ty += (1 - p) * dist;
    else if (type === 'down') ty -= (1 - p) * dist;
    else if (type === 'right') tx -= (1 - p) * dist;
    else if (type === 'left') tx += (1 - p) * dist;
    else if (type === 'scale') sc *= V.lerp(0.82, 1, V.eob(V.lin(t, t0, t0 + dur)));
    else if (type === 'scale-soft') sc *= V.lerp(0.9, 1, p);
  }
  if (o.out) {
    const [t1, dur = 0.35, type = 'up', dist = 26] = o.out;
    const q = V.ei(V.lin(t, t1 - dur, t1));
    op *= 1 - q;
    if (type === 'up') ty -= q * dist;
    else if (type === 'down') ty += q * dist;
    else if (type === 'left') tx -= q * dist;
    else if (type === 'right') tx += q * dist;
    else if (type === 'scale') sc *= 1 - q * 0.15;
  }
  el.style.opacity = op.toFixed(4);
  el.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${sc.toFixed(4)}) ${o.extra || ''}`;
  return op;
};

/* 代码高亮（轻量） */
V.hl = (code, lang = 'js') => {
  const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b(?:export|function|const|let|var|if|else|return|for|of|in|import|from|class|new|await|async|true|false|null|undefined|typeof|try|catch|throw|this|extends|while|switch|case|break|continue|default)\b)/g;
  return esc.replace(re, (m, c, s, n, k) => {
    if (c) return `<span class="c">${c}</span>`;
    if (s) return `<span class="s">${s}</span>`;
    if (n) return `<span class="n">${n}</span>`;
    if (k) return `<span class="k">${k}</span>`;
    return m;
  });
};

V.codeCard = (parent, o) => {
  // o: {x,y,w, file, tag, code, lang, size, lines}
  const el = V.el('div', 'code-card');
  el.style.left = o.x + 'px';
  el.style.top = o.y + 'px';
  el.style.width = o.w + 'px';
  const code = o.code.trim();
  const nlines = code.split('\n').length;
  const start = o.lineStart || 1;
  const size = o.size || 19;
  const lh = (size * 1.56).toFixed(1);
  const lns = Array.from({ length: nlines }, (_, i) => String(start + i)).join('\n');
  el.innerHTML = `
    <div class="code-head">
      <span class="dots"><i></i><i></i><i></i></span>
      <span class="fname">${o.file}</span>
      ${o.tag ? `<span class="tag">${o.tag}</span>` : ''}
    </div>
    <div class="code-body" style="font-size:${size}px;line-height:${lh}px">
      <div class="lns" style="font-size:${(size * 0.8).toFixed(1)}px">${lns}</div>
      <pre>${V.hl(code, o.lang)}</pre>
    </div>`;
  parent.appendChild(el);
  return el;
};

/* 手机壳 */
let PHONE_SEQ = 0;
V.Phone = class {
  constructor(parent, opt = {}) {
    this.id = 'ph' + (++PHONE_SEQ);
    this.root = V.el('div', 'phone');
    this.root.innerHTML = `
      <div class="frame"></div>
      <div class="btn pw"></div><div class="btn v1"></div><div class="btn v2"></div>
      <div class="screen"><img alt=""></div>
      <div class="glass"></div>
      <div class="rim"></div>
      <div class="notch"></div>`;
    this.img = this.root.querySelector('img');
    this.screen = this.root.querySelector('.screen');
    this.labelEl = null;
    if (opt.label) {
      this.labelEl = V.el('div', 'label', opt.label);
      this.root.appendChild(this.labelEl);
    }
    parent.appendChild(this.root);
    this.cx = 960; this.cy = 540; this.scale = 0.86; this.rotY = 0; this.rotZ = 0;
    this.shotName = '';
    this.clipKey = '';
    this.view = { z: 1, fx: 225, fy: 500 };
    this.baseY = 0;
  }
  place(cx, cy, scale = 0.86, rotY = 0, rotZ = 0) {
    this.cx = cx; this.cy = cy; this.scale = scale; this.rotY = rotY; this.rotZ = rotZ;
    this.baseY = cy;
    return this;
  }
  /* 逐帧移动/旋转（摆浮动等） */
  apply(cx, cy, scale, rotY = 0, rotZ = 0, extra = '') {
    this.cx = cx; this.cy = cy; this.scale = scale; this.rotY = rotY; this.rotZ = rotZ;
    const w = 482, h = 1032;
    this.root.style.transformOrigin = 'center center';
    this.root.style.transform =
      `translate(${(cx - w / 2).toFixed(2)}px, ${(cy - h / 2).toFixed(2)}px) ` +
      `perspective(2200px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale}) ${extra}`;
  }
  setView(z = 1, fx = 225, fy = 500) {
    z = Math.max(1, z);
    // 约束焦点，保证放大后画面始终铺满 450x1000 屏幕，不露黑边
    const hw = 225 / z, hh = 500 / z;
    fx = Math.min(450 - hw, Math.max(hw, fx));
    fy = Math.min(1000 - hh, Math.max(hh, fy));
    this.view = { z, fx, fy };
    const tx = 225 - z * fx;
    const ty = 500 - z * fy;
    this.img.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${z.toFixed(4)})`;
  }
  shot(name) {
    this.clipKey = '';
    this.shotName = name;
    const url = `${V.ASSET}/shots/${name}.png`;
    if (this.img.getAttribute('data-u') !== url) {
      this.img.setAttribute('data-u', url);
      this.img.src = url;
      V.pending.push(this.img.decode().catch(() => {}));
    }
    this.setView(this.view.z, this.view.fx, this.view.fy);
  }
  /* 播放帧序列：t 为相对剪辑起点的秒数；返回 Promise 以保证当前帧已解码 */
  frame(clip, t, fps = 30, maxFrames = 999) {
    const idx = Math.max(0, Math.min(maxFrames - 1, Math.floor(Math.max(0, t) * fps)));
    const key = `${clip}:${idx}`;
    if (this.clipKey === key) {
      this.setView(this.view.z, this.view.fx, this.view.fy);
      return;
    }
    this.clipKey = key;
    this.shotName = '';
    const url = `${V.ASSET}/clips/${clip}/${String(idx).padStart(4, '0')}.jpg`;
    this.img.setAttribute('data-u', url);
    this.img.src = url;
    const p = this.img.decode().catch(() => {});
    V.pending.push(p);
    this.setView(this.view.z, this.view.fx, this.view.fy);
  }
  /* 原图 450x1000 坐标 → 舞台坐标（自动换算屏幕内缩放与手机摆放） */
  anchor(sx, sy) {
    const { z, fx, fy } = this.view;
    const scx = sx * z + (225 - z * fx);
    const scy = sy * z + (500 - z * fy);
    const lx = (scx + 16 - 241) * this.scale;
    const ly = (scy + 16 - 516) * this.scale;
    const a = (this.rotZ * Math.PI) / 180;
    return [
      this.cx + lx * Math.cos(a) - ly * Math.sin(a),
      this.cy + lx * Math.sin(a) + ly * Math.cos(a),
    ];
  }
  show(v) {
    this.root.style.display = v ? '' : 'none';
  }
};

/* 标注连线：从手机特征点指向说明卡片 */
V.Conn = class {
  constructor(parent, opt) {
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'conn');
    this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    this.ring.setAttribute('class', 'ring');
    this.dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    this.dot.setAttribute('class', 'dot');
    this.path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.path2.setAttribute('class', 'dash');
    this.svg.append(this.path2, this.path, this.ring, this.dot);
    parent.appendChild(this.svg);
    this.color = opt?.color || '#3fe7c0';
  }
  update(t, t0, t1, phone, sx, sy, cardEl, opt = {}) {
    const p = V.eo(V.lin(t, t0, t0 + 0.45)) * (1 - V.ei(V.lin(t, t1 - 0.3, t1)));
    if (p <= 0.001) {
      this.svg.style.opacity = 0;
      return;
    }
    const [ax, ay] = phone.anchor(sx, sy);
    const r = cardEl.getBoundingClientRect();
    const stageR = document.getElementById('stage').getBoundingClientRect();
    const cx = r.left - stageR.left + r.width / 2;
    const cy = r.top - stageR.top + r.height / 2;
    // 连接到卡片靠近手机的一侧
    let bx, by;
    if (cx < ax) { bx = r.left - stageR.left + r.width; by = cy; }
    else { bx = r.left - stageR.left; by = cy; }
    const dir = bx < ax ? -1 : 1;
    const k = opt.k || 70;
    const d = `M ${ax} ${ay} L ${ax + dir * k} ${ay} L ${bx - dir * k} ${by} L ${bx} ${by}`;
    this.path.setAttribute('d', d);
    this.path2.setAttribute('d', d);
    this.path.setAttribute('stroke', this.color);
    this.path2.setAttribute('stroke', this.color);
    this.path2.setAttribute('stroke-dashoffset', String((-t * 46) % 18));
    this.svg.style.opacity = p;
    // 锚点脉冲圆环
    const pulse = 12 + 8 * ((t * 1.2) % 1);
    this.ring.setAttribute('cx', ax);
    this.ring.setAttribute('cy', ay);
    this.ring.setAttribute('r', pulse);
    this.ring.setAttribute('opacity', (0.85 - 0.6 * ((t * 1.2) % 1)).toFixed(3));
    this.ring.setAttribute('stroke', this.color);
    this.dot.setAttribute('cx', ax);
    this.dot.setAttribute('cy', ay);
    this.dot.setAttribute('r', 5.5);
    this.dot.setAttribute('fill', this.color);
    if (opt.mark) {
      // 矩形高亮框（屏幕 CSS 坐标）
      if (!this.rect) {
        this.rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        this.rect.setAttribute('rx', 10);
        this.rect.setAttribute('fill', 'none');
        this.rect.setAttribute('stroke-width', 3);
        this.svg.appendChild(this.rect);
      }
      const [mx, my] = opt.mark;
      const [w, h] = opt.markSize || [120, 50];
      const pts = [
        phone.anchor(mx, my),
        phone.anchor(mx + w, my),
        phone.anchor(mx + w, my + h),
        phone.anchor(mx, my + h),
      ];
      this.rect.setAttribute('x', Math.min(...pts.map((q) => q[0])));
      this.rect.setAttribute('y', Math.min(...pts.map((q) => q[1])));
      this.rect.setAttribute('width', Math.abs(pts[1][0] - pts[0][0]));
      this.rect.setAttribute('height', Math.abs(pts[2][1] - pts[1][1]));
      this.rect.setAttribute('stroke', this.color);
      this.rect.setAttribute('opacity', p);
      this.rect.style.display = '';
    } else if (this.rect) {
      this.rect.style.display = 'none';
    }
  }
};

/* 背景：网格 + 光晕 + 粒子 */
V.bg = (() => {
  const cv = document.getElementById('bg');
  const ctx = cv.getContext('2d');
  const W = 1920, H = 1080;
  let parts = null;
  function init() {
    const rnd = (() => { let s = 20261219; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
    parts = Array.from({ length: 90 }, () => ({
      x: rnd() * W, y: rnd() * H, r: 1 + rnd() * 2.6, sp: 6 + rnd() * 18, ph: rnd() * 6.28, a: 0.1 + rnd() * 0.4,
    }));
  }
  function draw(t, mood = 0) {
    if (!parts) init();
    ctx.clearRect(0, 0, W, H);
    // 底色
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#04100d');
    g.addColorStop(0.5, '#061512');
    g.addColorStop(1, '#03100e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 主光晕（随场景情绪轻微变色）
    const hue = mood > 0.5 ? [90, 30, 190] : [16, 190, 155];
    const rg = ctx.createRadialGradient(1150 + Math.sin(t * 0.13) * 120, 430 + Math.cos(t * 0.11) * 60, 40, 1150, 480, 860);
    rg.addColorStop(0, `rgba(${hue[0]},${hue[1]},${hue[2]},0.17)`);
    rg.addColorStop(0.55, `rgba(${hue[0]},${hue[1]},${hue[2]},0.05)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    const rg2 = ctx.createRadialGradient(360, 820, 20, 360, 820, 620);
    rg2.addColorStop(0, 'rgba(20,130,120,0.12)');
    rg2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg2;
    ctx.fillRect(0, 0, W, H);
    // 透视网格
    ctx.save();
    ctx.strokeStyle = 'rgba(70, 220, 185, 0.075)';
    ctx.lineWidth = 1.2;
    const horizon = 660;
    for (let i = 0; i <= 22; i++) {
      const x = i * 96 - 20;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(960 + (x - 960) * 0.22, horizon);
      ctx.stroke();
    }
    const shift = (t * 0.16) % 1;
    for (let j = 0; j < 14; j++) {
      const p = Math.pow((j + shift) / 14, 2.15);
      const y = horizon + p * (H - horizon + 20);
      ctx.globalAlpha = 0.3 + 0.7 * p;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
    // 漂浮粒子
    for (const q of parts) {
      const y = (q.y - t * q.sp) % H;
      const yy = y < 0 ? y + H : y;
      const x = q.x + Math.sin(t * 0.5 + q.ph) * 18;
      const a = q.a * (0.6 + 0.4 * Math.sin(t * 1.3 + q.ph));
      ctx.beginPath();
      ctx.fillStyle = `rgba(120, 255, 220, ${a.toFixed(3)})`;
      ctx.arc(x, yy, q.r, 0, 6.283);
      ctx.fill();
    }
    // 顶部细光线
    ctx.fillStyle = 'rgba(90, 240, 205, 0.05)';
    ctx.fillRect(0, 62, W, 1);
  }
  return { draw };
})();

/* 顶栏 */
V.topbar = (() => {
  const dashes = document.getElementById('chap-dashes');
  const label = document.getElementById('chap-label');
  const fill = document.getElementById('progress-fill');
  const chapters = [
    ['hook', '开场 · 认准这一个站'],
    ['intro', '认识 FCL 下载站'],
    ['list', '资源列表 · 可视化筛选'],
    ['detail', '详情 · 文档 · 版本历史'],
    ['down', '下载页 · 线路与版本'],
    ['filter', '下载页 · 系统筛选'],
    ['arch', '下载页 · 架构高亮'],
    ['sticky', '粘滞表头 · 重点体验'],
    ['settings', '主题 · 行为 · 语言'],
    ['community', '用爱发电的社区'],
    ['tech', '技术力 · 真实代码'],
    ['ending', '认准 foldcraftlauncher.cn'],
  ];
  V.chapters = chapters;
  let bars = [];
  function init() {
    dashes.innerHTML = '';
    bars = chapters.map(() => {
      const i = V.el('i');
      dashes.appendChild(i);
      return i;
    });
  }
  function update(t, tl) {
    if (!bars.length) init();
    let idx = 0;
    for (let i = 0; i < tl.scenes.length; i++) {
      if (t >= tl.scenes[i].start) idx = i;
    }
    bars.forEach((b, i) => {
      b.className = i === idx ? 'cur' : i < idx ? 'done' : '';
    });
    const [name, title] = chapters[idx] || ['', ''];
    label.innerHTML = `<b>${String(idx + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}</b>${title}`;
    fill.style.width = ((t / tl.duration) * 100).toFixed(3) + '%';
  }
  return { update };
})();

/* 场景切换扫光 */
V.sweep = (t, tl) => {
  const sw = document.getElementById('sweep');
  const fl = document.getElementById('flash');
  let x = -700, op = 0, f = 0;
  for (let i = 1; i < tl.scenes.length; i++) {
    const b = tl.scenes[i].start;
    if (t >= b - 0.18 && t <= b + 0.42) {
      const p = (t - (b - 0.18)) / 0.60;
      x = V.lerp(-600, 2400, V.eio(p));
      op = Math.sin(Math.PI * V.clamp(p));
      f = Math.max(0, 0.10 * (1 - V.clamp(p * 2.2)));
    }
  }
  sw.style.transform = `translateX(${x.toFixed(1)}px) rotate(14deg)`;
  sw.style.opacity = op.toFixed(3);
  fl.style.opacity = f.toFixed(3);
};
