"""由时间轴生成软字幕（SRT + ASS），按语义停顿切分并保持与配音严格对齐。"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TL = json.load(open(os.path.join(ROOT, 'assets', 'audio', 'timeline.json'), encoding='utf-8'))
OUT = os.path.join(os.path.dirname(ROOT), 'dist')
os.makedirs(OUT, exist_ok=True)

MAXLEN = 19
PUNCT = '，。；：、！？—…'


def vis(s):
    w = 0.0
    for ch in s:
        if ch in PUNCT + '“”《》()（）/·':
            w += 0.25
        elif ord(ch) < 128:
            w += 0.56
        else:
            w += 1.0
    return w


def split_chunks(text, maxlen=MAXLEN):
    # 按标点切成小句（标点跟随前句）
    parts = [p for p in re.split(r'(?<=[，。；：、！？—])', text) if p]
    merged = []
    for p in parts:
        if merged and vis(merged[-1]) + vis(p) <= maxlen + 1.5:
            merged[-1] += p
        else:
            merged.append(p)
    # 处理超长句：优先在中间标点折开，其次空格，保证 URL / 版本号不被切断
    def split_long(p):
        if vis(p) <= maxlen + 4:
            return [p.strip()]
        mids = [i for i, ch in enumerate(p) if ch in '，；：、—' and 3 < i < len(p) - 3]
        if mids:
            b = min(mids, key=lambda i: abs(i - len(p) / 2))
            return split_long(p[:b + 1]) + split_long(p[b + 1:])
        spaces = [i for i, ch in enumerate(p) if ch == ' ' and 3 < i < len(p) - 3]
        if spaces:
            b = min(spaces, key=lambda i: abs(i - len(p) / 2))
            return split_long(p[:b]) + split_long(p[b + 1:])
        return [p.strip()]

    out = []
    for p in merged:
        out.extend(split_long(p))
    out = [o for o in out if re.search(r'[\w\u4e00-\u9fff]', o)]
    return out or [text]


def weight(s):
    w = 0
    for ch in s:
        if ch in PUNCT + '“”《》()（）/·':
            w += 0.25
        elif ord(ch) < 128:
            w += 0.55
        else:
            w += 1.0
    return max(w, 1.0)


def fmt_srt(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


def fmt_ass(t):
    cs = int(round(t * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f'{h}:{m:02d}:{s:02d}.{cs:02d}'


events = []
for line in TL['lines']:
    chunks = split_chunks(line['text'])
    if len(chunks) == 1:
        events.append({'start': line['start'], 'end': line['end'], 'text': chunks[0]})
        continue
    total_w = sum(weight(c) for c in chunks)
    dur = line['end'] - line['start']
    cur = line['start']
    for i, c in enumerate(chunks):
        d = dur * weight(c) / total_w
        # 保留极短句可读性
        if d < 0.75:
            d = 0.75
        end = min(line['end'], cur + d) if i < len(chunks) - 1 else line['end']
        events.append({'start': cur, 'end': end, 'text': c})
        cur = end
    # 修正边界
    for i in range(len(events) - 1):
        if events[i]['end'] > events[i + 1]['start']:
            events[i]['end'] = events[i + 1]['start']
    for i in range(len(events)):
        if events[i]['end'] <= events[i]['start']:
            events[i]['end'] = events[i]['start'] + 0.3

# 避免相邻事件重叠（跨行）
for i in range(len(events) - 1):
    if events[i]['end'] > events[i + 1]['start'] - 0.02:
        events[i]['end'] = max(events[i]['start'] + 0.25, events[i + 1]['start'] - 0.02)

# 展示时把超长句折成两行（视觉更稳，且不切断 ASCII 单词/网址）
def wrap(text, width=20):
    if vis(text) <= width + 2:
        return text
    mid = len(text) // 2
    for i in range(max(4, mid - 5), min(len(text) - 3, mid + 6)):
        if text[i] in '，。；：、—，':
            return text[:i + 1].rstrip() + '\n' + text[i + 1:].lstrip()
    # 在空格处折行，避免切断英文/数字
    best = None
    for i in range(len(text)):
        if text[i] == ' ' and (best is None or abs(i - mid) < abs(best - mid)):
            best = i
    if best is not None and best > 2:
        # 只在两侧都不是纯 ASCII 串时才折；保持整行亦可
        return text[:best].rstrip() + '\n' + text[best:].lstrip()
    return text

srt_path = os.path.join(OUT, 'FCL下载站宣传片_字幕.srt')
with open(srt_path, 'w', encoding='utf-8') as f:
    for i, ev in enumerate(events, 1):
        f.write(f"{i}\n{fmt_srt(ev['start'])} --> {fmt_srt(ev['end'])}\n{wrap(ev['text'])}\n\n")

ass_path = os.path.join(OUT, 'FCL下载站宣传片_字幕.ass')
ass_head = """[Script Info]
Title: FCL 下载站宣传片字幕
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Noto Sans CJK SC,48,&H00FFFFFF,&H000000FF,&H00101412,&H80000000,1,0,0,0,100,100,1,0,1,2.6,0.8,2,80,80,52,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open(ass_path, 'w', encoding='utf-8-sig') as f:
    f.write(ass_head)
    for ev in events:
        text = wrap(ev['text'], 18).replace('\n', r'\N')
        text = text.replace('{', '（').replace('}', '）')
        f.write(f"Dialogue: 0,{fmt_ass(ev['start'])},{fmt_ass(ev['end'])},Default,,0,0,0,,{text}\n")

print('subtitle events:', len(events))
print('max line length:', max(len(e['text']) for e in events))
for e in events[:12]:
    print(f"  {e['start']:6.2f}-{e['end']:6.2f} {e['text']}")
print('saved:', srt_path, ass_path)
