"""成片编码：帧序列 + 混音 → H.264/AAC MP4，并生成内嵌软字幕版本。"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.path.dirname(ROOT)
DIST = os.path.join(BASE, 'dist')
FRAMES = os.path.join(BASE, 'build', 'frames')
AUDIO = os.path.join(ROOT, 'assets', 'audio', 'final_master.wav')
MAIN = os.path.join(DIST, 'FCL下载站宣传片_1080P30.mp4')
EMBED = os.path.join(DIST, 'FCL下载站宣传片_1080P30_内嵌软字幕.mp4')
SRT = os.path.join(DIST, 'FCL下载站宣传片_字幕.srt')

cmd = [
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', '30', '-start_number', '0', '-i', os.path.join(FRAMES, '%05d.jpg'),
    '-i', AUDIO,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1',
    '-x264-params', 'keyint=60:min-keyint=30:bframes=3:aq-mode=2',
    '-r', '30',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
    '-shortest', '-movflags', '+faststart',
    '-metadata', 'title=FCL 下载站宣传片｜认准这一个站',
    '-metadata', 'artist=FCL 下载站社区',
    '-metadata', 'comment=foldcraftlauncher.cn · 玩家社区非官方公益下载站',
    MAIN,
]
subprocess.run(cmd, check=True)
print('main mp4:', os.path.getsize(MAIN) / 1e6, 'MB')

cmd2 = [
    'ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y',
    '-i', MAIN, '-i', SRT,
    '-map', '0:v:0', '-map', '0:a:0', '-map', '1:0',
    '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text',
    '-metadata:s:s:0', 'language=chi',
    '-metadata:s:s:0', 'title=简体中文',
    '-disposition:s:0', '0',
    '-movflags', '+faststart',
    EMBED,
]
subprocess.run(cmd2, check=True)
print('embed mp4:', os.path.getsize(EMBED) / 1e6, 'MB')
