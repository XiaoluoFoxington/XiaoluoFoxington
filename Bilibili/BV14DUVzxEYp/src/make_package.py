"""打包：源码 + 成品 → /workspace/dist/FCL下载站宣传片_源码与成品.zip
不包含 4 个参考仓库、逐帧渲染中间产物（build/frames）、混音中间 WAV。"""
import os
import shutil
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # fcl-promo
BASE = os.path.dirname(ROOT)  # /workspace
DIST = os.path.join(BASE, 'dist')
ZIP_PATH = os.path.join(DIST, 'FCL下载站宣传片_源码与成品.zip')

MEDIA_EXT = {'.mp4', '.png', '.jpg', '.jpeg', '.avif', '.webp', '.woff', '.woff2', '.ttf', '.mp3', '.wav'}

def add_file(zf, path, arc):
    comp = zipfile.ZIP_STORED if os.path.splitext(path)[1].lower() in MEDIA_EXT else zipfile.ZIP_DEFLATED
    zf.write(path, arc, compress_type=comp, compresslevel=6 if comp == zipfile.ZIP_DEFLATED else None)

with zipfile.ZipFile(ZIP_PATH, 'w', allowZip64=True) as zf:
    # 01 成品
    for name in sorted(os.listdir(DIST)):
        p = os.path.join(DIST, name)
        if not os.path.isfile(p) or name.endswith('.zip'):
            continue
        add_file(zf, p, f'01_成品/{name}')

    # 02 源码
    add_file(zf, os.path.join(ROOT, '源码说明.txt'), '02_源码/源码说明.txt')
    for sub in ['src']:
        for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, sub)):
            dirnames[:] = [d for d in dirnames if d != '__pycache__']
            for fn in sorted(filenames):
                if fn.endswith('.pyc'):
                    continue
                fp = os.path.join(dirpath, fn)
                rel = os.path.relpath(fp, ROOT)
                add_file(zf, fp, f'02_源码/{rel}')
    # 资产：逐项拷贝（排除中间混音）
    skip_audio = {'bgm.wav', 'final_mix.wav', 'final_master.wav'}
    for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, 'assets')):
        dirnames[:] = [d for d in dirnames if d != '__pycache__']
        for fn in sorted(filenames):
            rel = os.path.relpath(os.path.join(dirpath, fn), ROOT)
            if fn in skip_audio and os.path.basename(dirpath) == 'audio':
                continue
            add_file(zf, os.path.join(dirpath, fn), f'02_源码/{rel}')

print('zip written:', ZIP_PATH, round(os.path.getsize(ZIP_PATH) / 1e6, 1), 'MB')
with zipfile.ZipFile(ZIP_PATH) as zf:
    names = zf.namelist()
    print('entries:', len(names))
    # 确认未混入仓库与中间产物
    bad = [n for n in names if 'repos/' in n or 'build/frames' in n or 'FCL.website' in n or 'fcl_releases_frames' in n]
    print('unexpected entries:', bad[:5])
    top = sorted(set(n.split('/')[0] for n in names))
    print('top:', top)
