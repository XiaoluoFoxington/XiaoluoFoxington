#!/usr/bin/env bash
# FCL 下载站宣传片 · 一键重建脚本（依次执行：抓图 → 配音 → 时间轴 → 配乐 → 混音 → 字幕 → 逐帧渲染 → 编码 → 封面）
# 依赖：python3 + playwright(chromium) + ffmpeg + numpy/scipy/soundfile + edge-tts + pillow
# 需要：将参考仓库克隆到 <项目上级目录>/repos/ 下，并用本地静态服务器托管 FCL.downsite.NEW（端口 8765）
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
REPO="${FCL_REPO:-$ROOT/../repos/FCL.downsite.NEW}"

echo "[0/9] 启动本地站点与舞台服务"
( cd "$REPO" && setsid nohup python3 -m http.server 8765 --bind 127.0.0.1 >/tmp/fcl_site.log 2>&1 & )
( cd "$ROOT" && setsid nohup python3 -m http.server 8766 --bind 127.0.0.1 >/tmp/fcl_stage.log 2>&1 & )
sleep 1

echo "[1/9] 抓取干净截图与滚动帧序列（需要已初始化干净浏览状态，可先跑 capture/seed.py）"
( cd capture && python3 seed.py && python3 capture_shots.py && python3 capture_shots2.py && python3 recapture.py && python3 capture_clips.py )

echo "[2/9] 生成 AI 配音（edge-tts，需要可用的 HTTPS_PROXY）"
( cd audio && python3 generate_tts.py && python3 build_timeline.py )

echo "[3/9] 合成原创 BGM 并混音（旁白 + 侧链闪避 + 音效 + loudnorm）"
( cd audio && python3 synth_bgm.py && python3 mix_audio.py )

echo "[4/9] 生成软字幕（SRT + ASS）"
( cd render && python3 make_subs.py )

echo "[5/9] 逐帧渲染 1920x1080 / 30fps 画面"
( cd render && python3 render_frames.py )

echo "[6/9] 编码成片（H.264 + AAC）与内嵌软字幕版本"
( cd render && python3 encode.py )

echo "[7/9] 渲染 B 站封面"
( cd cover && python3 render_cover.py )

echo "完成：成品位于 $(cd "$ROOT/.." && pwd)/dist"
