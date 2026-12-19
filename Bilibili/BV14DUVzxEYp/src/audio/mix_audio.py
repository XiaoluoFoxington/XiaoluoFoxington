"""混音：旁白 + 侧链闪避的原创 BGM + 程序合成音效，输出 final_mix.wav。"""
import json
import math
import os
import subprocess
import numpy as np
import soundfile as sf
from scipy import signal
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
VO = os.path.join(AUDIO, 'vo')
TL = json.load(open(os.path.join(AUDIO, 'timeline.json'), encoding='utf-8'))
SR = 48000
DUR = float(TL['duration'])
N = int(round(DUR * SR))
rng = np.random.default_rng(7)


def ls(i):
    return next(l['start'] for l in TL['lines'] if l['id'] == i)


def scene(n):
    return next(s for s in TL['scenes'] if s['name'] == n)


def filt(x, kind, cutoff, order=2):
    fc = min(cutoff, SR * 0.45)
    if kind == 'bandpass':
        wn = [max(20, fc / 1.5), min(SR * 0.45, fc * 1.5)]
        sos = signal.butter(order, wn, btype='bandpass', fs=SR, output='sos')
    else:
        sos = signal.butter(order, fc, btype=kind, fs=SR, output='sos')
    return signal.sosfilt(sos, x).astype(np.float32)


def synth_whoosh(dur=0.55):
    n = int(dur * SR)
    noise = rng.standard_normal(n).astype(np.float32)
    out = np.zeros(n, dtype=np.float32)
    chunks = 10
    seg = n // chunks
    for i in range(chunks):
        p = i / (chunks - 1)
        a, b = i * seg, min(n, (i + 1) * seg)
        fc = 500 * (14 ** (p if p < 0.5 else 1 - p))
        out[a:b] = filt(noise[a:b], 'bandpass', fc, order=1)
    e = np.sin(np.linspace(0, math.pi, n)) ** 1.6
    return (out * e / (np.max(np.abs(out)) + 1e-9)).astype(np.float32)


def synth_pop():
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    f = 480 + 700 * np.exp(-t / 0.03)
    s = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t / 0.045)
    return (s * 0.9).astype(np.float32)


def synth_click():
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * math.pi * 1900 * t) * np.exp(-t / 0.007) + np.sin(2 * math.pi * 3200 * t) * np.exp(-t / 0.004) * 0.5
    s[: int(0.001 * SR)] *= np.linspace(0, 1, int(0.001 * SR))
    return (s * 0.8).astype(np.float32)


def synth_chime():
    notes = [76, 79, 84]
    n = int(1.3 * SR)
    out = np.zeros(n, dtype=np.float32)
    for i, m in enumerate(notes):
        mn = int(1.0 * SR)
        t = np.arange(mn) / SR
        f = 440 * 2 ** ((m - 69) / 12)
        s = np.sin(2 * math.pi * f * t) * np.exp(-t / 0.3) * 0.5 + np.sin(2 * math.pi * f * 2 * t) * np.exp(-t / 0.12) * 0.2
        i0 = int(i * 0.1 * SR)
        out[i0:i0 + mn] += s[: n - i0]
    return (out * 0.8).astype(np.float32)


def synth_impact():
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    sub = np.sin(2 * math.pi * (58 * np.exp(-t / 0.7) + 34) * t) * np.exp(-t / 0.45)
    noise = filt(rng.standard_normal(n).astype(np.float32), 'lowpass', 900) * np.exp(-t / 0.18) * 0.5
    return ((sub + noise) * 0.75).astype(np.float32)


SFX = {
    'whoosh': (synth_whoosh(), 0.34),
    'pop': (synth_pop(), 0.36),
    'click': (synth_click(), 0.30),
    'chime': (synth_chime(), 0.30),
    'impact': (synth_impact(), 0.62),
}

# ---------- 侧链闪避包络（由旁白 WAV 推导） ----------
vo_track = np.zeros(N, dtype=np.float32)
for line in TL['lines']:
    y, sr = sf.read(os.path.join(VO, line['id'] + '.wav'), dtype='float32')
    assert sr == SR
    i0 = int(round(line['start'] * SR))
    i1 = min(N, i0 + len(y))
    vo_track[i0:i1] += y[: i1 - i0]

# 活动检测：在 200Hz 帧率上计算包络（避免大核卷积过慢）
hop = SR // 200  # 240 采样 = 5ms
nframes = N // hop
frames = np.abs(vo_track[: nframes * hop]).reshape(nframes, hop).max(axis=1)
act = (frames > 0.012).astype(np.float32)
env_f = gaussian_filter1d(act, sigma=40.0)  # 约 200ms 平滑
env_f = np.clip(env_f * 1.15, 0, 1).astype(np.float32)
env = np.repeat(env_f, hop)
env = np.concatenate([env, np.full(N - len(env), env_f[-1] if len(env_f) else 0, dtype=np.float32)])

# ---------- BGM 读取与处理 ----------
bgm, sr = sf.read(os.path.join(AUDIO, 'bgm.wav'), dtype='float32')
assert sr == SR and len(bgm) == N, (sr, len(bgm), N)
# 人声处压低约 18dB（0.12），间隙约 -9dB（0.34），保证旁白清晰
bgm_gain = (0.36 - 0.24 * env)[:, None]
bgm_mix = bgm * bgm_gain * 0.96

# ---------- 音效事件 ----------
events = []


def ev(name, t, gain=1.0, dur_shift=0.0):
    events.append((name, max(0.0, t), gain))


s = scene('hook')
ev('impact', 0.0, 0.9)
for i in range(4):
    ev('pop', 2.2 + i * 0.16, 0.55)
ev('chime', 4.78, 0.9)
ev('chime', 7.3, 0.7)
s = scene('intro')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', ls('s01_2') + 0.05, 0.5)
ev('chime', ls('s01_3') + 0.15, 0.6)
s = scene('list')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', ls('s02_2') + 0.35, 0.6)
ev('pop', ls('s02_3') - 0.1, 0.55)
ev('click', ls('s02_4') - 0.2, 0.8)
s = scene('detail')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', ls('s03_1') + 0.5, 0.55)
ev('pop', ls('s03_2') + 0.05, 0.55)
ev('click', ls('s03_3') + 0.1, 0.8)
s = scene('down')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', ls('s04_2') - 0.1, 0.6)
ev('chime', ls('s04_3') - 0.06, 0.55)
s = scene('filter')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', ls('s05_1') + 0.45, 0.55)
ev('whoosh', ls('s05_2') - 0.1, 0.6)
ev('click', ls('s05_3') - 0.05, 0.85)
ev('pop', ls('s05_4') - 0.05, 0.6)
s = scene('arch')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('click', ls('s06_3') - 0.08, 0.85)
ev('click', ls('s06_4'), 0.85)
s = scene('sticky')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('whoosh', ls('s07_3') - 0.05, 0.55)
ev('pop', ls('s07_3') + 5.1, 0.6)
ev('pop', ls('s07_4') + 1.4, 0.6)
ev('chime', ls('s07_5') - 0.08, 0.55)
s = scene('settings')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', s['start'] + 2.9, 0.65)
ev('pop', ls('s08_2') - 0.1, 0.55)
ev('pop', ls('s08_3') + 2.15, 0.65)
s = scene('community')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('pop', s['start'] + 0.4, 0.5)
ev('chime', ls('s09_2') + 2.25, 0.55)
s = scene('tech')
ev('whoosh', s['start'] - 0.15, 0.8)
ev('whoosh', ls('s10_2') - 0.35, 0.55)
ev('pop', ls('s10_2') + 0.2, 0.55)
ev('whoosh', ls('s10_3') - 0.35, 0.55)
ev('pop', ls('s10_3') + 0.35, 0.55)
ev('whoosh', ls('s10_4') - 0.35, 0.55)
ev('pop', ls('s10_4') - 0.25, 0.55)
s = scene('ending')
ev('whoosh', s['start'] - 0.15, 0.85)
ev('chime', ls('s11_2') - 0.12, 0.9)
ev('chime', ls('s11_4') - 0.05, 1.0)
ev('impact', ls('s11_4') - 0.05, 0.5)

sfx_track = np.zeros(N, dtype=np.float32)
for name, t, gain in events:
    sig, base = SFX[name]
    i0 = int(round(t * SR))
    i1 = min(N, i0 + len(sig))
    if i0 < N:
        sfx_track[i0:i1] += sig[: i1 - i0] * base * gain

# ---------- 合成 ----------
vo_gain = 1.16
mix = np.stack([
    filt((bgm_mix[:, 0] + vo_track * vo_gain + sfx_track * 0.9), 'highpass', 30),
    filt((bgm_mix[:, 1] + vo_track * vo_gain + sfx_track * 0.9), 'highpass', 30),
], axis=1)
peak = float(np.max(np.abs(mix)))
print('pre-master peak:', peak)
# 软限幅
mix = np.tanh(mix * 1.05) / 1.05
mix *= 0.92 / max(peak, 1e-6) if peak < 1.5 else 1.0
out = os.path.join(AUDIO, 'final_mix.wav')
sf.write(out, mix.astype(np.float32), SR, subtype='PCM_16')
print('written', out, 'dur', len(mix) / SR)

# ---------- 两遍 loudnorm 到达 -14 LUFS ----------
def measure(path):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    txt = p.stderr
    j = txt[txt.rindex('{'): txt.rindex('}') + 1]
    return json.loads(j)


m = measure(out)
print('measured:', {k: m[k] for k in ('input_i', 'input_tp', 'input_lra', 'input_thresh')})
mastered = os.path.join(AUDIO, 'final_master.wav')
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', out, '-af', af, '-ar', '48000', '-ac', '2', mastered], check=True)
m2 = measure(mastered)
print('mastered:', {k: m2[k] for k in ('input_i', 'input_tp', 'input_lra')})
