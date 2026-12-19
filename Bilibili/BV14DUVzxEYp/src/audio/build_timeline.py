"""由逐句配音时长生成统一时间轴（场景与配音对齐，场景边界吸附到 120BPM 小节线）。"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
meta = json.load(open(os.path.join(AUDIO, 'vo_meta.json'), encoding='utf-8'))

SCENES = [
    # name, pre_gap, inter_gap, post_gap
    ('hook', 0.45, 0.30, 0.60),
    ('intro', 0.30, 0.28, 0.55),
    ('list', 0.30, 0.30, 0.55),
    ('detail', 0.30, 0.28, 0.55),
    ('down', 0.30, 0.28, 0.55),
    ('filter', 0.30, 0.28, 0.55),
    ('arch', 0.30, 0.28, 0.55),
    ('sticky', 0.30, 0.30, 0.60),
    ('settings', 0.30, 0.28, 0.55),
    ('community', 0.30, 0.30, 0.55),
    ('tech', 0.30, 0.30, 0.55),
    ('ending', 0.30, 0.32, 1.80),
]

BAR = 2.0  # 120 BPM, 4/4
scenes = []
lines = []
t = 0.0
for name, pre, gap, post in SCENES:
    scene_lines = [m for m in meta if m['scene'] == name]
    start = t
    cur = start + pre
    for i, m in enumerate(scene_lines):
        if i > 0:
            cur += gap
        lines.append({'id': m['id'], 'scene': name, 'text': m['text'],
                      'start': round(cur, 3), 'end': round(cur + m['duration'], 3)})
        cur += m['duration']
    end_raw = cur + post
    if name == 'ending':
        end = round(end_raw, 3)
        end = math.ceil(end * 30) / 30
    else:
        end = math.ceil(end_raw / BAR) * BAR
    scenes.append({'name': name, 'start': round(start, 3), 'end': round(end, 3)})
    t = end

timeline = {'fps': 30, 'width': 1920, 'height': 1080, 'bpm': 120,
            'duration': scenes[-1]['end'], 'scenes': scenes, 'lines': lines}
json.dump(timeline, open(os.path.join(AUDIO, 'timeline.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=2)
print('duration:', timeline['duration'])
for s in scenes:
    print(f"  {s['name']:10s} {s['start']:7.2f} -> {s['end']:7.2f}  ({s['end']-s['start']:5.2f}s)")
for l in lines[:3]:
    print(l)
