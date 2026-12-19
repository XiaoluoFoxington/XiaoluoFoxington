"""渲染 B 站封面：1920x1200 主稿 → 1146x717（B站推荐 16:10）与 1920x1080（16:9）。"""
import os
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(os.path.dirname(ROOT), 'dist')
os.makedirs(DIST, exist_ok=True)
URL = 'http://127.0.0.1:8766/src/cover/cover.html'

with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-dev-shm-usage'])
    pg = b.new_page(viewport={'width': 1920, 'height': 1200}, device_scale_factor=1)
    pg.goto(URL, wait_until='networkidle', timeout=60000)
    pg.evaluate("""async () => {
      await document.fonts.load('400 60px "Smiley Sans"', '这一个站');
      await document.fonts.load('700 30px "Noto Sans CJK SC"', '认准这一个站');
      await document.fonts.load('24px "Material Icons"', 'filter_alt');
      await document.fonts.ready;
      const imgs = Array.from(document.images);
      await Promise.all(imgs.map(i => i.decode ? i.decode().catch(()=>{}) : null));
    }""")
    pg.wait_for_timeout(600)
    master = os.path.join(DIST, '_cover_master.png')
    pg.screenshot(path=master)
    b.close()

im = Image.open(master).convert('RGB')
# 16:9 1920x1080：裁掉上下各 60px（重要内容均位于中部）
im.crop((0, 60, 1920, 1140)).save(os.path.join(DIST, 'FCL下载站宣传片_封面_1920x1080.png'))
# B 站推荐 16:10：1146x717
im.resize((1146, 717), Image.LANCZOS).save(os.path.join(DIST, 'FCL下载站宣传片_封面_B站_1146x717.png'))
os.remove(master)
print('covers saved')
