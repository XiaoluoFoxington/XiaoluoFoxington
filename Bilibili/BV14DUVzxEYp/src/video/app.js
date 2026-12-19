/* 入口：加载时间轴、构建场景、提供逐帧渲染接口 __renderFrame(t) */
(async function () {
  const tl = await (await fetch('../../assets/audio/timeline.json', { cache: 'no-store' })).json();
  V.tl = tl;
  const stage = document.getElementById('stage');

  V.sceneInstances = V.sceneDefs.map((def) => {
    const root = document.createElement('div');
    root.className = 'scene';
    root.dataset.name = def.name;
    stage.appendChild(root);
    const sc = tl.scenes.find((s) => s.name === def.name);
    const update = def.build(root, tl, sc);
    return { def, root, sc, update };
  });

  // 等待关键字体全部就绪，避免首帧回退字体
  try {
    await Promise.all([
      document.fonts.load('400 40px "Smiley Sans"', '认准这一个站 粘滞表头 FCL 下载站'),
      document.fonts.load('700 24px "Noto Sans CJK SC"', '手机玩我的世界下载资源'),
      document.fonts.load('400 20px "Fira Code"', 'foldcraftlauncher.cn'),
      document.fonts.load('24px "Material Icons"', 'download filter_alt'),
    ]);
    await document.fonts.ready;
  } catch (e) {}

  const stageEl = document.getElementById('stage');

  window.__renderFrame = async (t) => {
    V.pending = [];
    let mood = 0.2;
    for (const ins of V.sceneInstances) {
      const active = t >= ins.sc.start && t < ins.sc.end;
      if (active) {
        ins.root.classList.add('active');
        const m = ins.update(t);
        if (typeof m === 'number') mood = m;
      } else {
        ins.root.classList.remove('active');
      }
    }
    V.bg.draw(t, mood);
    V.topbar.update(t, tl);
    V.sweep(t, tl);
    const endFade = V.clamp((tl.duration - t) / 1.15);
    stageEl.style.opacity = endFade.toFixed(4);
    const pend = V.pending.slice();
    if (pend.length) {
      await Promise.all(pend);
    }
    return true;
  };

  await window.__renderFrame(0);
  window.__ready = true;
})();
