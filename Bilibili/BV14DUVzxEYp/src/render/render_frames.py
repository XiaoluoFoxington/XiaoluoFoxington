"""逐帧渲染 1920x1080 画面：Playwright + CDP 截屏 → JPEG 序列。
用法：
  python3 render_frames.py                 # 渲染全部
  python3 render_frames.py 0-3620          # 渲染单个区间
  python3 render_frames.py 3215-3420,3614-4020   # 渲染多个区间（逗号分隔）
已存在的帧自动跳过（除非设置 FORCE=1）。
"""
import base64
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TL = json.load(open(os.path.join(ROOT, 'assets', 'audio', 'timeline.json'), encoding='utf-8'))
FRAMES = os.path.join(os.path.dirname(ROOT), 'build', 'frames')
os.makedirs(FRAMES, exist_ok=True)
FPS = 30
TOTAL = int(round(TL['duration'] * FPS))
URL = 'http://127.0.0.1:8766/src/video/index.html'
FORCE = os.environ.get('FORCE') == '1'


def parse_ranges(argv):
    if len(argv) <= 1:
        return [(0, TOTAL)]
    out = []
    for part in argv[1].split(','):
        part = part.strip()
        if not part:
            continue
        a, b = part.split('-')
        out.append((int(a), int(b)))
    return out


def main():
    ranges = parse_ranges(sys.argv)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--disable-dev-shm-usage'])
        pg = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        cdp = pg.context.new_cdp_session(pg)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(URL, wait_until='domcontentloaded', timeout=60000)
        pg.wait_for_function('window.__ready === true', timeout=90000)
        t0 = time.time()
        total_jobs = sum(e - s for s, e in ranges)
        done = 0
        for start, end in ranges:
            for f in range(start, end):
                path = os.path.join(FRAMES, f'{f:05d}.jpg')
                if not FORCE and os.path.exists(path) and os.path.getsize(path) > 20000:
                    done += 1
                    continue
                t = f / FPS
                pg.evaluate('(t) => window.__renderFrame(t)', t)
                shot = cdp.send('Page.captureScreenshot', {
                    'format': 'jpeg', 'quality': 95, 'fromSurface': True, 'optimizeForSpeed': True,
                })
                with open(path, 'wb') as fp:
                    fp.write(base64.b64decode(shot['data']))
                done += 1
                if done % 150 == 0:
                    el = time.time() - t0
                    speed = done / max(el, 1e-6)
                    eta = (total_jobs - done) / max(speed, 1e-6)
                    print(f'frame {f} ({done}/{total_jobs}, {speed:.1f} fps, eta {eta/60:.1f} min)', flush=True)
                if errs:
                    print('PAGEERROR:', errs[:3], flush=True)
                    errs.clear()
        b.close()
    print('RENDER DONE', ranges, 'total frames', TOTAL, flush=True)


if __name__ == '__main__':
    main()
