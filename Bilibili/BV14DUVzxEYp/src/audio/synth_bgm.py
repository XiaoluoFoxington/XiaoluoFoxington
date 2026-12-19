"""用 numpy/scipy 从零合成 120BPM 电子风原创 BGM（无任何外部采样/版权素材）。"""
import json
import math
import os
import numpy as np
from scipy import signal
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
TL = json.load(open(os.path.join(AUDIO, 'timeline.json'), encoding='utf-8'))
SR = 48000
DUR = float(TL['duration'])
N = int(round(DUR * SR)) + SR  # 预留 1s 尾巴
BPM = 120.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
S16 = BEAT / 4
STEP = BAR / 16

rng = np.random.default_rng(20261219)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12.0)


def env_adsr(n, a, d, s, r, dur):
    """采样级 ADSR，n 为总采样数，dur 为按键时长（秒）。"""
    t = np.arange(n) / SR
    a = max(a, 1e-4)
    e = np.ones(n, dtype=np.float32)
    att = np.clip(t / a, 0, 1)
    dec = np.clip((t - a) / max(d, 1e-4), 0, 1)
    level = s + (1 - s) * np.exp(-3.5 * dec)
    e = np.where(t < a, att * (0.6 + 0.4 * att), level)
    rel = np.clip((dur + r - t) / max(r, 1e-4), 0, 1)
    return (e * rel).astype(np.float32)


def saw(freq, n, harmonics=None):
    t = np.arange(n) / SR
    K = harmonics or min(28, max(1, int(16000 / freq)))
    out = np.zeros(n, dtype=np.float64)
    for k in range(1, K + 1):
        if freq * k > 19000:
            break
        out += np.sin(2 * math.pi * freq * k * t) / k
    return (out * 0.55).astype(np.float32)


def square(freq, n, harmonics=None):
    t = np.arange(n) / SR
    K = harmonics or min(28, max(1, int(16000 / freq)))
    out = np.zeros(n, dtype=np.float64)
    for k in range(1, K + 1, 2):
        if freq * k > 19000:
            break
        out += np.sin(2 * math.pi * freq * k * t) / k
    return (out * 0.7).astype(np.float32)


def tri(freq, n):
    t = np.arange(n) / SR
    K = min(12, max(1, int(16000 / freq)))
    out = np.zeros(n, dtype=np.float64)
    for i, k in enumerate(range(1, K * 2, 2)):
        out += ((-1) ** i) * np.sin(2 * math.pi * freq * k * t) / (k * k)
    return (out * 0.8).astype(np.float32)


def filt(x, kind, cutoff, order=2, q=None):
    cutoff = min(cutoff, SR * 0.45)
    if q is not None:
        # RBJ biquad（低通/高通/带通）
        w0 = 2 * math.pi * cutoff / SR
        alpha = math.sin(w0) / (2 * q)
        if kind == 'lp':
            b = [(1 - math.cos(w0)) / 2, 1 - math.cos(w0), (1 - math.cos(w0)) / 2]
            a = [1 + alpha, -2 * math.cos(w0), 1 - alpha]
        elif kind == 'hp':
            b = [(1 + math.cos(w0)) / 2, -(1 + math.cos(w0)), (1 + math.cos(w0)) / 2]
            a = [1 + alpha, -2 * math.cos(w0), 1 - alpha]
        else:
            b = [alpha, 0, -alpha]
            a = [1 + alpha, -2 * math.cos(w0), 1 - alpha]
        b = np.array(b) / a[0]
        a = np.array(a) / a[0]
        return signal.lfilter(b, a, x).astype(np.float32)
    sos = signal.butter(order, cutoff, btype=kind, fs=SR, output='sos')
    return signal.sosfilt(sos, x).astype(np.float32)


def add(buf, t0, sig):
    i0 = int(round(t0 * SR))
    if i0 >= len(buf):
        return
    i1 = min(len(buf), i0 + len(sig))
    buf[i0:i1] += sig[:i1 - i0]


def make_kick():
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    f = 44 + 130 * np.exp(-t / 0.028)
    ph = 2 * math.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.16)
    click = rng.standard_normal(n).astype(np.float32) * np.exp(-t / 0.004) * 0.15
    k = body + filt(click, 'highpass', 1800)
    k[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return (k / np.max(np.abs(k))).astype(np.float32)


def make_snare():
    n = int(0.32 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    noise = filt(filt(noise, 'highpass', 900), 'lowpass', 6500)
    body = np.sin(2 * math.pi * 186 * t) * np.exp(-t / 0.055) * 0.6
    e = np.exp(-t / 0.10)
    return ((noise * e * 0.9 + body) / 1.3).astype(np.float32)


def make_hat(open_=False):
    dur = 0.28 if open_ else 0.07
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    noise = filt(noise, 'highpass', 7500, order=3)
    e = np.exp(-t / (0.12 if open_ else 0.022))
    return (noise * e * 0.8).astype(np.float32)


def make_clap():
    n = int(0.3 * SR)
    out = np.zeros(n, dtype=np.float32)
    for d in (0.0, 0.011, 0.023):
        m = int(0.22 * SR)
        t = np.arange(m) / SR
        burst = filt(rng.standard_normal(m).astype(np.float32), 'bandpass', 1700, q=1.2)
        burst *= np.exp(-t / 0.075)
        i0 = int(d * SR)
        out[i0:i0 + m] += burst[: n - i0]
    return (out / np.max(np.abs(out)) * 0.85).astype(np.float32)


def make_crash(dur=1.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    noise = filt(noise, 'highpass', 5000, order=2)
    e = np.exp(-t / 0.55) * np.minimum(1, t / 0.004)
    return (noise * e * 0.7).astype(np.float32)


def make_riser(dur=2.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    # 分段低通→高通扫频，做上升噪声
    chunks = 24
    out = np.zeros(n, dtype=np.float32)
    seg = n // chunks
    for i in range(chunks):
        p = i / (chunks - 1)
        a, b = i * seg, min(n, (i + 1) * seg)
        fc = 400 * (18 ** p)
        out[a:b] = filt(noise[a:b], 'bandpass', fc, q=0.9) * (0.25 + 0.75 * p)
    tone = np.sin(2 * math.pi * np.cumsum(110 * 2 ** (t / dur * 1.6)) / SR) * 0.12
    e = np.linspace(0, 1, n) ** 2
    return ((out + tone) * e).astype(np.float32)


def make_downlifter(dur=1.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    chunks = 16
    out = np.zeros(n, dtype=np.float32)
    seg = n // chunks
    for i in range(chunks):
        p = i / (chunks - 1)
        a, b = i * seg, min(n, (i + 1) * seg)
        fc = 7000 * (0.05 ** p)
        out[a:b] = filt(noise[a:b], 'bandpass', fc, q=0.8) * (1 - p) ** 1.5
    return (out * np.linspace(1, 0, n)).astype(np.float32)


def make_impact():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * math.pi * (60 * np.exp(-t / 0.8) + 34) * t) * np.exp(-t / 0.5)
    noise = filt(rng.standard_normal(n).astype(np.float32), 'lowpass', 1200) * np.exp(-t / 0.25) * 0.6
    return ((sub + noise) / 1.6).astype(np.float32)


def make_click():
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * math.pi * 1900 * t) * np.exp(-t / 0.006) + np.sin(2 * math.pi * 3200 * t) * np.exp(-t / 0.004) * 0.5
    return (s * 0.8).astype(np.float32)


def make_pop():
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 480 + 700 * np.exp(-t / 0.03)
    s = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    return s.astype(np.float32)


def make_whoosh(dur=0.55):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n).astype(np.float32)
    chunks = 10
    out = np.zeros(n, dtype=np.float32)
    seg = n // chunks
    for i in range(chunks):
        p = i / (chunks - 1)
        a, b = i * seg, min(n, (i + 1) * seg)
        fc = 500 * (14 ** (p if p < 0.5 else 1 - p))
        out[a:b] = filt(noise[a:b], 'bandpass', fc, q=0.7)
    e = np.sin(np.linspace(0, math.pi, n)) ** 1.5
    return (out * e * 0.8).astype(np.float32)


def make_chime():
    notes = [76, 79, 84]
    n = int(1.2 * SR)
    out = np.zeros(n, dtype=np.float32)
    for i, m in enumerate(notes):
        m_n = int(1.0 * SR)
        t = np.arange(m_n) / SR
        s = np.sin(2 * math.pi * midi(m) * t) * np.exp(-t / 0.28) * 0.5
        s += np.sin(2 * math.pi * midi(m) * 2 * t) * np.exp(-t / 0.12) * 0.2
        i0 = int(i * 0.09 * SR)
        out[i0:i0 + m_n] += s[: n - i0]
    return out.astype(np.float32)


# ----------------- 预生成鼓组 -----------------
KICK = make_kick()
SNARE = make_snare()
HAT = make_hat(False)
OHAT = make_hat(True)
CLAP = make_clap()
CRASH = make_crash()
IMPACT = make_impact()
CLICK = make_click()
POP = make_pop()
WHOOSH = make_whoosh()
CHIME = make_chime()
RISER2 = make_riser(2.0)
DOWNLIFT = make_downlifter()

# ----------------- 编曲参数 -----------------
PROG = [
    # root bass midi, chord midi notes, arp notes
    (33, [57, 60, 64, 69]),   # Am
    (29, [53, 57, 60, 65]),   # F
    (36, [52, 55, 60, 64]),   # C
    (31, [55, 59, 62, 67]),   # G
]

DESC = {s['name']: s for s in TL['scenes']}

ENERGY = {
    'hook': 1.0, 'intro': 0.92, 'list': 0.96, 'detail': 0.82, 'down': 0.92,
    'filter': 1.0, 'arch': 1.0, 'sticky': 1.0, 'settings': 0.62,
    'community': 0.72, 'tech': 0.96, 'ending': 1.0,
}


def scene_at(t):
    for s in TL['scenes']:
        if s['start'] <= t < s['end']:
            return s
    return TL['scenes'][-1]


# 各总线
drums = np.zeros(N, dtype=np.float32)
bass_bus = np.zeros(N, dtype=np.float32)
pad_l = np.zeros(N, dtype=np.float32)
pad_r = np.zeros(N, dtype=np.float32)
arp_bus = np.zeros(N, dtype=np.float32)
lead_bus = np.zeros(N, dtype=np.float32)
fx_bus = np.zeros(N, dtype=np.float32)
kick_times = []

nbars = int(math.ceil(DUR / BAR))

# 主旋律动机（8 小节）
MOTIF = [
    [(0, 76, 2.4), (4, 72, 2.4), (8, 74, 2.4), (12, 76, 3.2)],
    [(0, 72, 2.4), (4, 69, 2.4), (8, 72, 2.4), (12, 74, 3.2)],
    [(0, 76, 2.4), (4, 79, 2.4), (8, 76, 2.4), (12, 72, 3.2)],
    [(0, 74, 2.4), (4, 71, 2.4), (8, 69, 2.4), (12, 67, 3.4)],
    [(0, 69, 2.4), (4, 72, 2.4), (8, 76, 3.0), (10, 74, 2.0), (12, 72, 3.2)],
    [(0, 74, 2.4), (4, 77, 2.4), (8, 81, 3.4), (12, 79, 3.0)],
    [(0, 79, 2.4), (4, 76, 2.4), (8, 72, 2.4), (12, 74, 3.4)],
    [(0, 71, 2.4), (4, 74, 2.4), (8, 71, 2.0), (10, 67, 2.0), (12, 69, 3.6)],
]

for b in range(nbars):
    t0 = b * BAR
    if t0 >= DUR:
        break
    sc = scene_at(t0 + 0.01)
    sname = sc['name']
    energy = ENERGY[sname]
    chord_root, chord = PROG[b % 4]
    # 结尾最后 2 小节不再走循环和声，停在 Am
    if sname == 'ending' and t0 >= sc['end'] - 4.4:
        chord_root, chord = PROG[0]

    # ---- 小鼓/踩镲/底鼓 ----
    breakdown = sname == 'settings'
    build_drop = sname == 'sticky' and t0 >= sc['end'] - 4.0
    half_time = sname == 'ending' and t0 >= sc['end'] - 4.4

    if not build_drop:
        if breakdown and t0 < sc['start'] + 8:
            kick_steps = [0, 8]
            snare_steps = [8] if False else []
            hat_steps8 = [2, 6, 10, 14]
        else:
            kick_steps = [0, 4, 8, 12]
            snare_steps = [4, 12]
            hat_steps8 = list(range(0, 16, 2))
        if half_time:
            kick_steps = [0, 8]
            snare_steps = [8]
        for st in kick_steps:
            tk = t0 + st * STEP
            add(drums, tk, KICK * 0.98)
            kick_times.append(tk)
        for st in snare_steps:
            if sname == 'hook' and b == 0 and st == 4:
                continue
            add(drums, t0 + st * STEP, SNARE * (0.5 if energy < 0.8 else 0.62))
            if energy >= 0.9:
                add(drums, t0 + st * STEP, CLAP * 0.34)
        # hats
        for st in hat_steps8:
            g = 0.22 if st % 4 != 0 else 0.16
            add(drums, t0 + st * STEP, HAT * g)
        if energy >= 0.92 and not breakdown:
            for st in range(16):
                if st % 2 == 1:
                    add(drums, t0 + st * STEP, HAT * 0.11)
            for st in (2, 6, 10, 14):
                add(drums, t0 + st * STEP, OHAT * 0.16)
        # 16 分小滚奏在 build 末尾
        if build_drop:
            for st in range(16):
                add(drums, t0 + st * STEP, SNARE * (0.12 + 0.03 * st))
        # 小节进入处的镲片
        if sname in ('hook', 'filter', 'arch', 'sticky', 'tech', 'ending') and t0 == sc['start']:
            add(drums, t0, CRASH * 0.55)

    # ---- 贝斯 ----
    if not build_drop:
        if breakdown and t0 < sc['start'] + 8:
            pattern = [(0, 0, 6), (8, 0, 6)]  # 长音
        elif half_time:
            pattern = [(0, 0, 5), (8, 0, 5)]
        else:
            pattern = [(0, 0, 1.8), (2, 0, 1.8), (4, 0, 1.8), (6, 12, 1.6),
                       (8, 0, 1.8), (10, 0, 1.8), (12, 7, 1.8), (14, 0, 1.7)]
        for st, off, mlens in pattern:
            f = midi(chord_root + off)
            dur_s = mlens * STEP
            n = int(dur_s * SR)
            s = saw(f, n, harmonics=14)
            s = filt(s, 'lowpass', 260 + 180 * energy, order=2)
            e = env_adsr(n, 0.008, 0.09, 0.65, 0.05, dur_s)
            # 轻微下滑与律动
            add(bass_bus, t0 + st * STEP, (s * e * 0.85).astype(np.float32))
            add(bass_bus, t0 + st * STEP, (np.sin(2 * math.pi * f * np.arange(n) / SR) * e * 0.5).astype(np.float32))

    # ---- Pad 和弦（每小节） ----
    pad_dur = BAR + 0.25
    pn = int(pad_dur * SR)
    for k, m in enumerate(chord):
        f = midi(m)
        for side, det in ((0, 0.997), (1, 1.004)):
            s = saw(f * det, pn, harmonics=10)
            s = filt(s, 'lowpass', 1450 + (700 if breakdown else 300 * energy), order=2)
            e = env_adsr(pn, 0.35 if not breakdown else 0.6, 0.3, 0.72, 0.35, BAR)
            g = (0.155 if k < 2 else 0.11) * (1.15 if breakdown else 1.0)
            add(pad_l if side == 0 else pad_r, t0, (s * e * g).astype(np.float32))
    if breakdown:
        # 铺底柔和高音
        for k, m in enumerate(chord[2:]):
            s = tri(midi(m + 12), int(BAR * SR))
            e = env_adsr(len(s), 0.8, 0.3, 0.7, 0.5, BAR)
            add(pad_r, t0, (s * e * 0.06).astype(np.float32))
            add(pad_l, t0, (s * e * 0.04).astype(np.float32))

    # ---- 琶音 Arp ----
    arp_on = not (breakdown and t0 < sc['start'] + 4)
    if arp_on and not build_drop:
        arp_order = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 1, 2, 3, 2]
        octave = 24 if energy >= 0.92 else 12
        for st in range(16):
            m = chord[arp_order[st]] + octave
            if sname == 'tech' and (st % 4 in (1, 3)) and (b % 4 == 2):
                m += 12
            f = midi(m)
            nd = int(0.24 * SR)
            s = square(f, nd, harmonics=8) * 0.5 + saw(f, nd, harmonics=10) * 0.5
            s = filt(s, 'lowpass', 2600 if energy >= 0.9 else 1900, q=1.1)
            e = env_adsr(nd, 0.004, 0.11, 0.12, 0.06, 0.17)
            g = (0.115 if energy >= 0.9 else 0.085) * (0.7 if breakdown else 1.0)
            if st % 4 == 0:
                g *= 1.15
            add(arp_bus, t0 + st * STEP, (s * e * g).astype(np.float32))

    # ---- 主旋律 Lead ----
    lead_sections = {'intro': 1, 'list': 1, 'detail': 2, 'down': 1, 'filter': 2, 'arch': 2,
                     'sticky': 3, 'community': 1, 'tech': 1, 'ending': 3, 'hook': 0}
    if lead_sections.get(sname, 0) > 0 and not build_drop:
        if b % 2 == (0 if sname in ('intro', 'detail', 'down', 'community') else 1) or True:
            bar_in_loop = b % 8
            # 让旋律在各段有进入/呼吸：每 8 小节循环，前 2 小节可省略
            if not (b % 8 in (0,) and sname in ('detail', 'community')):
                for st, m, ln in MOTIF[bar_in_loop]:
                    f = midi(m)
                    nd = int((ln * STEP + 0.25) * SR)
                    s = saw(f, nd, harmonics=12) * 0.45 + square(f, nd, harmonics=10) * 0.28 + tri(f, nd) * 0.4
                    s = filt(s, 'lowpass', 3600 if energy >= 0.9 else 2600, q=1.0)
                    vibr = 1 + 0.004 * np.sin(2 * math.pi * 5.2 * np.arange(nd) / SR)
                    s = s * vibr
                    e = env_adsr(nd, 0.02, 0.12, 0.72, 0.18, ln * STEP)
                    g = 0.16 if energy >= 0.9 else 0.125
                    add(lead_bus, t0 + st * STEP, (s * e * g).astype(np.float32))

# ----------------- 侧链压缩包络 -----------------
chain = np.zeros(N, dtype=np.float32)
for tk in kick_times:
    i0 = int(tk * SR)
    seg_n = int(0.42 * SR)
    if i0 >= N:
        continue
    i1 = min(N, i0 + seg_n)
    tt = np.arange(i1 - i0) / SR
    chain[i0:i1] = np.maximum(chain[i0:i1], np.exp(-tt / 0.115).astype(np.float32))

duck_pad = 1 - 0.52 * np.clip(chain, 0, 1)
duck_bass = 1 - 0.38 * np.clip(chain, 0, 1)
duck_arp = 1 - 0.30 * np.clip(chain, 0, 1)

# ----------------- 延迟与混响 -----------------
def ping_delay(x, delay_s=0.375, feedback=0.36, taps=4, mix=0.32):
    out = x.copy()
    d = int(delay_s * SR)
    g = 1.0
    for i in range(1, taps + 1):
        g *= feedback if i > 1 else 1.0
        shift = d * i
        if shift >= len(x):
            break
        seg = x[: len(x) - shift] * (mix * (feedback ** (i - 1)))
        if i % 2 == 1:
            out[shift:] += seg
        else:
            out[shift:] += seg * 0.9
    return out


def make_reverb_ir(seconds=2.2, decay=0.55, fc=4200):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal((2, n)).astype(np.float32)
    ir[0] = filt(filt(ir[0], 'lowpass', fc), 'highpass', 220)
    ir[1] = filt(filt(ir[1], 'lowpass', fc), 'highpass', 220)
    e = np.exp(-t / decay).astype(np.float32)
    ir = ir * e
    # 预延迟
    pre = int(0.022 * SR)
    ir = np.concatenate([np.zeros((2, pre), dtype=np.float32), ir], axis=1)
    ir /= np.max(np.abs(ir)) * 6
    return ir


def reverb_stereo(x, ir, wet=0.3):
    wl = signal.fftconvolve(x, ir[0], mode='full')[: len(x)]
    wr = signal.fftconvolve(x, ir[1], mode='full')[: len(x)]
    return wl.astype(np.float32) * wet, wr.astype(np.float32) * wet


IR = make_reverb_ir()

arp_d = ping_delay(arp_bus, delay_s=0.375, feedback=0.4, mix=0.3)
lead_d = ping_delay(lead_bus, delay_s=0.5, feedback=0.42, mix=0.34)

rp_l, rp_r = reverb_stereo(arp_d * 0.55 + lead_d * 0.7 + (pad_l + pad_r) * 0.25, IR, wet=0.42)

# ----------------- 音效/FX 总线 -----------------
for s in TL['scenes']:
    name, st, en = s['name'], s['start'], s['end']
    if name != 'hook':
        add(fx_bus, max(0, st - 2.0), RISER2 * 0.30)
        add(fx_bus, st, DOWNLIFT * 0.20)
    # 场景起始的轻盈提示音
    if name in ('filter', 'sticky', 'tech', 'ending'):
        add(fx_bus, st + 0.05, IMPACT * 0.5)
add(fx_bus, 0.0, IMPACT * 0.9)

# ----------------- 混音 -----------------
# pad 立体声加轻微宽度
pad_l_f = filt(pad_l, 'highpass', 120) * duck_pad
pad_r_f = filt(pad_r, 'highpass', 120) * duck_pad
bass_f = filt(bass_bus * duck_bass, 'lowpass', 320, order=2)
arp_f = arp_d * duck_arp
lead_f = lead_d
drums_f = drums

# 让 pad 更宽：左右交叉一点延迟
pad_w_l = pad_l_f + 0.18 * np.roll(pad_r_f, int(0.012 * SR))
pad_w_r = pad_r_f + 0.18 * np.roll(pad_l_f, int(0.016 * SR))

L = (drums_f * 0.92 + bass_f * 0.85 + pad_w_l * 1.0 + arp_f * 0.95 + lead_f * 1.0 + rp_l + fx_bus * 0.9)
R = (drums_f * 0.92 + bass_f * 0.85 + pad_w_r * 1.0 + arp_f * 0.95 + lead_f * 1.0 + rp_r + fx_bus * 0.9)
# 预衰减，保留动态余量，避免削波压扁
L *= 0.30
R *= 0.30

# 结尾淡出
fade_s = int(2.8 * SR)
fade = np.ones(N, dtype=np.float32)
fade[-fade_s:] = np.linspace(1, 0, fade_s) ** 1.6
# 前 0.05s 淡入防爆音
fi = int(0.05 * SR)
fade[:fi] = np.linspace(0, 1, fi)
L *= fade
R *= fade

# 截到精确时长
L = L[: int(round(DUR * SR))]
R = R[: int(round(DUR * SR))]

# 简易母带：高通 28Hz、轻度软削波、归一化
L = filt(L, 'highpass', 28, order=2)
R = filt(R, 'highpass', 28, order=2)
L = np.tanh(L * 0.9) / 0.9
R = np.tanh(R * 0.9) / 0.9
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
L *= 0.89 / peak
R *= 0.89 / peak
stereo = np.stack([L, R], axis=1).astype(np.float32)
out_path = os.path.join(AUDIO, 'bgm.wav')
sf.write(out_path, stereo, SR, subtype='PCM_16')
print('BGM written:', out_path, 'dur', len(stereo) / SR, 'peak', float(np.max(np.abs(stereo))))
rms = float(np.sqrt(np.mean(stereo ** 2)))
print('rms dBFS:', 20 * math.log10(rms + 1e-9))
