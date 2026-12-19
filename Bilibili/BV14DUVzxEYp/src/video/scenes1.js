/* 场景 0-5：开场 / 认识 / 资源列表 / 详情 / 下载页 / 系统筛选 */
(function () {
  const { el, fx, lin, eo, eio, eob, lerp, clamp } = V;
  const ls = (id) => V.tl.lines.find((l) => l.id === id).start;
  const le = (id) => V.tl.lines.find((l) => l.id === id).end;
  const def = (name, build) => V.sceneDefs.push({ name, build });

  function mk(root, cls, html, st) {
    const e = el('div', cls, html);
    if (st) Object.assign(e.style, st);
    root.appendChild(e);
    return e;
  }
  function card(root, x, y, w, html, cls = '', st = {}) {
    const c = el('div', 'card ' + cls, html);
    c.style.left = x + 'px';
    c.style.top = y + 'px';
    c.style.width = w + 'px';
    Object.assign(c.style, st);
    root.appendChild(c);
    return c;
  }
  const ico = (name, size = 24) => `<i class="material-icons" style="font-size:${size}px;line-height:1">${name}</i>`;

  /* ======================= 0. HOOK ======================= */
  def('hook', (root, tl, sc) => {
    mk(root, 'heading', '04', {
      position: 'absolute', right: '60px', top: '40px', fontSize: '300px', color: 'rgba(30,120,105,0.10)', letterSpacing: '-8px',
    });
    const kick = el('div', 'kicker', `COMMUNITY DOWNLOAD HUB&nbsp;&nbsp;·&nbsp;&nbsp;第 4 次重制`);
    kick.style.cssText = 'position:absolute;left:110px;top:150px;font-size:19px;';
    root.appendChild(kick);

    const l1 = el('div', 'heading', `手机玩《我的世界》<span class="amber">Java 版</span>`);
    l1.style.cssText = 'position:absolute;left:104px;top:196px;font-size:94px;';
    root.appendChild(l1);

    const l2 = el('div', 'heading', `下载资源，认准`);
    l2.style.cssText = 'position:absolute;left:104px;top:316px;font-size:94px;color:#e9fff9;';
    root.appendChild(l2);

    const big = el('div', 'heading grad', `这一个站`);
    big.style.cssText = 'position:absolute;left:96px;top:408px;font-size:216px;letter-spacing:6px;filter:drop-shadow(0 0 42px rgba(25,211,171,0.28));';
    root.appendChild(big);
    const bar = el('div', '');
    bar.style.cssText = 'position:absolute;left:116px;top:648px;width:660px;height:9px;border-radius:5px;background:linear-gradient(90deg,#7df7cc,#19d3ab 60%,rgba(25,211,171,0));transform-origin:left center;';
    root.appendChild(bar);

    const chips = el('div', '', `
      <span class="chip"><i class="material-icons" style="font-size:17px">bolt</i>纯静态 · 零后端</span>
      <span class="chip"><i class="material-icons" style="font-size:17px">code</i>完全开源</span>
      <span class="chip amber"><i class="material-icons" style="font-size:17px">inventory_2</i>25 个资源条目</span>
      <span class="chip"><i class="material-icons" style="font-size:17px">hub</i>多条公益线路</span>`);
    chips.style.cssText = 'position:absolute;left:110px;top:676px;display:flex;gap:12px;';
    root.appendChild(chips);
    chips.querySelectorAll('.chip').forEach((c) => { c.style.opacity = 0; });

    const urlCard = el('div', '', `
      <img src="${V.ASSET}/site/fdn_icon.avif" style="width:78px;height:78px;border-radius:18px;box-shadow:0 0 34px rgba(25,211,171,.4)">
      <div style="margin-left:20px">
        <div style="font-size:25px;font-weight:800;letter-spacing:2px;color:#d9fff4">FCL 下载站 <span class="badge warn" style="vertical-align:3px;margin-left:8px">认准主域名</span></div>
        <div class="mono grad" style="font-size:47px;font-weight:700;letter-spacing:1px;margin-top:2px">foldcraftlauncher.cn</div>
      </div>`);
    urlCard.style.cssText = 'position:absolute;left:106px;top:750px;display:flex;align-items:center;padding:18px 28px 18px 22px;border-radius:24px;background:linear-gradient(100deg,rgba(16,48,41,.94),rgba(8,26,22,.92));border:1px solid rgba(90,240,205,.35);box-shadow:0 24px 70px rgba(0,0,0,.5),0 0 60px rgba(20,200,165,.14);';
    root.appendChild(urlCard);

    const stats = el('div', '', `
      ${[['25', '资源条目'], ['8', '条下载线路'], ['7', '种语言'], ['1,030+', '次提交']].map(([n, c]) =>
        `<div style="margin-right:56px"><div class="heading grad" style="font-size:54px">${n}</div><div style="font-size:17px;color:#8fb4aa;letter-spacing:1px;margin-top:2px">${c}</div></div>`).join('')}`);
    stats.style.cssText = 'position:absolute;left:112px;top:936px;display:flex;align-items:flex-end;';
    root.appendChild(stats);
    const statDivs = [...stats.children];

    // 装饰圆环
    const ring1 = mk(root, '', '', {
      position: 'absolute', left: '1182px', top: '80px', width: '700px', height: '700px', borderRadius: '50%',
      border: '1px dashed rgba(80,230,195,0.20)',
    });
    const ring2 = mk(root, '', '', {
      position: 'absolute', left: '1250px', top: '148px', width: '564px', height: '564px', borderRadius: '50%',
      border: '1px solid rgba(80,230,195,0.10)',
    });
    const side = mk(root, 'mono', 'FOLD CRAFT LAUNCHER · MINECRAFT JAVA EDITION · ANDROID', {
      position: 'absolute', right: '34px', top: '540px', transform: 'rotate(90deg)', transformOrigin: 'right top',
      fontSize: '13px', color: 'rgba(140,195,182,0.45)', letterSpacing: '3px', whiteSpace: 'nowrap',
    });

    const phone = new V.Phone(root).place(1430, 548, 0.80, -9, 0);
    const cuts = [
      [0.35, 'home', 1.0],
      [1.55, 'list_default', 1.0],
      [2.85, 'detail_fcl', 1.0],
      [4.15, 'down_fcl_table', 1.0],
      [6.3, 'down_fcl_table', 1.38],
      [8.2, 'down_fcl_table', 1.38],
    ];

    return (t) => {
      const lt = t - sc.start;
      fx(kick, t, { in: [sc.start + 0.12, 0.45, 'right', 40] });
      fx(l1, t, { in: [sc.start + 0.22, 0.5, 'up', 46] });
      fx(l2, t, { in: [sc.start + 0.42, 0.5, 'up', 46] });
      const pb = eob(lin(t, sc.start + 0.85, sc.start + 1.42));
      big.style.opacity = clamp(lin(t, sc.start + 0.85, sc.start + 1.2));
      big.style.transform = `scale(${lerp(1.22, 1, pb)})`;
      bar.style.transform = `scaleX(${eo(lin(t, sc.start + 1.55, sc.start + 2.15))})`;
      chips.querySelectorAll('.chip').forEach((c, i) => {
        fx(c, t, { in: [sc.start + 2.2 + i * 0.16, 0.4, 'up', 20] });
      });
      fx(urlCard, t, { in: [sc.start + 4.72, 0.5, 'scale', 0] });
      statDivs.forEach((d, i) => fx(d, t, { in: [sc.start + 7.25 + i * 0.14, 0.45, 'up', 26] }));

      ring1.style.transform = `rotate(${(t * 8).toFixed(2)}deg)`;
      ring2.style.transform = `rotate(${(-t * 12).toFixed(2)}deg)`;

      let shotName = cuts[0][1], zoom = 1.0, cutT = cuts[0][0];
      const ltCuts = cuts;
      for (let i = 0; i < ltCuts.length; i++) {
        if (lt >= ltCuts[i][0]) {
          shotName = ltCuts[i][1];
          zoom = ltCuts[i][2];
          cutT = ltCuts[i][0];
        }
      }
      phone.shot(shotName);
      phone.setView(zoom, 225, zoom > 1 ? 600 : 500);
      const punch = 1 - 0.045 * (1 - eo(lin(lt, cutT, cutT + 0.36)));
      const ry = -9 + Math.sin(t * 0.7) * 2.4;
      phone.apply(1430 + Math.sin(t * 0.55) * 6, 548 + Math.sin(t * 0.9) * 10, 0.80 * punch, ry, Math.sin(t * 0.5) * 1.2);
      big.style.backgroundPosition = `${(t * 40) % 200}% 0`;
      return 0.72;
    };
  });

  /* ======================= 1. INTRO ======================= */
  def('intro', (root, tl, sc) => {
    const kick = el('div', 'kicker', 'ABOUT · 这是什么站');
    kick.style.cssText = 'position:absolute;left:104px;top:128px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `玩家社区自建<br><span class="grad">非官方公益下载站</span>`);
    h.style.cssText = 'position:absolute;left:100px;top:170px;font-size:86px;line-height:1.12;';
    root.appendChild(h);
    const sub = el('div', '', `<span class="chip amber">${ico('verified', 17)} 非官方 · 与 Mojang / 微软无关</span>&nbsp; <span class="chip">${ico('volunteer_activism', 17)} 公益免费 · 用爱发电</span>`);
    sub.style.cssText = 'position:absolute;left:108px;top:400px;display:flex;gap:10px;';
    root.appendChild(sub);

    const catTitle = el('div', 'mono', '// 在这里可以下载到');
    catTitle.style.cssText = 'position:absolute;left:110px;top:486px;font-size:16px;color:#55e6c1;letter-spacing:1px;';
    root.appendChild(catTitle);

    const cats = [
      ['FCL 启动器', 'launch', V.ASSET + '/site/fcl_icon.avif', '可以运行 Minecraft Java 版'],
      ['渲染器插件', 'auto_awesome', V.ASSET + '/site/mg_icon.avif', 'MobileGlues 等渲染器'],
      ['Vulkan 驱动', 'memory', '', 'FCL Driver Plugin 等驱动'],
      ['JRE 运行环境', 'coffee', '', 'Android OpenJDK 等 JRE'],
      ['FFmpeg 插件', 'movie', '', 'Pojav FFmpeg Plugin'],
      ['联机工具', 'hub', '', 'EnchantNet 等联机工具'],
    ];
    const catEls = cats.map(([name, icon, img, desc], i) => {
      const cx = 108 + (i % 2) * 430;
      const cy = 530 + Math.floor(i / 2) * 92;
      const c = el('div', '', `
        <div style="width:56px;height:56px;border-radius:14px;background:rgba(25,211,171,.1);border:1px solid rgba(70,230,195,.28);display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none">
          ${img ? `<img src="${img}" style="width:44px;height:44px;border-radius:9px">` : `<i class="material-icons" style="font-size:30px;color:#6ff0c8">${icon}</i>`}
        </div>
        <div style="margin-left:14px">
          <div style="font-size:24px;font-weight:800;letter-spacing:.5px">${name}</div>
          <div style="font-size:15px;color:#8fb4aa;margin-top:2px">${desc}</div>
        </div>`);
      c.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;display:flex;align-items:center;`;
      root.appendChild(c);
      return c;
    });

    // 底部三个特性卡
    const feats = el('div', '', `
      ${[['bolt', '纯静态', '零后端 · 任意静态托管'], ['lock_open', '完全开源', 'GitHub 公开仓库'], ['history', '第 4 次重制', '纯原生 HTML / CSS / JS']].map(([ic, t1, t2]) =>
        `<div style="display:flex;align-items:center;gap:14px;background:rgba(10,32,27,.75);border:1px solid rgba(80,230,195,.2);border-radius:16px;padding:14px 20px;margin-right:14px">
          <i class="material-icons" style="font-size:30px;color:#5cf0c4">${ic}</i>
          <div><div style="font-size:21px;font-weight:800">${t1}</div><div style="font-size:14px;color:#8fb4aa">${t2}</div></div>
        </div>`).join('')}`);
    feats.style.cssText = 'position:absolute;left:108px;top:880px;display:flex;';
    root.appendChild(feats);
    const featDivs = [...feats.children];

    const phone = new V.Phone(root).place(1400, 552, 0.80, 0, 0);

    return (t) => {
      const lt = t - sc.start;
      fx(kick, t, { in: [sc.start + 0.1, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.2, 0.5, 'up', 40] });
      fx(sub, t, { in: [sc.start + 0.75, 0.45, 'up', 22] });
      fx(catTitle, t, { in: [sc.start + 1.1, 0.4, 'up', 16] });
      const t2 = ls('s01_2');
      catEls.forEach((c, i) => fx(c, t, { in: [t2 + 0.05 + i * 0.92, 0.42, 'right', 34] }));
      const t3 = ls('s01_3');
      featDivs.forEach((d, i) => fx(d, t, { in: [t3 + 0.15 + i * 0.5, 0.45, 'up', 24] }));

      // 手机：首页 → 抽屉 → 首页
      if (lt < 5.2) phone.shot('home');
      else if (lt < 9.6) phone.shot('drawer');
      else phone.shot('home');
      phone.setView(1, 225, 500);
      phone.apply(1400 + Math.sin(t * 0.5) * 7, 552 + Math.sin(t * 0.85) * 9, 0.80, Math.sin(t * 0.6) * 1.6, 0);
      return 0.2;
    };
  });

  /* ======================= 2. LIST ======================= */
  def('list', (root, tl, sc) => {
    const kick = el('div', 'kicker', '01 / 资源列表');
    kick.style.cssText = 'position:absolute;left:930px;top:118px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `资源列表<br><span class="grad">可视化筛选</span>`);
    h.style.cssText = 'position:absolute;left:926px;top:158px;font-size:82px;line-height:1.1;';
    root.appendChild(h);

    const c1 = card(root, 930, 392, 420, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">VISUAL FILTER</div>
      <h3>与 / 或 / 非 随意叠加</h3>
      <p>按名称或标签自由组合条件，结果实时刷新。</p>
      <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px">
        <span class="chip amber">标签 = 启动器</span>
        <span class="chip">或 标签 = 渲染器</span>
      </div>
      <div class="mono" style="margin-top:14px;font-size:16px;color:#7df7cc">25 条 → 10 条 → 12 条</div>`);

    const c2 = card(root, 930, 652, 300, `
      <h3>${ico('bookmark', 24)} 收藏 & 排序</h3>
      <p>一键加入收藏；点击表头排序；清空、还原默认收藏。</p>`);
    const c3 = card(root, 1250, 652, 300, `
      <h3>${ico('table_rows', 24)} 粘滞首列</h3>
      <p>手机上表格太宽？横向滑动，首列与表头稳稳粘住。</p>`);
    const c4 = card(root, 930, 848, 620, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">ACTIONS</div>
      <div style="display:flex;gap:10px;margin-top:6px">
        <span class="chip">${ico('refresh', 16)} 刷新</span>
        <span class="chip">${ico('delete_sweep', 16)} 清空收藏</span>
        <span class="chip">${ico('restore', 16)} 还原默认收藏</span>
        <span class="chip amber">${ico('open_in_new', 16)} 默认打开方式</span>
      </div>`, '', { padding: '18px 24px' });

    const phone = new V.Phone(root).place(520, 556, 0.84, 0, 0);

    return (t) => {
      fx(kick, t, { in: [sc.start + 0.08, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.16, 0.48, 'up', 40] });
      const t1 = ls('s02_1'), t2 = ls('s02_2'), t3 = ls('s02_3'), t4 = ls('s02_4');
      fx(c1, t, { in: [t2 - 0.15, 0.45, 'left', 32] });
      fx(c2, t, { in: [t3 - 0.1, 0.45, 'left', 32] });
      fx(c4, t, { in: [t3 + 0.7, 0.45, 'left', 32] });
      fx(c3, t, { in: [t4 - 0.1, 0.45, 'left', 32] });

      let view = { z: 1, fx: 225, fy: 500 };
      if (t < t2 + 0.5) {
        phone.shot('list_default');
      } else if (t < t2 + 3.1) {
        phone.shot('list_filter_open');
      } else if (t < t2 + 5.6) {
        phone.shot('list_filter_launcher');
      } else if (t < t4 - 0.25) {
        phone.shot('list_filter_launcher_renderer');
      } else if (t < t4 + 2.45) {
        // 横向滚动实况：首列粘滞
        phone.frame('list_h', t - (t4 - 0.25), 30, 96);
      } else {
        phone.frame('list_v', t - (t4 + 2.45), 30, 120);
        view = { z: 1.0, fx: 225, fy: 500 };
      }
      phone.setView(view.z, view.fx, view.fy);
      phone.apply(520 + Math.sin(t * 0.5) * 6, 556 + Math.sin(t * 0.85) * 8, 0.84, Math.sin(t * 0.55) * 1.4, 0);
      return 0.25;
    };
  });

  /* ======================= 3. DETAIL / INTRO / RH ======================= */
  def('detail', (root, tl, sc) => {
    const kick = el('div', 'kicker', '02 / 资源详情');
    kick.style.cssText = 'position:absolute;left:104px;top:118px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `点进详情<br><span class="grad">四个入口，一眼可见</span>`);
    h.style.cssText = 'position:absolute;left:100px;top:158px;font-size:76px;line-height:1.12;';
    root.appendChild(h);

    const ops = el('div', '', `
      ${[['file_download', '下载资源'], ['description', '介绍文档'], ['track_changes', '版本历史'], ['bookmark', '加入收藏']].map(([ic, t1]) =>
        `<div style="display:flex;align-items:center;gap:14px;background:rgba(10,32,27,.8);border:1px solid rgba(80,230,195,.22);border-radius:15px;padding:14px 20px;margin-bottom:12px;width:360px">
          <i class="material-icons" style="font-size:28px;color:#63f2c8">${ic}</i><span style="font-size:24px;font-weight:800">${t1}</span>
        </div>`).join('')}`);
    ops.style.cssText = 'position:absolute;left:106px;top:398px;';
    root.appendChild(ops);
    const opDivs = [...ops.children];

    const info = el('div', '', `
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <span class="chip">${ico('info', 16)} 基本信息</span>
        <span class="chip">${ico('devices', 16)} 系统需求</span>
        <span class="chip">${ico('alt_route', 16)} 线路预览 · 自动选择</span>
        <span class="chip amber">${ico('forum', 16)} 评论区</span>
      </div>
      <div class="mono" style="margin-top:14px;font-size:15px;color:#79b7a6">FCL v1.3.5.3 · released 2026-12-17 · 10 个 Release 归档</div>`);
    info.style.cssText = 'position:absolute;left:106px;top:404px;width:620px;opacity:0;';
    root.appendChild(info);

    // 文档 / 版本历史小标签
    const docCard = card(root, 106, 540, 280, `
      <div class="kicker" style="font-size:12px">INTRO DOC</div>
      <h3 style="margin-top:6px">介绍文档</h3>
      <p>直接同步官方仓库 README，Markdown 安全渲染。</p>`);
    const rhCard = card(root, 410, 540, 300, `
      <div class="kicker" style="font-size:12px;color:#ffcf66">CHANGELOG</div>
      <h3 style="margin-top:6px">版本历史</h3>
      <p>按 GitHub Release 归档，更新内容与资源列表一目了然。</p>`, 'amber-card');

    const phone = new V.Phone(root).place(1400, 556, 0.82, 0, 0);
    const conn = new V.Conn(root);

    return (t) => {
      const t1 = ls('s03_1'), t2 = ls('s03_2'), t3 = ls('s03_3');
      fx(kick, t, { in: [sc.start + 0.08, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.16, 0.48, 'up', 40] });
      opDivs.forEach((d, i) => fx(d, t, { in: [t1 + 0.55 + i * 0.22, 0.4, 'right', 30], out: [t2 - 0.35, 0.3, 'up', 18] }));
      fx(info, t, { in: [t2 + 0.05, 0.45, 'up', 26], out: [t3 - 0.35, 0.3, 'up', 18] });
      fx(docCard, t, { in: [t3 + 0.1, 0.45, 'left', 30] });
      fx(rhCard, t, { in: [t3 + 1.1, 0.45, 'left', 30] });

      if (t < t2 + 2.2) {
        phone.shot('detail_fcl');
        phone.setView(1, 225, 500);
      } else if (t < t3 - 0.2) {
        phone.shot('detail_fcl_scrolled');
        phone.setView(1, 225, 500);
      } else if (t < t3 + 3.1) {
        phone.shot('intro_fcl');
        phone.setView(1.0, 225, 500);
      } else if (t < t3 + 4.6) {
        phone.shot('intro_fcl_scrolled');
        phone.setView(1.0, 225, 500);
      } else if (t < t3 + 6.2) {
        phone.shot('rh_fcl');
        phone.setView(1.0, 225, 500);
      } else {
        phone.shot('rh_fcl_scrolled');
        phone.setView(1.0, 225, 500);
      }
      phone.apply(1400 + Math.sin(t * 0.5) * 6, 556 + Math.sin(t * 0.85) * 8, 0.82, Math.sin(t * 0.55) * 1.4, 0);
      // 连线：四个入口 → 第一张操作卡
      conn.update(t, t1 + 0.5, t2 - 0.3, phone, 225, 165, opDivs[0], {});
      return 0.22;
    };
  });

  /* ======================= 4. DOWNLOAD SELECTORS ======================= */
  def('down', (root, tl, sc) => {
    const kick = el('div', 'kicker', '03 / 下载页 · 线路与版本');
    kick.style.cssText = 'position:absolute;left:950px;top:108px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `重头戏<br><span class="grad">下载页</span>`);
    h.style.cssText = 'position:absolute;left:946px;top:148px;font-size:92px;line-height:1.08;';
    root.appendChild(h);

    // 线路列表卡（真实线路数据）
    const mirrors = [
      ['站长提供 (huang1111)', '由 GitHub Actions 自动更新', true],
      ['枫源镜像', '源：fyhub.cn', false],
      ['线路5', 'fcl.072211.xyz', false],
      ['线路8', '本地镜像数据', false],
      ['线路9', 'api.lisongyun.top', false],
      ['创想镜像', 'cxmc.net', false],
      ['线路12', 'e-e.cv', false],
    ];
    const mCard = el('div', 'card', `
      <div class="kicker" style="font-size:13px;margin-bottom:10px">MIRRORS · 自动分流</div>
      <div class="mirror-list">${mirrors.map(([n, d, on], i) => `
        <div class="mrow" style="display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:11px;${on ? 'background:rgba(25,211,171,.14);border:1px solid rgba(80,235,200,.4)' : 'border:1px solid transparent'}">
          <span class="mono" style="font-size:14px;color:#63c9b3;width:30px">${String(i).padStart(2, '0')}</span>
          <div style="flex:1">
            <div style="font-size:20px;font-weight:${on ? 800 : 600}">${n}</div>
            <div style="font-size:13px;color:#88b3a7">${d}</div>
          </div>
          ${on ? '<span class="badge" style="font-size:12px;padding:4px 8px">默认 · 随机</span>' : ''}
        </div>`).join('')}</div>`);
    mCard.style.cssText = 'position:absolute;left:950px;top:356px;width:520px;padding:18px 18px;';
    root.appendChild(mCard);

    const vCard = el('div', 'card amber-card', `
      <div class="kicker" style="font-size:13px;margin-bottom:10px;color:#ffcf66">VERSIONS · 版本下拉</div>
      <div class="ver-list">
        ${[['1.3.5.3', '最新版本 · 默认选中'], ['1.3.5.2', '2026-12-12'], ['1.3.5.1', '2026-12-07'], ['1.3.5.0', '2026-12-02'], ['1.3.4.9', '2026-11-27'], ['…', '更多历史版本'], ['最后一个有 Boat 后端的版本', 'pinned · 可与已装版本共存']].map(([v, d], i) => `
          <div class="vrow" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:11px;margin-bottom:7px;background:${i === 0 ? 'rgba(255,207,102,.13)' : 'rgba(255,255,255,.03)'};border:1px solid ${i === 0 ? 'rgba(255,207,102,.4)' : 'rgba(255,255,255,.05)'}">
            <div><div class="mono" style="font-size:${i === 6 ? 18 : 22}px;font-weight:700">${v}</div><div style="font-size:13px;color:#9dbbae">${d}</div></div>
            ${i === 0 ? '<span class="badge warn" style="font-size:12px;padding:4px 8px">LATEST</span>' : i === 6 ? '<span class="badge ghost" style="font-size:12px;padding:4px 8px">BOAT</span>' : ''}
          </div>`).join('')}
      </div>`);
    vCard.style.cssText = 'position:absolute;left:950px;top:356px;width:520px;padding:18px 18px;';
    root.appendChild(vCard);
    const verRows = [...vCard.querySelectorAll('.vrow')];

    const flow = el('div', '', `
      <span class="chip solid">${ico('hub', 17)} 7 条可用线路</span>
      <span class="chip">${ico('shuffle', 17)} 默认线路随机挑选</span>
      <span class="chip amber">${ico('history', 17)} 最新 1.3.5.3</span>`);
    flow.style.cssText = 'position:absolute;left:952px;top:948px;display:flex;gap:10px;';
    root.appendChild(flow);

    const phone = new V.Phone(root).place(520, 556, 0.84, 0, 0);

    return (t) => {
      const t1 = ls('s04_1'), t2 = ls('s04_2'), t3 = ls('s04_3');
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40] });
      // 标题放大冲击（对应“重头戏来了”）
      h.style.letterSpacing = `${lerp(8, 1, eo(lin(t, sc.start, sc.start + 0.8)))}px`;
      fx(mCard, t, { in: [t2 - 0.1, 0.45, 'left', 34], out: [t3 - 0.3, 0.3, 'scale', 10] });
      fx(vCard, t, { in: [t3 - 0.08, 0.45, 'left', 34] });
      fx(flow, t, { in: [t2 + 0.7, 0.45, 'up', 22] });
      // 线路列表逐条点亮
      mCard.querySelectorAll('.mrow').forEach((r, i) => {
        fx(r, t, { in: [t2 + 0.1 + i * 0.13, 0.32, 'right', 18] });
      });
      // 版本列表向下滚动一点
      if (t >= t3) {
        const p = eio(lin(t, t3 + 2.4, t3 + 4.6));
        vCard.querySelector('.ver-list').style.transform = `translateY(${-p * 92}px)`;
      }
      verRows.forEach((r, i) => {
        r.style.opacity = t >= t3 ? clamp(eo(lin(t, t3 - 0.05 + i * 0.07, t3 + 0.35 + i * 0.07))) : 0;
      });

      if (t < t2 + 1.8) {
        phone.shot('down_fcl_top');
        phone.setView(1, 225, 500);
      } else if (t < t3 + 0.2) {
        phone.shot('down_fcl_top');
        phone.setView(1.22, 225, 430);
      } else {
        phone.shot('down_fcl_table');
        phone.setView(1.0, 225, 500);
      }
      phone.apply(520 + Math.sin(t * 0.5) * 6, 556 + Math.sin(t * 0.85) * 8, 0.84, Math.sin(t * 0.55) * 1.4, 0);
      return 0.25;
    };
  });

  /* ======================= 5. SYSTEM FILTER ======================= */
  def('filter', (root, tl, sc) => {
    const kick = el('div', 'kicker', '04 / 下载页 · 智能筛选');
    kick.style.cssText = 'position:absolute;left:104px;top:110px;font-size:18px;';
    root.appendChild(kick);
    const h = el('div', 'heading', `智能筛选<br><span class="grad">自动识别你的系统</span>`);
    h.style.cssText = 'position:absolute;left:100px;top:150px;font-size:70px;line-height:1.12;';
    root.appendChild(h);

    // ---- 单机阶段：自动检测卡片 ----
    const autoCard = card(root, 104, 380, 470, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">UA PARSER · 自动检测</div>
      <h3>当前系统（Windows）</h3>
      <p style="margin-bottom:12px">读取设备系统，自动勾选对应的筛选条件。</p>
      <div class="mono" style="font-size:12.5px;color:#7df7cc;white-space:normal;word-break:break-all;line-height:1.6">/\\.(?:exe|msi|msix|appx|msixbundle)$|(^|[-_.])(?:windows|win)(?![a-z])/i</div>
      <div style="margin-top:14px"><span class="chip solid">${ico('check_circle', 16)} 当前系统（Windows）</span></div>`);

    // ---- 三系统联排 ----
    const trioTitle = el('div', 'heading', `同一张表，<span class="grad">三种系统</span>，各取所需`);
    trioTitle.style.cssText = 'position:absolute;left:360px;top:118px;font-size:58px;text-align:center;width:1200px;';
    root.appendChild(trioTitle);
    const trio = [
      ['Windows', '安装包 .exe / .msi', 'down_ax_win_table_win', '#3ea6ff', '符合条件：4 项'],
      ['Linux', 'AppImage · deb · rpm', 'down_ax_linux_table', '#ffcf66', '符合条件：6 项'],
      ['Android', 'APK 安装包', 'down_fcl_table', '#6cf5b6', '符合条件：5 项'],
    ];
    const trioEls = trio.map(([os, desc, shot, color, cnt], i) => {
      const wrap = el('div', 'os-card', `
        <div class="tag" style="background:${color}22;border:1px solid ${color}66;color:${color}">${ico('devices', 17)} ${os}</div>`);
      wrap.style.cssText = `left:${360 + i * 420}px;top:206px;width:400px;`;
      root.appendChild(wrap);
      const ph = new V.Phone(root, {}).place(560 + i * 420, 630, 0.58, 0, 0);
      const cap = el('div', '', `<div style="font-size:24px;font-weight:800;color:${color};margin-top:6px">${desc}</div><div class="mono" style="font-size:14px;color:#8fb4aa;margin-top:2px">${cnt}</div>`);
      cap.style.cssText = `position:absolute;left:${360 + i * 420}px;top:${924}px;width:400px;text-align:center;`;
      root.appendChild(cap);
      return { wrap, ph, cap, shot };
    });

    // ---- 筛选选项阶段 ----
    const optCard = el('div', 'card', `
      <div class="kicker" style="font-size:13px;margin-bottom:10px">FILTER PIPELINE · 筛选管线</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <span class="chip amber" data-opt="all">显示所有</span>
        <span class="chip" data-opt="arc">压缩包</span>
        <span class="chip" data-opt="src">源码包</span>
        <span class="chip" data-opt="dev">开发者产物</span>
      </div>
      <div class="mono" style="margin-top:14px;font-size:17px;color:#7df7cc" id="filter-count">默认：数据源 + 当前系统 → 4 项</div>
      <p style="margin-top:8px">默认收起，需要时勾一下；结果实时过滤，优先级管线避免重复。</p>`);
    optCard.style.cssText = 'position:absolute;left:1060px;top:400px;width:700px;';
    root.appendChild(optCard);

    const optInfo = el('div', 'card', `
      <div class="kicker" style="font-size:13px;margin-bottom:10px">CATEGORIES · 筛选类别</div>
      <div style="display:flex;flex-direction:column;gap:9px">
        ${[['数据源', '正则匹配下载链接'], ['当前系统', '自动识别你的操作系统'], ['压缩包', 'zip / tar.gz / 7z …'], ['源码包', 'src / source 关键词'], ['开发者产物', 'sig / json / sha256 …']].map(([n, d]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed rgba(120,220,195,.14);padding-bottom:7px">
            <span style="font-size:19px;font-weight:700">${n}</span><span class="mono" style="font-size:14px;color:#8fb4aa">${d}</span>
          </div>`).join('')}
      </div>`);
    optInfo.style.cssText = 'position:absolute;left:1060px;top:700px;width:700px;padding:18px 24px;';
    root.appendChild(optInfo);

    // ---- 正则代码阶段 ----
    const code = V.codeCard(root, {
      x: 880, y: 286, w: 980, file: 'js/domain/downloadFilter.js', tag: '真实代码', size: 14, lineStart: 55,
      code: `const SYSTEM_PATTERNS = {
  android: '\\\\.(?:apk|apks|xapk|apkm)$|(^|[-_.])android(?![a-z])',
  windows: '\\\\.(?:exe|msi|msix|appx|appxbundle|msixbundle)$|(^|[-_.])(?:windows|win)(?![a-z])',
  'mac os': '\\\\.(?:dmg|pkg)$|(^|[-_.])(?:mac|macos|osx|darwin)(?![a-z])',
  linux: '\\\\.(?:appimage|deb|rpm|flatpak|snap)$|(^|[-_.])linux(?![a-z])',
  harmonyos: '\\\\.(?:apk|apks|xapk|apkm)$|(^|[-_.])(?:harmonyos|hmos)(?![a-z])',
  openharmony: '\\\\.(?:hap|app)$|(^|[-_.])openharmony(?![a-z])',
};`,
    });
    const code2 = V.codeCard(root, {
      x: 880, y: 548, w: 980, file: 'js/domain/downloadFilter.js', tag: '真实代码', size: 17, lineStart: 211,
      code: `function isVisible(categoryKeys, state) {
  if (state?.showAll) return true;
  for (const key of CATEGORY_ORDER) {
    if (state?.checked?.[key] && categoryKeys.has(key)) return true;
  }
  return false;
}`,
    });
    const regexNote = card(root, 104, 660, 720, `
      <div class="kicker" style="font-size:13px;margin-bottom:8px">ONE SOURCE OF TRUTH</div>
      <h3>你看到什么，就匹配什么</h3>
      <p>筛选标签里展示的正则，就是实际参与匹配的正则；新增格式只需改这一处配置。</p>`);
    code.style.display = 'none';
    code2.style.display = 'none';

    const phone = new V.Phone(root).place(1340, 556, 0.82, 0, 0);

    return (t) => {
      const t1 = ls('s05_1'), t2 = ls('s05_2'), t3 = ls('s05_3'), t4 = ls('s05_4');
      const single = t < t2 - 0.15;
      const trioOn = t >= t2 - 0.15 && t < t3 - 0.1;
      const optOn = t >= t3 - 0.1 && t < t4 - 0.1;
      const codeOn = t >= t4 - 0.1;

      // 标题只在单机阶段出现
      fx(kick, t, { in: [sc.start + 0.05, 0.4, 'right', 36], out: [t2 - 0.2, 0.25, 'up', 10] });
      fx(h, t, { in: [sc.start + 0.12, 0.5, 'up', 40], out: [t2 - 0.2, 0.25, 'up', 14] });
      kick.style.display = single ? '' : 'none';
      h.style.display = single ? '' : 'none';

      // ---- 单机阶段 ----
      phone.show(single || optOn);
      fx(autoCard, t, { in: [t1 + 0.5, 0.45, 'left', 30] });
      autoCard.style.display = (single || codeOn) ? '' : 'none';
      if (single) {
        phone.shot('down_ax_win_filter_open');
        const push = eio(lin(t, t1 + 0.9, t1 + 5.0));
        phone.setView(1.3, 225, 470 + push * 34);
        phone.apply(1340 + Math.sin(t * 0.5) * 5, 552 + Math.sin(t * 0.85) * 7, 0.82, Math.sin(t * 0.55) * 1.2, 0);
      }

      // ---- 三系统联排 ----
      trioTitle.style.display = trioOn ? '' : 'none';
      if (trioOn) fx(trioTitle, t, { in: [t2 - 0.05, 0.45, 'up', 24], out: [t3 - 0.4, 0.25, 'up', 12] });
      trioEls.forEach((o, i) => {
        o.wrap.style.display = trioOn ? '' : 'none';
        o.cap.style.display = trioOn ? '' : 'none';
        o.ph.show(trioOn);
        if (trioOn) {
          const t0o = t2 - 0.05 + i * 0.16;
          fx(o.wrap, t, { in: [t0o, 0.4, 'down', 22], out: [t3 - 0.38, 0.24, 'up', 12] });
          fx(o.cap, t, { in: [t0o + 0.5, 0.4, 'up', 18], out: [t3 - 0.38, 0.24, 'up', 10] });
          const p = eob(lin(t, t0o, t0o + 0.5));
          const outFade = 1 - eio(lin(t, t3 - 0.4, t3 - 0.12));
          o.ph.shot(o.shot);
          o.ph.setView(1.0, 225, 500);
          o.ph.apply(560 + i * 420, 630 + Math.sin(t * 0.9 + i * 1.2) * 6, 0.58 * V.lerp(0.92, 1, clamp(p)), 0, 0);
          o.ph.root.style.opacity = outFade.toFixed(3);
        }
      });

      // ---- 筛选选项阶段 ----
      optCard.style.display = optOn ? '' : 'none';
      optInfo.style.display = optOn ? '' : 'none';
      if (optOn) {
        fx(optCard, t, { in: [t3 - 0.05, 0.45, 'left', 30] });
        fx(optInfo, t, { in: [t3 + 0.25, 0.45, 'left', 30] });
        if (t < t3 + 2.3) phone.shot('down_ax_win_table_archive');
        else if (t < t3 + 3.7) phone.shot('down_ax_win_table_archive_dev');
        else phone.shot('down_ax_win_table_all');
        phone.setView(1.0, 225, 500);
        phone.apply(540 + Math.sin(t * 0.5) * 5, 556 + Math.sin(t * 0.85) * 7, 0.82, Math.sin(t * 0.55) * 1.2, 0);
        const active = t < t3 + 2.3 ? 'arc' : t < t3 + 3.7 ? 'dev' : 'all';
        optCard.querySelectorAll('.chip').forEach((c) => c.classList.toggle('solid', c.dataset.opt === active));
        optCard.querySelector('#filter-count').textContent =
          t < t3 + 2.3 ? '压缩包 → 8 项（含 .zip / .tar.gz）' : t < t3 + 3.7 ? '压缩包 + 开发者产物 → 24 项' : '显示所有 → 35 项全量';
      }

      // ---- 正则代码阶段 ----
      code.style.display = codeOn ? '' : 'none';
      code2.style.display = codeOn ? '' : 'none';
      regexNote.style.display = codeOn ? '' : 'none';
      if (codeOn) {
        fx(code, t, { in: [t4 - 0.05, 0.45, 'up', 28] });
        fx(code2, t, { in: [t4 + 0.25, 0.45, 'up', 28] });
        fx(autoCard, t, { in: [t4 + 0.15, 0.45, 'left', 30] });
        fx(regexNote, t, { in: [t4 + 0.55, 0.45, 'left', 30] });
      }
      return 0.28;
    };
  });
})();

