"""批量抓取全站干净状态截图（450x1000 CSS，DPR 3 → 1350x3000，9:20 竖屏，深色主题）。"""
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright
from common import (BASE, SHOTS, UA_ANDROID, UA_WIN, UA_LINUX, UA_MAC, new_context,
                    apply_platform, wait_clean, shoot, ROOT)


def make(b, ua=UA_ANDROID, platform='Linux armv8l', dpr=3, lang='zh-CN',
         primary='teal', accent='green', extra_js=None):
    ctx, _ = new_context(b, ua=ua, platform=platform, dpr=dpr, lang=lang,
                         primary=primary, accent=accent)
    if extra_js:
        ctx.add_init_script(extra_js)
    pg = ctx.new_page()
    apply_platform(ctx, pg, ua, platform)
    return ctx, pg


def visible_rows(pg):
    return pg.evaluate("""() => Array.from(document.querySelectorAll('#selectors table tbody tr'))
        .filter(tr => !tr.classList.contains('xf-filter-hidden') && !tr.classList.contains('xf-filter-empty'))
        .map(tr => tr.innerText.replace(/\\s+/g, ' ').trim().slice(0, 90))""")


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---------- 首页 / 抽屉 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/', wait_until='domcontentloaded')
        pg.wait_for_timeout(1800)
        wait_clean(pg)
        shoot(pg, 'home')
        shoot(pg, 'home_full', full=True)
        # 抽屉
        pg.click('#menu_btn')
        pg.wait_for_timeout(1500)
        wait_clean(pg)
        shoot(pg, 'drawer')
        ctx.close()

        # ---------- 资源列表 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/list.html', wait_until='domcontentloaded')
        pg.wait_for_selector('#list-content tbody tr', timeout=20000)
        pg.wait_for_timeout(1500)
        wait_clean(pg)
        shoot(pg, 'list_default')
        # 展开筛选
        pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
        pg.wait_for_timeout(700)
        wait_clean(pg)
        shoot(pg, 'list_filter_open')
        # 添加条件：标签=启动器
        pg.click('#filter-visual-add')
        pg.wait_for_timeout(400)
        row = pg.locator('#filter-visual-rows tr').first
        row.locator('[data-filter-key]').select_option('tag')
        pg.wait_for_timeout(300)
        row.locator('[data-filter-value]').fill('启动器')
        pg.wait_for_timeout(1200)
        wait_clean(pg)
        shoot(pg, 'list_filter_launcher')
        # 追加 OR 条件：标签=渲染器
        pg.click('#filter-visual-add')
        pg.wait_for_timeout(400)
        row2 = pg.locator('#filter-visual-rows tr').nth(1)
        row2.locator('[data-filter-relation]').select_option('|')
        row2.locator('[data-filter-key]').select_option('tag')
        pg.wait_for_timeout(300)
        row2.locator('[data-filter-value]').fill('渲染器')
        pg.wait_for_timeout(1200)
        wait_clean(pg)
        shoot(pg, 'list_filter_launcher_renderer')
        print('list filtered rows:', pg.evaluate("Array.from(document.querySelectorAll('#list-content tbody tr')).map(tr=>tr.innerText.replace(/\\s+/g,' ').trim().slice(0,60))"))
        ctx.close()

        # ---------- 详情页 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/detail.html?id=0', wait_until='domcontentloaded')
        pg.wait_for_selector('#basic-info-body tr', timeout=20000)
        pg.wait_for_timeout(2000)
        wait_clean(pg)
        shoot(pg, 'detail_fcl')
        shoot(pg, 'detail_fcl_full', full=True)
        pg.evaluate("window.scrollTo(0, 760)")
        pg.wait_for_timeout(700)
        shoot(pg, 'detail_fcl_scrolled')
        ctx.close()

        # 详情页（Axolotl，Android 设备访问桌面软件 → 系统需求警告）
        ctx, pg = make(b)
        pg.goto(BASE + '/html/detail.html?id=15', wait_until='domcontentloaded')
        pg.wait_for_selector('#basic-info-body tr', timeout=20000)
        pg.wait_for_timeout(2500)
        wait_clean(pg)
        shoot(pg, 'detail_axolotl')
        print('axolotl detail text:', pg.inner_text('body')[:260].replace('\n', ' | '))
        pg.evaluate("window.scrollTo(0, document.body.scrollHeight * 0.55)")
        pg.wait_for_timeout(700)
        shoot(pg, 'detail_axolotl_scrolled')
        ctx.close()

        # ---------- 下载页：FCL（Android arm64-v8a） ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/down.html?id=0', wait_until='domcontentloaded')
        pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
        pg.wait_for_timeout(2500)
        wait_clean(pg)
        shoot(pg, 'down_fcl_top')
        print('fcl visible rows:', visible_rows(pg))
        pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
        pg.wait_for_timeout(900)
        wait_clean(pg)
        shoot(pg, 'down_fcl_filter_open')
        pg.evaluate("window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)
        # 取消当前系统筛选 → 仍然只有 apk（数据源）; 展示勾选框变化
        pg.locator('label.mdui-checkbox', has_text='当前系统').first.click()
        pg.wait_for_timeout(900)
        shoot(pg, 'down_fcl_android_off')
        print('fcl rows (android off):', len(visible_rows(pg)))
        ctx.close()

        # ---------- 下载页：Axolotl（Windows / Linux / macOS 三种系统模拟） ----------
        for tag, ua, platform in [('win', UA_WIN, 'Win32'), ('linux', UA_LINUX, 'Linux x86_64'), ('mac', UA_MAC, 'MacIntel')]:
            ctx, pg = make(b, ua=ua, platform=platform)
            pg.goto(BASE + '/html/down.html?id=15', wait_until='domcontentloaded')
            pg.wait_for_selector('#selectors .mdui-table-fluid', timeout=30000)
            pg.wait_for_timeout(2500)
            wait_clean(pg)
            pg.locator('.mdui-panel-item-header', has_text='筛选').first.click()
            pg.wait_for_timeout(900)
            wait_clean(pg)
            shoot(pg, f'down_ax_{tag}_filter_open')
            print(f'axolotl {tag} visible rows:', visible_rows(pg))
            if tag == 'win':
                # 显示所有
                pg.locator('label.mdui-checkbox', has_text='显示所有').first.click()
                pg.wait_for_timeout(900)
                wait_clean(pg)
                shoot(pg, 'down_ax_win_all')
                print('axolotl win all visible:', len(visible_rows(pg)))
                # 取消显示所有，勾选压缩包
                pg.locator('label.mdui-checkbox', has_text='显示所有').first.click()
                pg.wait_for_timeout(500)
                pg.locator('label.mdui-checkbox', has_text='压缩包').first.click()
                pg.wait_for_timeout(900)
                wait_clean(pg)
                shoot(pg, 'down_ax_win_archive')
                print('axolotl win archive rows:', visible_rows(pg))
                # 再勾选开发者产物
                pg.locator('label.mdui-checkbox', has_text='开发者产物').first.click()
                pg.wait_for_timeout(900)
                wait_clean(pg)
                shoot(pg, 'down_ax_win_archive_dev')
                print('axolotl win archive+dev rows:', visible_rows(pg))
            ctx.close()

        # ---------- 介绍文档 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/intro.html?id=0', wait_until='domcontentloaded')
        pg.wait_for_timeout(1500)
        pg.locator('.mdui-panel-item-header', has_text='GH-README').first.click()
        pg.wait_for_timeout(4500)
        wait_clean(pg)
        shoot(pg, 'intro_fcl')
        pg.evaluate("window.scrollTo(0, 780)")
        pg.wait_for_timeout(600)
        shoot(pg, 'intro_fcl_scrolled')
        ctx.close()

        # ---------- 版本历史（用真实 GitHub Releases 数据） ----------
        releases_path = os.path.join(ROOT, 'assets', 'fcl_releases.json')
        with open(releases_path, 'r', encoding='utf-8') as f:
            releases = json.load(f)
        ctx, pg = make(b)
        pg.route('https://api.github.com/repos/FCL-Team/FoldCraftLauncher/releases*',
                 lambda route: route.fulfill(status=200, content_type='application/json',
                                             body=json.dumps(releases, ensure_ascii=False)))
        pg.goto(BASE + '/html/rh.html?id=0', wait_until='domcontentloaded')
        pg.wait_for_timeout(2500)
        wait_clean(pg)
        shoot(pg, 'rh_fcl')
        pg.evaluate("window.scrollTo(0, 820)")
        pg.wait_for_timeout(700)
        shoot(pg, 'rh_fcl_scrolled')
        ctx.close()

        # ---------- 主题 / 行为 / 语言 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/theme.html', wait_until='domcontentloaded')
        pg.wait_for_timeout(1500)
        wait_clean(pg)
        shoot(pg, 'theme_default')
        # 切换主色/强调色（仍为深色主题）
        pg.locator('label.mdui-radio', has_text='Deep Purple').first.click()
        pg.wait_for_timeout(400)
        pg.locator('label.mdui-radio', has_text='Amber').last.click()
        pg.wait_for_timeout(1200)
        wait_clean(pg, timeout=20)
        shoot(pg, 'theme_alt')
        ctx.close()

        ctx, pg = make(b)
        pg.goto(BASE + '/html/behavior.html', wait_until='domcontentloaded')
        pg.wait_for_timeout(1500)
        wait_clean(pg)
        shoot(pg, 'behavior')
        ctx.close()

        ctx, pg = make(b)
        pg.goto(BASE + '/html/language.html', wait_until='domcontentloaded')
        pg.wait_for_timeout(1500)
        wait_clean(pg)
        shoot(pg, 'language')
        ctx.close()

        # 阿拉伯语 RTL 首页（等待新公告 toast 自行消失）
        ctx, pg = make(b, lang='ar', extra_js="localStorage.setItem('fdn-language-order', JSON.stringify(['ar','zh-CN','en-US']));")
        pg.goto(BASE + '/', wait_until='domcontentloaded')
        pg.wait_for_timeout(2500)
        wait_clean(pg, timeout=25)
        pg.wait_for_timeout(1000)
        print('ar dir:', pg.evaluate("document.documentElement.dir"), 'snacks:', pg.evaluate("document.querySelectorAll('.mdui-snackbar').length"))
        shoot(pg, 'home_ar')
        ctx.close()

        # ---------- 关于 / 赞助 ----------
        ctx, pg = make(b)
        pg.goto(BASE + '/html/about.html', wait_until='domcontentloaded')
        pg.wait_for_timeout(3500)
        wait_clean(pg)
        shoot(pg, 'about_top')
        for name, needle in [('about_mirrors', '线路对照表'), ('about_contributors', '网站开发贡献者列表'), ('about_oss', '使用的开源项目')]:
            pg.locator('.mdui-panel-item-header', has_text=needle).first.scroll_into_view_if_needed()
            pg.wait_for_timeout(500)
            pg.evaluate("window.scrollBy(0, -70)")
            pg.wait_for_timeout(500)
            shoot(pg, name)
        ctx.close()

        ctx, pg = make(b)
        pg.goto(BASE + '/html/sponsor.html', wait_until='domcontentloaded')
        pg.wait_for_timeout(2000)
        wait_clean(pg)
        shoot(pg, 'sponsor_top')
        try:
            pg.locator('.mdui-panel-item-header', has_text='赞助其他开发者').first.scroll_into_view_if_needed()
            pg.wait_for_timeout(500)
            pg.evaluate("window.scrollBy(0, -70)")
            pg.wait_for_timeout(500)
            shoot(pg, 'sponsor_devs')
        except Exception as e:
            print('sponsor scroll err', e)
        ctx.close()

        b.close()
        print('ALL DONE')


if __name__ == '__main__':
    main()
