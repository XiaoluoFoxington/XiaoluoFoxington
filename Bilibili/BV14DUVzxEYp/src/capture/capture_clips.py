"""抓取真实页面滚动帧序列（30fps），用于在宣传片中展示粘滞表头等交互。"""
import math
import os
import shutil
import sys
import time
from playwright.sync_api import sync_playwright
from common import (BASE, CLIPS, UA_ANDROID, UA_WIN, new_context, apply_platform)

FPS = 30
DPR = 2  # 450x1000 CSS -> 900x2000 帧


def ease_in_out(t):
    t = max(0.0, min(1.0, t))
    return 4 * t * t * t if t < 0.5 else 1 - pow(-2 * t + 2, 3) / 2


def prep_dir(name):
    d = os.path.join(CLIPS, name)
    if os.path.isdir(d):
        shutil.rmtree(d)
    os.makedirs(d)
    return d


def capture_sequence(page, name, n_frames, set_state, start=10, end=None):
    """set_state(i, progress) 负责修改滚动位置；返回帧数。"""
    d = prep_dir(name)
    if end is None:
        end = n_frames - 10
    t0 = time.time()
    for i in range(n_frames):
        p = ease_in_out((i - start) / max(1, (end - start)))
        set_state(i, p)
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        page.screenshot(path=os.path.join(d, f'{i:04d}.jpg'), type='jpeg', quality=92)
    print(f'clip {name}: {n_frames} frames in {time.time()-t0:.1f}s')


def make(b, ua, platform):
    ctx, _ = new_context(b, ua=ua, platform=platform, dpr=DPR)
    pg = ctx.new_page()
    apply_platform(ctx, pg, ua, platform)
    return ctx, pg


with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- 1. FCL 下载页：横向滚动（操作列 + 表头文字横向粘滞） ----------
    ctx, pg = make(b, UA_ANDROID, 'Linux armv8l')
    pg.goto(BASE + '/html/down.html?id=0', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(1500)
    pg.locator('#selectors section[data-selector-level="1"] select').select_option('0')
    pg.wait_for_selector('#selectors section[data-selector-level="2"] select', timeout=20000)
    pg.wait_for_timeout(2000)
    pg.evaluate("window.scrollTo(0, 0)")

    def fcl_h(i, p):
        pg.evaluate("(x) => { document.querySelector('#selectors .mdui-table-fluid').scrollLeft = x; }", 435 * p)

    capture_sequence(pg, 'fcl_h', 96, fcl_h, start=8, end=78)
    ctx.close()

    # ---------- 2. Axolotl：显示所有 35 行，纵向滚动（粘滞表头 + 粘滞筛选栏） ----------
    ctx, pg = make(b, UA_WIN, 'Win32')
    pg.goto(BASE + '/html/down.html?id=15', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(1800)
    pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
    pg.wait_for_timeout(600)
    pg.locator('label.mdui-checkbox', has_text='显示所有').first.click()
    pg.wait_for_timeout(600)
    pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
    pg.wait_for_timeout(900)
    pg.evaluate("window.scrollTo(0, 0)")

    def ax_v(i, p):
        pg.evaluate("(y) => window.scrollTo(0, y)", 1750 * p)

    capture_sequence(pg, 'ax_all_v', 165, ax_v, start=10, end=145)

    # ---------- 3. Axolotl：纵向停在中间 + 横向滚动 ----------
    pg.evaluate("window.scrollTo(0, 760)")
    pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#selectors .mdui-table-fluid').scrollLeft = 0")
    pg.wait_for_timeout(300)

    def ax_h(i, p):
        pg.evaluate("(x) => { document.querySelector('#selectors .mdui-table-fluid').scrollLeft = x; }", 928 * p)

    capture_sequence(pg, 'ax_all_h', 150, ax_h, start=10, end=130)
    ctx.close()

    # ---------- 4. 资源列表：横向滚动（首列粘滞） ----------
    ctx, pg = make(b, UA_ANDROID, 'Linux armv8l')
    pg.goto(BASE + '/html/list.html', wait_until='domcontentloaded')
    pg.wait_for_selector('#list-content tbody tr', timeout=20000)
    pg.wait_for_timeout(1800)

    def list_h(i, p):
        pg.evaluate("(x) => { document.querySelector('#list-content').scrollLeft = x; }", 453 * p)

    capture_sequence(pg, 'list_h', 96, list_h, start=8, end=78)

    # ---------- 5. 资源列表：纵向滚动（粘滞表头） ----------
    pg.evaluate("document.querySelector('#list-content').scrollLeft = 0")
    pg.wait_for_timeout(300)

    def list_v(i, p):
        pg.evaluate("(y) => window.scrollTo(0, y)", 760 * p)

    capture_sequence(pg, 'list_v', 120, list_v, start=8, end=100)
    ctx.close()

    b.close()
    print('CLIPS DONE')
