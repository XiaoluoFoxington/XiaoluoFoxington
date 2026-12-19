"""初始化干净浏览状态：通过页面自带的“网站公告”面板与“不再显示”按钮完成。"""
import os
import time
from playwright.sync_api import sync_playwright
from common import BASE, UA_ANDROID, new_context, apply_platform, wait_clean, STORAGE

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, platform = new_context(b, use_storage=False, dpr=1)
    pg = ctx.new_page()
    apply_platform(ctx, pg, UA_ANDROID, platform)

    # 1) 打开抽屉，点击“网站公告”面板标题（等价于已读公告）
    pg.goto(BASE + '/', wait_until='domcontentloaded', timeout=45000)
    time.sleep(1.5)
    pg.click('#menu_btn')
    pg.wait_for_selector('.mdui-drawer .mdui-panel-item-header', timeout=15000)
    time.sleep(1.0)
    pg.locator('.mdui-drawer .mdui-panel-item-header', has_text='网站公告').first.click()
    time.sleep(1.2)
    # 直接跳转到详情页（整页跳转关闭抽屉）
    time.sleep(1.0)

    # 2) 详情页点击“不再显示”按钮关闭打开方式提示
    pg.goto(BASE + '/html/detail.html?id=0', wait_until='domcontentloaded', timeout=45000)
    pg.wait_for_selector('#openMethodHintDismiss', timeout=15000)
    time.sleep(0.8)
    pg.click('#openMethodHintDismiss')
    time.sleep(1.0)

    storage = pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))")
    print('localStorage keys:', list(storage.keys()))
    print('announcement hash:', {k: v for k, v in storage.items() if 'announcement' in k})
    ctx.storage_state(path=STORAGE)
    b.close()

# 验证：全新 context 加载首页不再出现 snackbar
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx, platform = new_context(b, dpr=1)
    pg = ctx.new_page()
    apply_platform(ctx, pg, UA_ANDROID, platform)
    pg.goto(BASE + '/', wait_until='domcontentloaded', timeout=45000)
    time.sleep(2.5)
    print('snackbars after reuse:', pg.evaluate("document.querySelectorAll('.mdui-snackbar').length"))
    print('bookmarks:', pg.evaluate("localStorage.getItem('fdn-bookmarks')"))
    b.close()
