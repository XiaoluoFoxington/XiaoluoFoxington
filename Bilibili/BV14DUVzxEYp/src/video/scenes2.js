/* 场景 6-11：架构高亮 / 粘滞表头 / 设置 / 社区 / 技术力 / 结尾 */
(function () {
  const { el, fx, lin, eo, eio, eob, lerp, clamp } = V;
  const ls = (id) => V.tl.lines.find((l) => l.id === id).start;
  const def = (name, build) => V.sceneDefs.push({ name, build });
  const ico = (name, size = 24) => `<i class="material-icons" style="font-size:${size}px;line-height:1">${name}</i>`;

  function card(root, x, y, w, html, cls = '', st = {}) {
    const c = el('div', 'card ' + cls, html);
    c.style.left = x + 'px';
    c.style.top = y + 'px';
    c.style.width = w + 'px';
    Object.assign(c.style, st);
    root.appendChild(c);
    return c;
  }

  /* ======================= 6. ARCH HIGHLIGHT ======================= */
  def('arch', (root, tl, sc) => {
    const kick = el('div', 'kicker', '05 / 下载页 · 架构高亮');
    kick.style.cssText = 'position:absolute;left:104px;top:108px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `架构识别<br><span class="grad">匹配行直接高亮</span>`);
    h.style.cssText = 'position:absolute;left:100px;top:146px;font-size:74px;line-height:1.12;';
    root.appendChild(h);

    const archs = ['x86_64', 'arm64-v8a', 'armeabi-v7a', 'x86', 'all'];
    const chips = el('div', '', archs.map((a) => `<span class="chip arch-chip" data-a="${a}" style="font-family:'Fira Code',monospace;font-size:19px;padding:9px 15px">${a}</span>`).join(''));
    chips.style.cssText = 'position:absolute;left:106px;top:344px;display:flex;gap:10px;';
    root.appendChild(chips);
    const chipEls = [...chips.children];

    const hint = card(root, 104, 412, 520, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">MATCHED ARCHITECTURE</div>
      <h3 style="font-size:24px">已匹配当前架构，请留意高亮行</h3>
      <p>绿色高亮行即推荐下载项；仅供参考，安装失败时请选择 all 架构。</p>`);

    const code = V.codeCard(root, {
      x: 100, y: 590, w: 790, file: 'js/domain/systemInfo.js', tag: '真实代码', size: 13.5, lineStart: 17,
      code: `const ARCHITECTURES = [
  { pattern: /aarch64|arm64|armv8/i, name: 'arm64-v8a' },
  { pattern: /armeabi-v7a|armv7|\\barm\\b/i, name: 'armeabi-v7a' },
  { pattern: /x86_64|x64|amd64/i, name: 'x86_64' },
  { pattern: /\\bx86\\b|i[36]86/i, name: 'x86' },
  { pattern: /(^|[\\s._\\-/])(?:all|universal\\d*)([\\s._\\-/]|$)/i, name: 'all' },
];`,
    });

    const noteAll = card(root, 104, 412, 520, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px;color:#ffcf66">FALLBACK</div>
      <h3>识别错了也不影响</h3>
      <p>所有架构始终在表里，不会隐藏任何下载项；拿不准，就选 <b class="mono amber">all</b>。</p>`, 'amber-card');

    const phone = new V.Phone(root).place(1390, 556, 0.83, 0, 0);
    const glow = el('div', '');
    glow.style.cssText = 'position:absolute;border:3px solid #ffcf66;border-radius:10px;box-shadow:0 0 26px rgba(255,207,102,.55),inset 0 0 24px rgba(255,207,102,.18);pointer-events:none;z-index:30;';
    root.appendChild(glow);

    return (t) => {
      const t2 = ls('s06_2'), t3 = ls('s06_3'), t4 = ls('s06_4');
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40] });
      chipEls.forEach((c, i) => fx(c, t, { in: [sc.start + 0.4 + i * 0.1, 0.38, 'up', 18] }));
      fx(hint, t, { in: [t2 - 0.05, 0.45, 'left', 30], out: [t4 - 0.35, 0.3, 'up', 14] });
      fx(noteAll, t, { in: [t4 - 0.15, 0.45, 'left', 30] });
      fx(code, t, { in: [t3 - 0.1, 0.45, 'up', 28] });
      code.style.display = t >= t3 - 0.35 ? '' : 'none';

      // 高亮对应架构芯片
      let active = 'x86_64';
      if (t >= t3 - 0.1) active = 'arm64-v8a';
      if (t >= t4) active = 'all';
      chipEls.forEach((c) => {
        const on = c.dataset.a === active;
        c.classList.toggle('solid', on);
        c.style.transform = on ? 'translateY(-6px) scale(1.06)' : (c.style.transform.includes('scale') ? 'translateY(0) scale(1)' : c.style.transform);
      });

      let shot = 'down_ax_win_table_win', zoom = 1.72, fy = 695;
      if (t >= t3 - 0.1) { shot = 'down_fcl_table'; zoom = 1.55; fy = 603; }
      if (t >= t4) { shot = 'down_fcl_table'; zoom = 1.35; fy = 600; }
      phone.shot(shot);
      phone.setView(zoom, 225, fy);
      phone.apply(1390 + Math.sin(t * 0.5) * 5, 556 + Math.sin(t * 0.85) * 8, 0.83, Math.sin(t * 0.55) * 1.2, 0);

      // 金色高亮框跟随手机（原图坐标，由 Phone.anchor 自动换算缩放）
      let mr;
      if (t < t3 - 0.1) mr = [100, 637, 250, 116]; // x86_64 两行
      else if (t < t4) mr = [92, 575, 250, 57];   // arm64-v8a 行
      else mr = [92, 514, 250, 57];               // all 行
      const [ax, ay] = phone.anchor(mr[0], mr[1]);
      const [bx, by] = phone.anchor(mr[0] + mr[2], mr[1] + mr[3]);
      glow.style.left = Math.min(ax, bx) + 'px';
      glow.style.top = Math.min(ay, by) + 'px';
      glow.style.width = Math.abs(bx - ax) + 'px';
      glow.style.height = Math.abs(by - ay) + 'px';
      const gp = eo(lin(t, t2 + 0.2, t2 + 0.8)) * (0.72 + 0.28 * Math.sin(t * 3.2));
      glow.style.opacity = gp;
      glow.style.display = t < t2 + 0.15 ? 'none' : '';
      return 0.3;
    };
  });

  /* ======================= 7. STICKY TABLE HEADER ======================= */
  def('sticky', (root, tl, sc) => {
    const kick = el('div', 'kicker', '06 / 重点体验 · 粘滞表头');
    kick.style.cssText = 'position:absolute;left:84px;top:104px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `粘滞表头`);
    h.style.cssText = 'position:absolute;left:80px;top:140px;font-size:120px;letter-spacing:4px;filter:drop-shadow(0 0 34px rgba(25,211,171,.22));';
    root.appendChild(h);
    const sub = el('div', 'mono', `STICKY THEAD · 纵向吸顶 · 横向粘住 · 首列冻结`);
    sub.style.cssText = 'position:absolute;left:88px;top:286px;font-size:18px;color:#79cbb7;letter-spacing:1.5px;';
    root.appendChild(sub);

    const cV = card(root, 84, 350, 640, `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px">
        <span class="icon-btn">${ico('vertical_align_top', 26)}</span>
        <div class="kicker" style="font-size:13px">01 · VERTICAL</div>
      </div>
      <h3>纵向滚动：表头牢牢吸在筛选面板下方</h3>
      <p>35 行、上百个文件……怎么滚，列名都在眼前。筛选面板也一起粘在顶部。</p>`);

    const cH = card(root, 84, 350, 640, `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px">
        <span class="icon-btn">${ico('swap_horiz', 26)}</span>
        <div class="kicker" style="font-size:13px">02 · HORIZONTAL</div>
      </div>
      <h3>横向滚动：操作列冻结，表头文字一起粘住</h3>
      <p>宽表横滑时，左侧“操作”列不动；宽列标题滑到边缘会自己贴住，绝不串列错位。</p>`);

    const cAll = card(root, 84, 350, 640, `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px">
        <span class="icon-btn">${ico('done_all', 26)}</span>
        <div class="kicker" style="font-size:13px">03 · EVERYWHERE</div>
      </div>
      <h3>列表页 / 下载页 / 版本历史页 · 统一支持</h3>
      <p>连从右往左书写的 RTL 语言，也做了粘滞方向镜像适配。</p>
      <div style="margin-top:10px"><span class="chip amber">${ico('translate', 16)} RTL 镜像适配</span></div>`, 'amber-card');

    const code = V.codeCard(root, {
      x: 84, y: 462, w: 760, file: 'js/views/stickyTable.js', tag: '真实代码 · 修复 Chromium 错位', size: 15.5, lineStart: 326,
      code: `/**
 * 按当前横向滚动位置计算表头文本位移。
 * 读取几何与写入 transform 分两遍完成，避免反复触发布局。
 */
function syncStickyHeaderText() {
  if (!(stickyTextOffset > 0)) return;
  const rtl = isRTL();
  for (const [root, viewport] of roots) {
    ...
    const targetLeft = rtl
      ? viewportRight - stickyTextOffset - entry.textWidth
      : viewportLeft + stickyTextOffset;
    ...
    if (delta) entry.text.style.transform = \`translateX(\${delta}px)\`;
  }
}`,
    });

    const cProb = card(root, 84, 380, 660, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px;color:#ffcf66">PROBLEM</div>
      <h3 style="font-size:30px">数据一多，表头滑走<br>就不知道哪一列是哪一列</h3>
      <p style="margin-top:8px">35 行下载项 × 15 列信息，滚动之后全靠猜？</p>`, 'amber-card');

    const phone = new V.Phone(root).place(1260, 556, 0.93, 0, 0);
    const t1 = ls('s07_1'), t2 = ls('s07_2'), t3 = ls('s07_3'), t4 = ls('s07_4'), t5 = ls('s07_5');

    // 说明浮标卡（跟随手机左侧）
    const tagV = card(root, 680, 660, 330, `<div class="kicker" style="font-size:13px;color:#ffcf66">纵向吸顶</div><h3 style="font-size:23px;margin-top:4px">表头吸在筛选面板下方</h3>`);
    const tagH = card(root, 680, 660, 330, `<div class="kicker" style="font-size:13px;color:#ffcf66">横向粘滞</div><h3 style="font-size:23px;margin-top:4px">操作列冻结 · 表头文字贴边</h3>`);
    const tagD = card(root, 680, 660, 330, `<div class="kicker" style="font-size:13px">下载页 · 列表页 · 版本历史</div><h3 style="font-size:22px;margin-top:4px">同一套粘滞模块</h3>`);

    return (t) => {
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 46] });
      fx(sub, t, { in: [sc.start + 0.35, 0.45, 'up', 20] });

      // 左侧说明卡切换
      cProb.style.display = t >= t2 + 0.05 && t < t3 - 0.05 ? '' : 'none';
      fx(cProb, t, { in: [t2 + 0.12, 0.42, 'left', 30], out: [t3 - 0.15, 0.26, 'up', 14] });
      fx(cV, t, { in: [t3 - 0.1, 0.42, 'left', 30], out: [t3 + 5.0, 0.3, 'up', 14] });
      fx(cH, t, { in: [t3 + 5.15, 0.42, 'left', 30], out: [t4 + 1.3, 0.3, 'up', 14] });
      fx(cAll, t, { in: [t4 + 1.45, 0.42, 'left', 30], out: [t5 - 0.35, 0.28, 'up', 14] });
      fx(code, t, { in: [t5 - 0.05, 0.45, 'up', 28] });
      code.style.display = t >= t5 - 0.35 ? '' : 'none';

      // 阶段与帧序列
      let clip = 'ax_all_v', clipT = 0, maxF = 165, z = 1, fx0 = 225, fy0 = 500;
      const pB = t3 + 0.05;      // 纵向粘滞演示（重播）
      const pC = t3 + 5.25;      // 横向粘滞演示
      const pD = t4 + 1.5;       // 统一支持轮播
      const pE = t5 - 0.2;       // 保持列表页帧
      if (t < pB) {
        clip = 'ax_all_v'; clipT = t - (t2 + 0.1); maxF = 165;
      } else if (t < pC) {
        clip = 'ax_all_v'; clipT = (t - pB) * 1.12; maxF = 165;
        z = 1.0;
      } else if (t < pD) {
        clip = 'ax_all_h'; clipT = t - pC; maxF = 150;
      } else if (t < pD + 1.7) {
        clip = 'fcl_h'; clipT = t - pD; maxF = 96;
      } else if (t < pD + 3.3) {
        clip = 'list_h'; clipT = t - (pD + 1.7); maxF = 96;
      } else {
        clip = 'list_v'; clipT = t - (pD + 3.3); maxF = 120;
      }
      phone.frame(clip, Math.max(0, clipT), 30, maxF);
      phone.setView(z, fx0, fy0);
      phone.apply(1260 + Math.sin(t * 0.45) * 4, 556 + Math.sin(t * 0.8) * 6, 0.93, Math.sin(t * 0.5) * 0.8, 0);

      // 浮标卡
      const phV = t >= pB + 0.2 && t < pC - 0.15;
      const phH = t >= pC + 0.15 && t < pD - 0.15;
      const phD = t >= pD + 0.15 && t < pE;
      fx(tagV, t, { in: [pB + 0.2, 0.4, 'left', 24], out: [pC - 0.15, 0.2, 'up', 10] });
      tagV.style.display = phV ? '' : 'none';
      fx(tagH, t, { in: [pC + 0.15, 0.4, 'left', 24], out: [pD - 0.15, 0.2, 'up', 10] });
      tagH.style.display = phH ? '' : 'none';
      fx(tagD, t, { in: [pD + 0.15, 0.4, 'left', 24], out: [pE, 0.25, 'up', 10] });
      tagD.style.display = phD ? '' : 'none';
      return 0.34;
    };
  });

  /* ======================= 8. SETTINGS ======================= */
  def('settings', (root, tl, sc) => {
    const kick = el('div', 'kicker', '07 / 个性化设置');
    kick.style.cssText = 'position:absolute;left:950px;top:108px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `主题 · 行为<br><span class="grad">语言设置</span>`);
    h.style.cssText = 'position:absolute;left:946px;top:146px;font-size:74px;line-height:1.12;';
    root.appendChild(h);

    // 主题色块
    const colors = ['#ffc107', '#2196f3', '#607d8b', '#795548', '#00bcd4', '#ff5722', '#673ab7', '#4caf50', '#9e9e9e', '#3f51b5', '#03a9f4', '#8bc34a', '#cddc39', '#ff9800', '#e91e63', '#9c27b0', '#f44336', '#009688', '#ffeb3b'];
    const grid = el('div', '', colors.map((c, i) => `<div class="swatch" data-c="${c}" style="position:relative;width:70px;height:70px;background:${c};border-radius:16px;opacity:0"></div>`).join(''));
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(10,70px);gap:12px;';
    grid.style.position = 'absolute'; grid.style.left = '950px'; grid.style.top = '360px';
    root.appendChild(grid);
    const swEls = [...grid.children];

    const themeBlock = card(root, 946, 560, 520, `
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <span class="chip solid">Dark</span><span class="chip">Light</span><span class="chip">Auto</span>
      </div>
      <h3>19 种主色 × 16 种强调色</h3>
      <p>点一下立刻换装，深色主题下也能玩出花样，无需刷新。</p>`);
    const themeStat = el('div', '', `
      <div><div class="stat-big grad">19</div><div class="stat-cap">主色方案</div></div>
      <div style="margin-left:60px"><div class="stat-big grad">16</div><div class="stat-cap">强调色</div></div>`);
    themeStat.style.cssText = 'position:absolute;left:1500px;top:600px;display:flex;opacity:0;';
    root.appendChild(themeStat);

    // 行为设置
    const behBlock = el('div', '', `
      ${[['text_fields', '字节数格式化前缀', 'IEC 二进制 / SI 十进制'], ['bookmark', '书签默认打开方式', '详情页 / 下载页 / 文档页 / 版本历史'], ['list', '资源列表默认打开方式', '按你的习惯直达'], ['tune', 'Toast、图标尺寸、统计开关', '细节全部可调']].map(([ic, t1, t2]) =>
        `<div style="display:flex;align-items:center;gap:16px;background:rgba(10,32,27,.82);border:1px solid rgba(80,230,195,.22);border-radius:16px;padding:16px 22px;margin-bottom:13px;width:700px">
          <span class="icon-btn">${ico(ic, 24)}</span>
          <div><div style="font-size:23px;font-weight:800">${t1}</div><div style="font-size:15px;color:#8fb4aa;margin-top:2px">${t2}</div></div>
        </div>`).join('')}`);
    behBlock.style.cssText = 'position:absolute;left:946px;top:360px;';
    root.appendChild(behBlock);
    const behDivs = [...behBlock.children];

    // 语言设置
    const langs = [['简体中文', 'zh-CN', true], ['English', 'en-US'], ['日本語', 'ja-JP'], ['Français', 'fr-FR'], ['Русский', 'ru-RU'], ['العربية', 'ar', false, 'RTL'], ['Español', 'es-ES']];
    const langBlock = el('div', '', `
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px;width:760px">
        ${langs.map(([n, code, cur, rtl]) => `<span class="chip ${cur ? 'solid' : rtl ? 'amber' : ''}" style="font-size:19px;padding:10px 16px">${n} <span class="mono" style="opacity:.7;font-size:14px">${code}</span>${rtl ? ' · RTL' : ''}</span>`).join('')}
      </div>
      <div style="display:flex;gap:14px;align-items:center">
        <span class="icon-btn">${ico('drag_indicator', 24)}</span>
        <div style="font-size:22px;font-weight:700">列表顺序 = 回退顺序，拖动即可调整</div>
      </div>
      <div style="display:flex;gap:14px;align-items:center;margin-top:14px">
        <span class="icon-btn amber" style="background:rgba(255,207,102,.12);border-color:rgba(255,207,102,.4);color:#ffcf66">${ico('swap_horiz', 24)}</span>
        <div style="font-size:22px;font-weight:700">阿拉伯语：整站 RTL 镜像布局</div>
      </div>`);
    langBlock.style.cssText = 'position:absolute;left:946px;top:360px;';
    root.appendChild(langBlock);

    const phone = new V.Phone(root).place(500, 556, 0.85, 0, 0);

    return (t) => {
      const t1 = ls('s08_1'), t2 = ls('s08_2'), t3 = ls('s08_3');
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40] });

      // 主题段
      const themeOn = t < t2 - 0.35;
      const behOn = t >= t2 - 0.35 && t < t3 - 0.35;
      const langOn = t >= t3 - 0.35;
      grid.style.display = themeOn ? 'grid' : 'none';
      const pick = t >= sc.start + 3.0;
      swEls.forEach((s, i) => {
        if (!themeOn) return;
        const t0 = sc.start + 0.5 + i * 0.055;
        const p = eo(lin(t, t0, t0 + 0.34));
        const on = pick && s.dataset.c === '#673ab7';
        s.style.opacity = p.toFixed(3);
        s.style.transform = `scale(${(V.lerp(0.3, 1, p) * (on ? 1.16 : 1)).toFixed(3)})`;
        s.style.boxShadow = on ? '0 0 0 4px #ffcf66, 0 0 30px rgba(255,207,102,.6)' : '0 10px 26px rgba(0,0,0,.35)';
      });
      fx(themeBlock, t, { in: [sc.start + 0.8, 0.45, 'up', 26], out: [t2 - 0.45, 0.25, 'up', 10] });
      fx(themeStat, t, { in: [sc.start + 1.7, 0.45, 'up', 26], out: [t2 - 0.45, 0.25, 'up', 10] });
      themeBlock.style.display = themeOn ? '' : 'none';
      themeStat.style.display = themeOn ? 'flex' : 'none';

      // 行为段
      behBlock.style.display = behOn ? '' : 'none';
      behDivs.forEach((d, i) => { if (behOn) fx(d, t, { in: [t2 - 0.15 + i * 0.16, 0.4, 'left', 30] }); });

      // 语言段
      langBlock.style.display = langOn ? '' : 'none';
      if (langOn) fx(langBlock, t, { in: [t3 - 0.15, 0.45, 'left', 30] });

      // 手机画面
      if (t < sc.start + 2.9) phone.shot('theme_default');
      else if (t < t2 - 0.35) phone.shot('theme_alt');
      else if (t < t3 - 0.35) phone.shot('behavior');
      else if (t < t3 + 2.1) phone.shot('language');
      else phone.shot('home_ar');
      phone.setView(1, 225, 500);
      const pop = t >= sc.start + 2.9 && t < sc.start + 3.4 ? 1 + 0.045 * Math.sin(((t - sc.start - 2.9) / 0.5) * Math.PI) : 1;
      phone.apply(500 + Math.sin(t * 0.5) * 6, 556 + Math.sin(t * 0.85) * 8, 0.85 * pop, Math.sin(t * 0.55) * 1.4, 0);
      return 0.3;
    };
  });

  /* ======================= 9. COMMUNITY ======================= */
  def('community', (root, tl, sc) => {
    const kick = el('div', 'kicker', '08 / 用爱发电的社区');
    kick.style.cssText = 'position:absolute;left:104px;top:108px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `没有金主<br><span class="grad">只有用爱发电的玩家</span>`);
    h.style.cssText = 'position:absolute;left:100px;top:146px;font-size:72px;line-height:1.12;';
    root.appendChild(h);

    const contribs = [
      ['XiaoluoFoxington', '洛狐 · 站长 / 主线路', '/assets/site/avatars/XiaoluoFoxington.png'],
      ['Lemwood', '柠枺 · 域名 / 服务器', '/assets/site/avatars/Lemwood.png'],
      ['haha252', '哈哈 · 枫源镜像', '/assets/site/avatars/haha252.png'],
      ['Linkong', '线路5', '/assets/site/avatars/Linkong.png'],
      ['LateDream', '晚梦 · 代码贡献', ''],
      ['239LAN_', '创想镜像', ''],
      ['lisongyun', '线路9', ''],
      ['MLFKWMC', '线路8', ''],
      ['马铃薯_potato', '线路12', ''],
    ];
    const people = el('div', '', contribs.map(([n, role, img]) => `
      <div style="display:flex;align-items:center;gap:10px;background:rgba(10,32,27,.8);border:1px solid rgba(80,230,195,.2);border-radius:14px;padding:8px 14px 8px 8px;margin:0 10px 10px 0">
        ${img ? `<img src="${img}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:1px solid rgba(100,240,205,.45)">`
        : `<div style="width:44px;height:44px;border-radius:50%;background:linear-gradient(140deg,#1d8f7c,#0c3c33);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:#9ff3dc">${n[0]}</div>`}
        <div><div style="font-size:18px;font-weight:800">${n}</div><div style="font-size:12.5px;color:#8fb4aa">${role}</div></div>
      </div>`).join(''));
    people.style.cssText = 'position:absolute;left:104px;top:380px;width:800px;display:flex;flex-wrap:wrap;';
    root.appendChild(people);
    const pEls = [...people.children];

    const line = card(root, 104, 640, 760, `
      <p style="font-size:21px;color:#d6f5ec">站长自费提供主线路，八位伙伴贡献镜像、域名与代码；每位开发者和每个开源项目，都清清楚楚列在「关于网站」。</p>
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <span class="chip">${ico('hub', 16)} 8 条公益线路</span>
        <span class="chip">${ico('diversity_3', 16)} 9 位贡献者</span>
        <span class="chip amber">${ico('block', 16)} 0 广告 · 0 收费</span>
      </div>`);

    const stack = el('div', '', `开源项目：` + ['MDUI 1.0.2', 'UAParser.js', 'Marked', 'DOMPurify', 'Material Icons'].map((n) => `<span class="chip mono" style="font-size:14px;padding:5px 11px;margin-left:8px">${n}</span>`).join(''));
    stack.style.cssText = 'position:absolute;left:104px;top:880px;font-size:16px;color:#8fb4aa;display:flex;align-items:center;';
    root.appendChild(stack);

    const phone = new V.Phone(root).place(1400, 556, 0.81, 0, 0);

    return (t) => {
      const t1 = ls('s09_1'), t2 = ls('s09_2');
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40] });
      pEls.forEach((p, i) => fx(p, t, { in: [sc.start + 0.5 + i * 0.08, 0.35, 'scale-soft', 0] }));
      fx(line, t, { in: [t2 - 0.1, 0.45, 'left', 30] });
      fx(stack, t, { in: [t2 + 2.3, 0.45, 'up', 20] });

      if (t < t2 - 0.2) phone.shot('about_top');
      else if (t < t2 + 1.8) phone.shot('about_mirrors');
      else if (t < t2 + 4.4) phone.shot('about_contributors');
      else phone.shot('about_oss');
      phone.setView(1, 225, 500);
      phone.apply(1400 + Math.sin(t * 0.5) * 6, 556 + Math.sin(t * 0.85) * 8, 0.81, Math.sin(t * 0.55) * 1.4, 0);
      return 0.38;
    };
  });

  /* ======================= 10. TECH / CODE ======================= */
  def('tech', (root, tl, sc) => {
    const kick = el('div', 'kicker', '09 / 技术力 · 真实代码');
    kick.style.cssText = 'position:absolute;left:92px;top:104px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `纯原生<br><span class="grad">零构建</span>`);
    h.style.cssText = 'position:absolute;left:88px;top:140px;font-size:104px;line-height:1.06;';
    root.appendChild(h);
    const chips = el('div', '', `
      <span class="chip">HTML</span><span class="chip">CSS</span><span class="chip">JavaScript ES Module</span>
      <span class="chip amber">0 框架</span><span class="chip amber">0 构建</span>`);
    chips.style.cssText = 'position:absolute;left:96px;top:440px;display:flex;gap:9px;flex-wrap:wrap;width:640px;';
    root.appendChild(chips);
    const chipEls = [...chips.children];

    const statsData = [['9,138', '行 JS 代码'], ['69', '个 JS 模块'], ['309', '个数据 JSON'], ['1,030', '次 Git 提交']];
    const stats = el('div', '', statsData.map(([n, c]) => `<div style="margin-left:44px;text-align:right"><div class="heading grad" style="font-size:56px">${n}</div><div style="font-size:15px;color:#8fb4aa">${c}</div></div>`).join(''));
    stats.style.cssText = 'position:absolute;right:60px;top:112px;display:flex;align-items:flex-end;';
    root.appendChild(stats);
    const statEls = [...stats.children];

    // Phase A：文件结构
    const tree = V.codeCard(root, {
      x: 820, y: 330, w: 1020, file: 'FCL.downsite.NEW / 项目结构', tag: '纯静态 · 所见即所得', size: 19,
      code: `index.html / 404.html     页面宿主
html/                     子页面模板（列表 / 详情 / 下载 / 介绍 / 版本历史 / 设置）
data/                     数据源（软件、标签、线路、公告、下载数据）
css/                      MDUI + 自制主题增强 + 补丁 + RTL 适配
js/
  common/ controllers/ domain/ repositories/ views/
  adapters/download/     每种下载源一个纯函数适配器
  http/ security/ i18n/  请求客户端 · 净化边界 · 7 种语言
media/                    图片 / 字体 / 音效
scripts/auto-sync/        线路1 自动同步（GitHub Actions 调用）
docs/                     开发文档：i18n / 自动同步设计 / 镜像接入`,
    });
    const featA = card(root, 92, 560, 620, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">NO FRAMEWORK · NO BUILD</div>
      <h3>返璞归真，但有分层架构</h3>
      <p>原生 HTML / CSS / JS，浏览器直接运行；repositories、controllers、views、domain、adapters 各司其职。</p>`);

    // Phase B：分层架构图
    const layers = [
      ['入口', 'js/list.js · detail.js · down.js · common.js', '#3fe7c0'],
      ['controllers', '页面状态 · 请求序号 · 取消链', '#5fd3ff'],
      ['domain', 'autoSelect · downloadFilter · systemInfo · i18n', '#ffcf66'],
      ['repositories + adapters', 'downloadRepository · 9 个下载源适配器', '#ff9ec4'],
      ['views + security', '只写 DOM · DOMPurify 净化边界', '#a7f3d0'],
    ];
    const layersWrap = el('div', '', layers.map(([name, desc, c], i) => `
      <div style="display:flex;align-items:center;gap:18px;margin-bottom:14px">
        <div style="width:290px;padding:14px 18px;border-radius:14px;background:${c}14;border:1px solid ${c}55;color:${c};font-weight:800;font-size:22px;text-align:center">${name}</div>
        <div style="font-size:19px;color:#b7d8ce;font-family:'Fira Code',monospace">${desc}</div>
      </div>`).join(''));
    layersWrap.style.cssText = 'position:absolute;left:840px;top:330px;width:1000px;';
    root.appendChild(layersWrap);
    const layerEls = [...layersWrap.children];
    const codeB = V.codeCard(root, {
      x: 92, y: 560, w: 710, file: 'js/domain/downloadFilter.js', tag: '真实代码', size: 15.5, lineStart: 211,
      code: `function isVisible(categoryKeys, state) {
  if (state?.showAll) return true;
  for (const key of CATEGORY_ORDER) {
    if (state?.checked?.[key] && categoryKeys.has(key)) return true;
  }
  return false;
}`,
    });

    // Phase C：自动同步
    const pipeSteps = [['cloud_download', '探测 GitHub Releases'], ['fact_check', 'probe job · 无更新直接跳过'], ['sync', 'sync job · 离线下载 / 取直链'], ['data_object', '写入 JSON · 分软件提交']];
    const pipe = el('div', '', pipeSteps.map(([ic, t1], i) => `
      <div style="display:flex;align-items:center">
        <div style="width:210px;padding:14px 12px;border-radius:14px;background:rgba(25,211,171,.09);border:1px solid rgba(80,235,200,.3);text-align:center">
          <i class="material-icons" style="font-size:28px;color:#6ff0c8">${ic}</i>
          <div style="font-size:16px;font-weight:700;margin-top:4px;line-height:1.3">${t1}</div>
        </div>
        ${i < pipeSteps.length - 1 ? '<i class="material-icons" style="margin:0 10px;color:#4fd8b6;font-size:26px">arrow_forward</i>' : ''}
      </div>`).join(''));
    pipe.style.cssText = 'position:absolute;left:840px;top:330px;display:flex;align-items:center;';
    root.appendChild(pipe);
    const pipeEls = [...pipe.children];
    const codeC = V.codeCard(root, {
      x: 840, y: 490, w: 1000, file: '.github/workflows/auto-sync.yml', tag: 'GitHub Actions · 每日 0 点', size: 16.5, lineStart: 56,
      code: `jobs:
  probe:
    # 只读探测：无候选新版本时，重量级的 sync job 完全不调度
    outputs:
      needs_sync: \${{ steps.probe.outputs.needs_sync }}
  sync:
    needs: probe
    if: needs.probe.outputs.needs_sync == 'true'
    steps:
      - name: 运行自动同步
        run: node scripts/auto-sync/sync.mjs
        env:
          H1111_SESSION: \${{ secrets.H1111_SESSION }}
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}`,
    });
    const codeC2 = V.codeCard(root, {
      x: 92, y: 560, w: 690, file: 'git log --oneline', tag: '1,030 commits', size: 15.5,
      code: `[GHA] 新增：内容：数据源：资源id-20：v2.7呜~
[GHA] 新增：内容：数据源：资源id-15：v1.11.6呜~
[AI-A] 修复：功能&样式：表头粘滞：Chromium下文本错位呜~
[AI-A] 新增：界面：粘滞表格：表头文本横向粘滞呜~
[AI-A] 新增：功能：下载筛选：鸿蒙系统匹配区分纯血与非纯血呜~`,
    });

    // Phase D：细节三卡
    const d1 = V.codeCard(root, {
      x: 840, y: 330, w: 620, file: 'js/common/i18n.js', tag: '缺失自动回退', size: 14.5, lineStart: 125,
      code: `function lookupTranslation(key) {
  for (const lang of languageOrder) {
    const value = getNestedValue(LANGUAGE_PACKS[lang], key);
    if (value !== undefined) return value;
  }
  return undefined;
}`,
    });
    const d2 = card(root, 1490, 330, 350, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">SECURITY</div>
      <h3>${ico('security', 25)} 内容净化</h3>
      <p>Marked + DOMPurify（SRI 校验）处理远程 Markdown / HTML，非法内容不进 DOM。</p>`);
    const d3 = card(root, 1490, 600, 350, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">A11Y</div>
      <h3>${ico('accessibility_new', 25)} 键盘无障碍</h3>
      <p>完整 ARIA 标签、键盘可操作、焦点管理，读屏也能顺畅逛完整个站点。</p>`);
    const codeD = V.codeCard(root, {
      x: 92, y: 560, w: 710, file: 'js/common/i18n.js', tag: '回退不炸页面', size: 14.5, lineStart: 484,
      code: `export function tOr(key, fallback, params = null) {
  try {
    const value = lookupTranslation(key);
    if (value !== undefined) return interpolate(value, params);
  } catch (error) {
    logWarn(error, t('logger.context.i18nTranslateError', { key }));
  }
  return fallback;
}`,
    });

    return (t) => {
      const t1 = ls('s10_1'), t2 = ls('s10_2'), t3 = ls('s10_3'), t4 = ls('s10_4');
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40] });
      chipEls.forEach((c, i) => fx(c, t, { in: [sc.start + 0.55 + i * 0.1, 0.36, 'up', 18] }));
      statEls.forEach((s, i) => fx(s, t, { in: [sc.start + 0.35 + i * 0.11, 0.4, 'up', 22] }));

      const pA = t < t2 - 0.4;
      const pB = t >= t2 - 0.4 && t < t3 - 0.4;
      const pC = t >= t3 - 0.4 && t < t4 - 0.4;
      const pD = t >= t4 - 0.4;

      // 各阶段左侧说明卡
      fx(featA, t, { in: [sc.start + 0.9, 0.45, 'left', 30], out: [t2 - 0.5, 0.25, 'up', 10] });
      featA.style.display = pA ? '' : 'none';

      tree.style.display = t >= sc.start + 0.5 && pA ? '' : 'none';
      if (pA) fx(tree, t, { in: [sc.start + 0.5, 0.5, 'up', 30] });

      layersWrap.style.display = pB ? '' : 'none';
      layerEls.forEach((l, i) => { if (pB) fx(l, t, { in: [t2 - 0.3 + i * 0.14, 0.38, 'right', 26] }); });
      codeB.style.display = pB ? '' : 'none';
      if (pB) fx(codeB, t, { in: [t2 + 0.2, 0.45, 'up', 26] });

      pipe.style.display = pC ? 'flex' : 'none';
      pipeEls.forEach((l, i) => { if (pC) fx(l, t, { in: [t3 - 0.25 + i * 0.16, 0.38, 'right', 24] }); });
      codeC.style.display = pC ? '' : 'none';
      if (pC) fx(codeC, t, { in: [t3 + 0.35, 0.45, 'up', 26] });
      codeC2.style.display = pC ? '' : 'none';
      if (pC) fx(codeC2, t, { in: [t3 + 0.7, 0.45, 'up', 26] });

      d1.style.display = pD ? '' : 'none';
      d2.style.display = pD ? '' : 'none';
      d3.style.display = pD ? '' : 'none';
      codeD.style.display = pD ? '' : 'none';
      if (pD) {
        fx(d1, t, { in: [t4 - 0.3, 0.45, 'up', 26] });
        fx(d2, t, { in: [t4 - 0.05, 0.42, 'up', 22] });
        fx(d3, t, { in: [t4 + 0.25, 0.42, 'up', 22] });
        fx(codeD, t, { in: [t4 + 0.1, 0.45, 'up', 26] });
      }
      return 0.12;
    };
  });

  /* ======================= 11. ENDING ======================= */
  def('ending', (root, tl, sc) => {
    // 背景三台手机扇形装饰
    const pL = new V.Phone(root).place(330, 640, 0.55, 8, -8);
    const pR = new V.Phone(root).place(1590, 640, 0.55, -8, 8);
    pL.shot('home'); pR.shot('down_fcl_table');
    pL.root.style.opacity = 0.42; pR.root.style.opacity = 0.42;
    pL.root.style.filter = 'blur(1.5px)'; pR.root.style.filter = 'blur(1.5px)';

    const kick = el('div', 'kicker', '认准这一个站');
    kick.style.cssText = 'position:absolute;left:0;top:96px;width:1920px;text-align:center;justify-content:center;font-size:19px;';
    root.appendChild(kick);

    const warn = el('div', 'heading', `别再在各种奇奇怪怪的网站里碰运气了`);
    warn.style.cssText = 'position:absolute;left:0;top:150px;width:1920px;text-align:center;font-size:56px;color:#d9fff4;';
    root.appendChild(warn);

    const brand = el('div', '', `
      <img src="${V.ASSET}/site/fdn_icon.avif" style="width:112px;height:112px;border-radius:26px;box-shadow:0 0 60px rgba(25,211,171,.55)">
      <div style="margin-left:26px;text-align:left">
        <div class="heading" style="font-size:92px;line-height:1">FCL 下载站</div>
        <div class="mono" style="font-size:18px;color:#8fc2b4;letter-spacing:2px;margin-top:6px">PLAYER COMMUNITY · NON-PROFIT · OPEN SOURCE</div>
      </div>`);
    brand.style.cssText = 'position:absolute;left:0;top:300px;width:1920px;display:flex;align-items:center;justify-content:center;';
    root.appendChild(brand);

    const urlWrap = el('div', '', `
      <div class="heading grad" style="font-size:120px;letter-spacing:2px;filter:drop-shadow(0 0 46px rgba(25,211,171,.35))">foldcraftlauncher.cn</div>`);
    urlWrap.style.cssText = 'position:absolute;left:0;top:520px;width:1920px;text-align:center;';
    root.appendChild(urlWrap);

    const badges = el('div', '', `
      <span class="badge warn" style="font-size:17px;padding:10px 16px">${ico('verified', 18)} 主域名 · 认准它</span>
      <span class="badge ghost" style="font-size:17px;padding:10px 16px;margin-left:12px">${ico('code', 18)} GitHub · XiaoluoFoxington/FCL.downsite.NEW</span>
      <span class="badge ghost" style="font-size:17px;padding:10px 16px;margin-left:12px">${ico('volunteer_activism', 18)} 非官方公益 · 用爱发电</span>`);
    badges.style.cssText = 'position:absolute;left:0;top:690px;width:1920px;text-align:center;display:flex;justify-content:center;gap:4px;';
    root.appendChild(badges);
    const badgeEls = [...badges.children];

    const byebye = el('div', 'heading grad', `我们站里见！`);
    byebye.style.cssText = 'position:absolute;left:0;top:770px;width:1920px;text-align:center;font-size:118px;letter-spacing:6px;filter:drop-shadow(0 0 40px rgba(25,211,171,.3));';
    root.appendChild(byebye);

    const foot = el('div', '', `本站为玩家社区搭建的非官方公益下载站，与 Mojang、微软及任何启动器开发者均无隶属关系`);
    foot.style.cssText = 'position:absolute;left:0;bottom:40px;width:1920px;text-align:center;font-size:15px;color:#6f9c90;letter-spacing:1px;';
    root.appendChild(foot);

    const fox = el('img', '');
    fox.src = `${V.ASSET}/site/fox-corner.avif`;
    fox.style.cssText = 'position:absolute;right:34px;bottom:18px;width:190px;opacity:0.9;filter:drop-shadow(0 12px 26px rgba(0,0,0,.5));';
    root.appendChild(fox);
    const bubble = el('div', '', '认准这里呜~');
    bubble.style.cssText = 'position:absolute;right:212px;bottom:168px;background:#0f2c26;border:1px solid rgba(90,240,205,.35);color:#c9fbee;padding:8px 14px;border-radius:14px 14px 4px 14px;font-size:18px;font-weight:700;';
    root.appendChild(bubble);

    const t2 = ls('s11_2'), t3 = ls('s11_3'), t4 = ls('s11_4');

    return (t) => {
      fx(kick, t, { in: [sc.start + 0.1, 0.4, 'down', 20] });
      fx(warn, t, { in: [ls('s11_1') + 0.1, 0.45, 'up', 26] });
      fx(brand, t, { in: [t2 - 0.15, 0.55, 'scale', 0], out: [t4 - 0.35, 0.3, 'scale', 0] });
      fx(urlWrap, t, { in: [t2 + 0.35, 0.55, 'scale', 0], out: [t4 - 0.35, 0.3, 'scale', 0] });
      badgeEls.forEach((b, i) => fx(b, t, { in: [t3 + 0.1 + i * 0.15, 0.4, 'up', 18], out: [t4 - 0.35, 0.3, 'up', 12] }));
      fx(byebye, t, { in: [t4 - 0.05, 0.5, 'scale', 0] });
      fx(foot, t, { in: [t2 + 0.8, 0.5, 'up', 12] });
      fox.style.opacity = clamp(lin(t, t3, t3 + 0.6)) * 0.92;
      fox.style.transform = `translateY(${Math.sin(t * 2.0) * 5}px) rotate(${Math.sin(t * 1.2) * 2}deg)`;
      bubble.style.opacity = clamp(lin(t, t3 + 0.5, t3 + 0.9));
      pL.apply(330 + Math.sin(t * 0.4) * 6, 660 + Math.sin(t * 0.7) * 8, 0.55, 8, -8);
      pR.apply(1590 + Math.sin(t * 0.4 + 1) * 6, 660 + Math.sin(t * 0.7 + 1) * 8, 0.55, -8, 8);
      return 0.35;
    };
  });
})();
