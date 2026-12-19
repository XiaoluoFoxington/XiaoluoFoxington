"""补充抓取：下载页指定线路/收起筛选后的表格状态、多系统模拟、系统需求警告等。"""
import os
import sys
import time
from playwright.sync_api import sync_playwright
from common import (BASE, SHOTS, UA_ANDROID, UA_WIN, UA_LINUX, new_context,
                    apply_platform, wait_clean, shoot)


def make(b, ua=UA_ANDROID, platform='Linux armv8l', dpr=3, lang='zh-CN'):
    ctx, _ = new_context(b, ua=ua, platform=platform, dpr=dpr, lang=lang)
    pg = ctx.new_page()
    apply_platform(ctx, pg, ua, platform)
    return ctx, pg


def visible_count(pg):
    return pg.evaluate("""() => Array.from(document.querySelectorAll('#selectors table tbody tr'))
        .filter(tr => !tr.classList.contains('xf-filter-hidden') && !tr.classList.contains('xf-filter-empty')).length""")


def collapse_filter(pg):
    pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
    pg.wait_for_timeout(700)
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(400)


def open_filter(pg):
    pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
    pg.wait_for_timeout(700)


with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- FCL 下载页：切换到站长提供线路（含版本选择器） ----------
    ctx, pg = make(b)
    pg.goto(BASE + '/html/down.html?id=0', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(1800)
    # 第 2 级选择器：线路 → 选中 index 0「站长提供 (huang1111)」
    pg.locator('#selectors section[data-selector-level="1"] select').select_option('0')
    pg.wait_for_selector('#selectors section[data-selector-level="2"] select', timeout=20000)
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=20000)
    pg.wait_for_timeout(2000)
    wait_clean(pg)
    shoot(pg, 'down_fcl_top')
    print('fcl (hi) visible:', visible_count(pg))
    open_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_fcl_filter_open')
    collapse_filter(pg)
    shoot(pg, 'down_fcl_table')
    pg.evaluate("window.scrollTo(0, 420)")
    pg.wait_for_timeout(600)
    shoot(pg, 'down_fcl_table_scrolled')
    ctx.close()

    # ---------- Axolotl：Windows 设备 ----------
    ctx, pg = make(b, ua=UA_WIN, platform='Win32')
    pg.goto(BASE + '/html/down.html?id=15', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(2200)
    wait_clean(pg)
    shoot(pg, 'down_ax_win_table_win')
    open_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_ax_win_filter_open')
    # 显示所有 → 收起
    pg.locator('label.mdui-checkbox', has_text='显示所有').first.click()
    pg.wait_for_timeout(800)
    collapse_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_ax_win_table_all')
    print('ax win all visible:', visible_count(pg))
    pg.evaluate("window.scrollTo(0, 900)")
    pg.wait_for_timeout(600)
    shoot(pg, 'down_ax_win_table_all_scrolled')
    pg.evaluate("window.scrollTo(0, 0)")
    # 取消显示所有 → 勾选压缩包 → 收起
    open_filter(pg)
    pg.locator('label.mdui-checkbox', has_text='显示所有').first.click()
    pg.wait_for_timeout(500)
    pg.locator('label.mdui-checkbox', has_text='压缩包').first.click()
    pg.wait_for_timeout(800)
    collapse_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_ax_win_table_archive')
    print('ax win archive visible:', visible_count(pg))
    # 再加开发者产物
    open_filter(pg)
    pg.locator('label.mdui-checkbox', has_text='开发者产物').first.click()
    pg.wait_for_timeout(800)
    shoot(pg, 'down_ax_win_filter_archive_dev')
    collapse_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_ax_win_table_archive_dev')
    print('ax win archive+dev visible:', visible_count(pg))
    ctx.close()

    # ---------- Axolotl：Linux 设备 ----------
    ctx, pg = make(b, ua=UA_LINUX, platform='Linux x86_64')
    pg.goto(BASE + '/html/down.html?id=15', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(2200)
    wait_clean(pg)
    open_filter(pg)
    wait_clean(pg)
    shoot(pg, 'down_ax_linux_filter_open')
    collapse_filter(pg)
    shoot(pg, 'down_ax_linux_table')
    print('ax linux visible:', visible_count(pg))
    ctx.close()

    # ---------- Axolotl：Android 设备（系统需求警告） ----------
    ctx, pg = make(b)
    pg.goto(BASE + '/html/down.html?id=15', wait_until='domcontentloaded')
    pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
    pg.wait_for_timeout(2200)
    wait_clean(pg)
    shoot(pg, 'down_ax_android_warning')
    print('ax android text:', pg.inner_text('#messageWrapper')[:200].replace('\n', ' | '))
    ctx.close()

    # ---------- 主题页：切换配色后回到顶部 ----------
    ctx, pg = make(b)
    pg.goto(BASE + '/html/theme.html', wait_until='domcontentloaded')
    pg.wait_for_timeout(1500)
    pg.locator('label.mdui-radio', has_text='Deep Purple').first.click()
    pg.wait_for_timeout(400)
    pg.locator('label.mdui-radio', has_text='Amber').last.click()
    pg.wait_for_timeout(1200)
    wait_clean(pg, timeout=20)
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(500)
    shoot(pg, 'theme_alt')
    ctx.close()

    b.close()
    print('DONE2')
