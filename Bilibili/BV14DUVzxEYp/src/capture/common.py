"""FCL 下载站宣传视频 - 截图/录帧共用工具。"""
import json
import os
import time
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8765'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHOTS = os.path.join(ROOT, 'assets', 'shots')
CLIPS = os.path.join(ROOT, 'assets', 'clips')
STORAGE = os.path.join(ROOT, 'assets', 'storage_state.json')

UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
UA_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
UA_LINUX = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
UA_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

INIT_JS = """
localStorage.setItem('fdn-theme', 'dark');
localStorage.setItem('fdn-language', '%s');
localStorage.setItem('fdn-theme-primary', '%s');
localStorage.setItem('fdn-theme-accent', '%s');
localStorage.setItem('fdn-downVisitCount', '1');
localStorage.setItem('fdn-language-order', JSON.stringify(['zh-CN','en-US','ja-JP','fr-FR','ru-RU','ar','es-ES']));
"""


def init_script(lang='zh-CN', primary='teal', accent='green'):
    return INIT_JS % (lang, primary, accent)


def new_context(b, ua=UA_ANDROID, platform='Linux armv8l', dpr=3, lang='zh-CN',
                primary='teal', accent='green', use_storage=True, width=450, height=1000,
                color_scheme='dark'):
    kwargs = dict(
        viewport={'width': width, 'height': height},
        device_scale_factor=dpr,
        user_agent=ua,
        color_scheme=color_scheme,
        locale='zh-CN',
    )
    if use_storage and os.path.exists(STORAGE):
        kwargs['storage_state'] = STORAGE
    ctx = b.new_context(**kwargs)
    # 模拟设备平台（真实 Android arm64 设备 navigator.platform 为 Linux armv8l），
    # 以便 UAParser 正确推断架构；不修改页面 DOM。
    ctx.add_init_script(init_script(lang, primary, accent))
    return ctx, platform


def apply_platform(ctx, page, ua, platform):
    cdp = ctx.new_cdp_session(page)
    cdp.send('Emulation.setUserAgentOverride', {
        'userAgent': ua, 'platform': platform,
        'acceptLanguage': 'zh-CN,zh;q=0.9,en;q=0.8',
    })
    return cdp


def wait_clean(page, timeout=30):
    """等待页面进入干净状态：无 snackbar/加载状态，字体与图片就绪。"""
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = page.evaluate("""() => {
            const snacks = document.querySelectorAll('.mdui-snackbar, .toast').length;
            const loading = document.querySelectorAll('.xf-status-loading, .mdui-progress').length;
            const imgs = Array.from(document.images).filter(i => !i.complete).length;
            return {snacks, loading, imgs, ready: document.readyState};
        }""")
        if st['snacks'] == 0 and st['loading'] == 0 and st['imgs'] == 0 and st['ready'] == 'complete':
            break
        time.sleep(0.3)
    time.sleep(0.5)


def goto_clean(page, path, wait_for=None, timeout=30):
    page.goto(BASE + path, wait_until='domcontentloaded', timeout=45000)
    if wait_for:
        page.wait_for_selector(wait_for, timeout=30000)
    wait_clean(page, timeout=timeout)


def shoot(page, name, full=False, dpr_dir=SHOTS):
    os.makedirs(dpr_dir, exist_ok=True)
    path = os.path.join(dpr_dir, name + '.png')
    page.screenshot(path=path, full_page=full)
    print('  shot', name, page.evaluate("[document.body.scrollHeight, window.scrollY]"))
    return path
