import sys, time
from playwright.sync_api import sync_playwright
from common import *

with sync_playwright() as p:
    b = p.chromium.launch()
    # theme_alt
    ctx, _ = new_context(b, dpr=3)
    pg = ctx.new_page(); apply_platform(ctx, pg, UA_ANDROID, 'Linux armv8l')
    pg.goto(BASE + '/html/theme.html', wait_until='domcontentloaded')
    pg.wait_for_timeout(1500)
    pg.locator('label.mdui-radio', has_text='Deep Purple').first.click()
    pg.wait_for_timeout(400)
    pg.locator('label.mdui-radio', has_text='Amber').last.click()
    pg.wait_for_timeout(1200)
    wait_clean(pg, timeout=25)
    pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(400)
    print('theme toasts:', pg.evaluate("document.querySelectorAll('.toast').length"))
    shoot(pg, 'theme_alt')
    ctx.close()
    # home_ar
    ctx, _ = new_context(b, dpr=3, lang='ar')
    ctx.add_init_script("localStorage.setItem('fdn-language-order', JSON.stringify(['ar','zh-CN','en-US']));")
    pg = ctx.new_page(); apply_platform(ctx, pg, UA_ANDROID, 'Linux armv8l')
    pg.goto(BASE + '/', wait_until='domcontentloaded')
    pg.wait_for_timeout(2500)
    wait_clean(pg, timeout=30)
    print('ar toasts:', pg.evaluate("document.querySelectorAll('.toast').length"), 'dir:', pg.evaluate("document.documentElement.dir"))
    shoot(pg, 'home_ar')
    ctx.close()
    b.close()
print('done')
