"""调用 edge-tts API 生成中文旁白，并裁剪首尾静音、记录逐句时长。"""
import asyncio
import json
import os
import subprocess
import sys
import numpy as np
import soundfile as sf
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
VO = os.path.join(AUDIO, 'vo')
os.makedirs(VO, exist_ok=True)
PROXY = os.environ.get('HTTPS_PROXY', 'http://127.0.0.1:18080')
SR = 48000


async def synth(text, voice, rate, out_mp3):
    comm = edge_tts.Communicate(text, voice, rate=rate, proxy=PROXY)
    await comm.save(out_mp3)


def trim_and_load(mp3_path, wav_path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3_path,
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', 'pipe:1'],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32).copy()
    # 裁剪首尾静音（-42 dB 阈值，保留 40ms 余量）
    thr = 10 ** (-42 / 20)
    idx = np.where(np.abs(y) > thr)[0]
    if len(idx):
        s = max(0, idx[0] - int(0.04 * SR))
        e = min(len(y), idx[-1] + int(0.08 * SR))
        y = y[s:e]
    # 归一化到 -3 dBFS 峰值，保持句间响度一致
    peak = np.max(np.abs(y)) or 1.0
    y = y / peak * (10 ** (-3 / 20))
    sf.write(wav_path, y, SR, subtype='PCM_16')
    return len(y) / SR


async def main():
    cfg = json.load(open(os.path.join(ROOT, 'src', 'audio', 'narration.json'), encoding='utf-8'))
    voice = cfg['voice']
    rate = cfg['rate']
    meta = []
    for i, line in enumerate(cfg['lines']):
        mp3 = os.path.join(VO, line['id'] + '.mp3')
        wav = os.path.join(VO, line['id'] + '.wav')
        if not os.path.exists(mp3) or os.path.getsize(mp3) < 1000:
            for attempt in range(4):
                try:
                    await synth(line['text'], voice, rate, mp3)
                    break
                except Exception as e:
                    print('retry', line['id'], attempt, str(e)[:80])
                    await asyncio.sleep(1.5)
        dur = trim_and_load(mp3, wav)
        meta.append({'id': line['id'], 'scene': line['scene'], 'text': line['text'], 'duration': round(dur, 3)})
        print(f"{i+1:02d} {line['id']} {dur:5.2f}s  {line['text']}")
    json.dump(meta, open(os.path.join(AUDIO, 'vo_meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    total = sum(m['duration'] for m in meta)
    print(f'TOTAL speech: {total:.1f}s, lines: {len(meta)}')


if __name__ == '__main__':
    asyncio.run(main())
