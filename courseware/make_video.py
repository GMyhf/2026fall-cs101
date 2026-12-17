#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把课件 + 旁白讲稿合成为带解说的 mp4。

用法:
    python3 make_video.py 01                # 合成第 1 周
    python3 make_video.py 01 --audio-only   # 只跑 TTS，看看总时长够不够一节课
    python3 make_video.py 01 --check        # 只校验产物是否最新（闸门用）
    python3 make_video.py 01 --preview      # 从成品转一份 720p 轻量版，便于传阅
    python3 make_video.py 01 --srt          # 只重做字幕，不动视频（讲稿必须与视频同版）
    python3 make_video.py nov               # 附加课件（build_all.EXTRA_DECKS 的键）
    python3 make_video.py talk              # 手工课件（build_all.STATIC_DECKS 的键）

画面**从当前 .pptx 现导**（LibreOffice → PDF → PNG），不依赖任何预先存在的图片，
所以视频永远和课件同版。课件里的**动态 GIF** 会按它在页上的位置叠回画面循环播放
（PDF 只留第一帧）。旁白来自 content/wNN_narration.md，一节对应一页。

产物:
    2026NN_ADS_WNN_*.mp4           成品（1080p）
    video/wNN-preview.mp4         轻量版（720p 单声道，--preview 才生成）
    video/wNN.srt                 逐句字幕（时间取自 TTS 的逐词时间戳）
    video/wNN.timeline.json       时间轴 + 两个来源文件的 sha256
    content/wNN_narration.md      文末「时间控制表」按实测时长重写

环境变量:
    TTS_VOICE   默认 zh-CN-YunyangNeural
    TTS_RATE    默认 +0%
    VIDEO_WORK  中间产物目录，默认 courseware/.videowork（已 gitignore）

⚠️ 语音按**讲稿文本的哈希**缓存，不是「文件在就复用」。
   讲稿改了一页，只有那一页重新合成；而如果只按文件是否存在判断，
   改了词却照旧用旧音频 —— 视频和讲稿从此对不上，且没有任何报错。
   每个 n-PP-<哈希>.mp3 旁边有一份同名 .words.json，记着每个词的起止时间，字幕靠它对齐。
"""

import argparse
import asyncio
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build_all                                            # noqa: E402

WORK = Path(os.environ.get('VIDEO_WORK', HERE / '.videowork'))
VOICE = os.environ.get('TTS_VOICE', 'zh-CN-YunyangNeural')
RATE = os.environ.get('TTS_RATE', '+0%')

HEAD = 0.4      # 每页开始前的静默
TAIL = 1.0      # 每页读完后的静默留白
TTS_TRIES = 5   # 单页语音合成的最多尝试次数（网络超时时重试）
BG = '0x12395B'  # 画面补边色，取 deck.py 的主色 NAVY

SECTION = re.compile(r'^## P(\d+)｜(.+?)\s*$', re.M)


# ---------------------------------------------------------------- 小工具
def run(cmd, **kw):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, **kw)
    if r.returncode != 0:
        sys.exit('FAILED: %s\n%s' % (' '.join(map(str, cmd)),
                                     r.stderr.decode('utf-8', 'replace')[-2000:]))
    return r.stdout.decode('utf-8', 'replace')


def pptx_digest(path):
    """课件**画面内容**的摘要 —— 不是文件字节的摘要。

    ⚠️ python-pptx 写出来的 .pptx **不是逐字节可复现的**（zip 里带时间戳）：
    同一份 content 连着生成两次，字节摘要就不一样。用它当「视频过没过期」的
    判据，等于每次重建课件都谎报一次过期 —— 判据一旦学会撒谎，就没人再看它了。
    （这和讲稿时间控制表那次是同一类错误：把一个不稳定的量当成了指纹。）

    这里改成摘要**决定画面的那些东西**：每页每个形状的位置尺寸、文字、
    每个 run 的字号/加粗/字体，表格逐格文字，以及图片的内容哈希。
    渲染出来长得一样，摘要就一样。
    """
    from pptx import Presentation
    h = hashlib.sha256()
    for slide in Presentation(str(path)).slides:
        h.update(b'\x00slide')
        for shape in slide.shapes:
            h.update(('|%s,%s,%s,%s,%s' % (shape.shape_type, shape.left, shape.top,
                                           shape.width, shape.height)).encode())
            if shape.shape_type == 13:            # PICTURE
                h.update(shape.image.blob)
            frames = []
            if shape.has_text_frame:
                frames.append(shape.text_frame)
            elif shape.has_table:
                frames += [c.text_frame for r in shape.table.rows for c in r.cells]
            for tf in frames:
                for para in tf.paragraphs:
                    for run in para.runs:
                        f = run.font
                        h.update(('|%s;%s;%s;%s' % (
                            run.text, f.size, f.bold, f.name)).encode())
    return h.hexdigest()


def duration(path):
    return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                      '-of', 'default=nw=1:nk=1', path]).strip())


def fmt(seconds):
    s = int(round(seconds))
    return '%02d:%02d' % (s // 60, s % 60)


def srt_ts(seconds):
    ms = int(round(seconds * 1000))
    return '%02d:%02d:%02d,%03d' % (ms // 3600000, ms // 60000 % 60,
                                    ms // 1000 % 60, ms % 1000)


# ---------------------------------------------------------------- 讲稿
def parse_narration(path, expected_pages):
    """把讲稿切成每页一段朗读文本。"""
    md = io.open(path, encoding='utf-8').read()
    md = md.split('## 附：时间控制表')[0]
    parts = SECTION.split(md)
    sections = []
    for i in range(1, len(parts), 3):
        page, title, body = int(parts[i]), parts[i + 1].strip(), parts[i + 2]
        lines = []
        for ln in body.split('\n'):
            ln = ln.strip()
            # 跳过标题、引用、表格、列表和分隔线 —— 那些是给读者看的，不朗读
            if not ln or ln.startswith(('#', '>', '|', '-', '*', '<!--')):
                continue
            ln = re.sub(r'【[^】]*】', '', ln)      # 翻页提示不朗读
            ln = ln.replace('**', '')
            ln = re.sub(r'[ \t　]+', ' ', ln).strip()
            if ln:
                lines.append(ln)
        text = ''.join(lines)
        if not text:
            sys.exit(f'讲稿 P{page}「{title}」没有可朗读的正文')
        sections.append(dict(page=page, title=title, text=text))
    pages = [s['page'] for s in sections]
    if pages != list(range(1, len(pages) + 1)):
        sys.exit(f'讲稿的页号不是从 1 连续到 {len(pages)}：{pages}')
    if len(sections) != expected_pages:
        sys.exit(f'讲稿 {len(sections)} 节，课件 {expected_pages} 页 —— 一页一节，对不上')
    return sections


# 让朗读更自然的替换。写讲稿时数字与公式已经用中文读法，这里只兜底几个符号。
TTS_REPLACE = [('——', '，'), ('—', '，'), ('…', '。'), ('「', ''), ('」', ''),
               ('《', ''), ('》', ''), ('·', ' '), ('≠', '不等于'),
               ('Ω', '欧米伽'), ('Θ', '希塔')]


def norm_for_tts(text):
    for a, b in TTS_REPLACE:
        text = text.replace(a, b)
    return text


# ---------------------------------------------------------------- 语音
def tts(spoken, pid):
    """合成一页，返回（mp3 字节，[[起, 止, 词], …]）。网络出错时重试。"""
    import edge_tts

    async def once():
        audio, words = bytearray(), []
        async for c in edge_tts.Communicate(spoken, VOICE, rate=RATE,
                                            boundary='WordBoundary').stream():
            if c['type'] == 'audio':
                audio += c['data']
            else:
                t0 = c['offset'] / 1e7
                words.append([round(t0, 3), round(t0 + c['duration'] / 1e7, 3), c['text']])
        if not audio or not words:
            raise RuntimeError('没有收到语音或逐词时间')
        return bytes(audio), words

    for attempt in range(1, TTS_TRIES + 1):
        try:
            return asyncio.run(once())
        except Exception as e:                       # 网络异常种类多，一律重试
            err = e
            print(f'P{pid} 语音合成失败，第 {attempt}/{TTS_TRIES} 次')
    sys.exit(f'edge-tts 失败：{err!r}')


def save_audio(audio, path):
    """先写临时文件再改名：中途被打断不会留下半截 mp3 让下次当缓存复用。"""
    part = path.with_suffix('.part')
    part.write_bytes(audio)
    part.replace(path)


def synth(sections, audio_dir, keep_audio=False):
    audio_dir.mkdir(parents=True, exist_ok=True)
    meta = []
    for s in sections:
        pid = '%02d' % s['page']
        spoken = norm_for_tts(s['text'])
        key = hashlib.sha256(
            ('%s|%s|%s' % (VOICE, RATE, spoken)).encode('utf-8')).hexdigest()[:16]
        mp3 = audio_dir / f'n-{pid}-{key}.mp3'
        wordfile = mp3.with_suffix('.words.json')
        mark = ''
        if not mp3.exists():
            # 同一页的旧音频（讲稿改过）清掉，别在工作目录里越攒越多
            for stale in audio_dir.glob(f'n-{pid}-*'):
                stale.unlink()
            audio, words = tts(spoken, pid)
            save_audio(audio, mp3)
            wordfile.write_text(json.dumps(words, ensure_ascii=False), encoding='utf-8')
            mark = ' 新'
        elif not wordfile.exists():
            # 旧缓存没有逐词时间。同一段文字重新合成，时长是一样的，只取时间不换音频；
            # 万一时长对不上（服务端换了音色模型）：只做字幕时，差得很小就按比例校正，
            # 误差不会超过这个差值；差得多就不能用。重做视频时直接换成新音频。
            audio, words = tts(spoken, pid)
            probe = mp3.with_suffix('.probe.mp3')
            save_audio(audio, probe)
            new, old = duration(probe), duration(mp3)
            if abs(new - old) > 0.05:
                if keep_audio and abs(new - old) <= 0.5:
                    words = [[round(a * old / new, 3), round(b * old / new, 3), w]
                             for a, b, w in words]
                    mark = f' 词时间按比例校正（{new - old:+.2f}s）'
                elif keep_audio:
                    probe.unlink()
                    sys.exit(f'P{pid} 重新合成的语音时长与现有视频不同，'
                             '逐词时间对不上，只能整讲重做视频')
                else:
                    probe.replace(mp3)
                    mark = ' 新'
            probe.unlink(missing_ok=True)
            wordfile.write_text(json.dumps(words, ensure_ascii=False), encoding='utf-8')
        else:
            words = json.loads(wordfile.read_text(encoding='utf-8'))
        d = duration(mp3)
        meta.append(dict(page=s['page'], title=s['title'], chars=len(s['text']),
                         speech=d, clip=HEAD + d + TAIL, audio=str(mp3),
                         text=s['text'], words=words))
        print('P%s %-28s %4d字  语音%6.1fs  片段%6.1fs%s'
              % (pid, s['title'][:28], len(s['text']), d, HEAD + d + TAIL, mark))
    return meta


# ---------------------------------------------------------------- 画面
def export_frames(pptx, outdir):
    """从当前 pptx 现导逐页 PNG；pptx 没变就复用。"""
    outdir.mkdir(parents=True, exist_ok=True)
    stamp = outdir / 'source.sha256'
    digest = pptx_digest(pptx)
    pngs = sorted(outdir.glob('slide-*.png'))
    if stamp.exists() and stamp.read_text().strip() == digest and pngs:
        print('画面：复用已导出的 %d 页（课件未变）' % len(pngs))
        return digest, len(pngs)
    shutil.rmtree(outdir, ignore_errors=True)
    outdir.mkdir(parents=True, exist_ok=True)
    print('画面：从当前课件导出中 …')
    run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', outdir, pptx])
    pdfs = list(outdir.glob('*.pdf'))
    if not pdfs:
        sys.exit('LibreOffice 转换失败，导不出画面')
    run(['pdftoppm', '-r', '144', '-png', pdfs[0], outdir / 'slide'])
    stamp.write_text(digest)
    n = len(list(outdir.glob('slide-*.png')))
    print('画面：导出 %d 页，来源摘要 %s' % (n, digest[:12]))
    return digest, n


# ---------------------------------------------------------------- 合成
def extract_gifs(pptx, outdir):
    """找出课件里的动态 GIF，返回 {页号: [(文件, x, y, w, h), …]}，坐标按 1920×1080。

    画面走 PDF 导出，GIF 只剩第一帧；位置直接从课件里读，不另写一份配置，
    课件挪了图，视频自动跟着挪。
    """
    from pptx import Presentation
    prs = Presentation(str(pptx))
    scale = min(1920 / prs.slide_width, 1080 / prs.slide_height)
    ox = (1920 - prs.slide_width * scale) / 2
    oy = (1080 - prs.slide_height * scale) / 2
    shutil.rmtree(outdir, ignore_errors=True)
    found = {}
    for no, slide in enumerate(prs.slides, start=1):
        for shape in slide.shapes:
            if shape.shape_type != 13 or shape.image.ext != 'gif':
                continue
            blob = shape.image.blob
            if blob.count(b'\x21\xf9\x04') < 2:      # 图形控制块不足两个 = 静态图
                continue
            outdir.mkdir(parents=True, exist_ok=True)
            items = found.setdefault(no, [])
            gif = outdir / f'g-{no:02d}-{len(items)}.gif'
            gif.write_bytes(blob)
            items.append((gif, round(ox + shape.left * scale), round(oy + shape.top * scale),
                          round(shape.width * scale), round(shape.height * scale)))
    return found


def build_clips(meta, frames, clips, gifs=None):
    clips.mkdir(parents=True, exist_ok=True)
    paths = []
    for m in meta:
        pid = '%02d' % m['page']
        clip = clips / f'c-{pid}.mp4'
        inputs, video, last = [], '', 'v'
        for i, (gif, x, y, w, h) in enumerate((gifs or {}).get(m['page'], [])):
            inputs += ['-ignore_loop', '0', '-i', gif]
            video += (f';[{i + 2}:v]fps=30,scale={w}:{h}:flags=lanczos,setsar=1[g{i}]'
                      f';[{last}][g{i}]overlay={x}:{y}[v{i}]')
            last = f'v{i}'
        run(['ffmpeg', '-y', '-loop', '1', '-framerate', '30',
             '-i', frames / f'slide-{pid}.png', '-i', m['audio'], *inputs,
             '-filter_complex',
             '[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,'
             f'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color={BG},setsar=1[v];'
             '[1:a]adelay=%d|%d,apad=whole_dur=%.3f,aresample=48000[a]'
             % (int(HEAD * 1000), int(HEAD * 1000), m['clip']) + video,
             '-map', f'[{last}]', '-map', '[a]', '-t', '%.3f' % m['clip'],
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '23',
             '-pix_fmt', 'yuv420p',
             '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '128k',
             '-movflags', '+faststart', clip])
        paths.append(clip)
        print('clip', pid, 'ok')
    return paths


def concat(paths, out):
    lst = WORK / 'concat.txt'
    lst.write_text('\n'.join("file '%s'" % p for p in paths) + '\n',
                   encoding='utf-8')
    # 响度归一化并进这一步：TTS 原始输出偏轻，教室放映听不清。
    # 手工补做的步骤不可复现，重录一次就丢 —— 必须写在脚本里。
    run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', lst,
         '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0',
         '-pix_fmt', 'yuv420p', '-r', '30', '-fps_mode', 'cfr', '-crf', '23',
         '-video_track_timescale', '90000',
         '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
         '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '128k',
         '-movflags', '+faststart', out])


def make_preview(src, dst):
    """从成品转一份 720p 单声道的轻量版。

    成品一周约 40MB，很多渠道（邮件、聊天工具、上传表单）传不动。
    做成脚本里的一档而不是临时敲一行 ffmpeg：临时命令不可复现，
    下次想再要一份就得凭记忆重敲，参数一定会漂。
    画质档位有意选得保守 —— 它只用来看清讲了什么，正式放映用成品。
    """
    dst.parent.mkdir(parents=True, exist_ok=True)
    run(['ffmpeg', '-y', '-i', src,
         '-vf', 'scale=1280:720:flags=lanczos',
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '28',
         '-pix_fmt', 'yuv420p', '-r', '30', '-fps_mode', 'cfr',
         '-c:a', 'aac', '-ar', '44100', '-ac', '1', '-b:a', '64k',
         '-movflags', '+faststart', dst])


# ---------------------------------------------------------------- 产出
CUE_MAX = 24      # 一条字幕最多约 24 个汉字宽（拉丁字符算半个）
CUE_MIN = 7       # 比这还短的片段，同一句里能并就并
SENT_END = '。！？；'
CLAUSE_END = '，：、'


def width(s):
    return sum(1 if ord(c) > 0x2e7f else 0.5 for c in s)


def split_cues(text, word_starts):
    """把一页讲稿切成字幕条，返回 [(起, 止), …]，是 text 的字符区间。

    先按句末标点断句；太长的句子在逗号、顿号处断；还太长就在离中点最近的词边界断。
    word_starts 是每个词在 text 里的起点，保证不会把一个词劈开。
    """
    def pieces(a, b, marks):
        out, s = [], a
        for i in range(a, b):
            if text[i] in marks and (i + 1 == b or text[i + 1] not in marks + '”’）」'):
                out.append((s, i + 1))
                s = i + 1
        if s < b:
            out.append((s, b))
        return out

    def halve(a, b):
        if width(text[a:b]) <= CUE_MAX:
            return [(a, b)]
        mid = (a + b) / 2
        cuts = [w for w in word_starts if a < w < b]
        if not cuts:
            return [(a, b)]
        c = min(cuts, key=lambda w: abs(w - mid))
        return halve(a, c) + halve(c, b)

    cues = []
    for a, b in pieces(0, len(text), SENT_END):
        if width(text[a:b]) <= CUE_MAX:
            cues.append((a, b))
            continue
        line = []
        for c, d in pieces(a, b, CLAUSE_END):
            if line and width(text[line[-1][0]:d]) <= CUE_MAX and (
                    d - c < CUE_MIN or line[-1][1] - line[-1][0] < CUE_MIN):
                line[-1] = (line[-1][0], d)
            else:
                line.append((c, d))
        for c, d in line:
            cues += halve(c, d)
    return cues


def page_cues(m):
    """一页的字幕：[(起秒, 止秒, 文字), …]，时间从这一页的语音开头算起。"""
    text = m['text']
    # 讲稿与送进 TTS 的文本差几个符号（见 TTS_REPLACE），逐字建立位置对应
    spoken_at = [len(norm_for_tts(text[:i])) for i in range(len(text) + 1)]
    spoken, pos, words, chars = norm_for_tts(text), 0, [], []
    for t0, t1, w in m['words']:
        i = spoken.find(w, pos)
        if i < 0:
            sys.exit(f'P{m["page"]} 的词「{w}」在讲稿里找不到，字幕无法对齐')
        words.append(i)
        pos = i + len(w)
        # 时间摊到每个字上：TTS 偶尔把跨标点的一串当成一个词（如「y：x 等于 y」），
        # 按词取时间的话，夹在里面的短句会整条丢掉
        step = (t1 - t0) / len(w)
        chars += [(i + k, t0 + k * step, t0 + (k + 1) * step)
                  for k, c in enumerate(w) if bare(c)]
    back = {}
    for i, s in enumerate(spoken_at):
        back.setdefault(s, i)
    starts = [back[i] for i in words if i in back]
    out = []
    for a, b in split_cues(text, starts):
        show = text[a:b].strip().rstrip('，。；、：')
        if not bare(show):                           # 只有标点，没有念出来的内容
            continue
        hit = [c for c in chars if spoken_at[a] <= c[0] < spoken_at[b]]
        if not hit:
            sys.exit(f'P{m["page"]} 的「{show}」没有对应的语音时间，字幕无法对齐')
        out.append([hit[0][1], hit[-1][2], show])
    for cur, nxt in zip(out, out[1:]):               # 停顿短就接到下一条，免得闪
        cur[1] = nxt[0] if nxt[0] - cur[1] < 0.8 else cur[1] + 0.3
    if out:
        out[-1][1] += 0.3
    return out


def write_srt(meta, path, real_total):
    """逐句字幕。real_total 是成片实际时长：每页片段要凑整帧，
    几十页拼起来会比理论值长零点几秒，按比例摊回去。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    k = real_total / sum(m['clip'] for m in meta)
    lines, t, n = [], 0.0, 0
    for m in meta:
        for a, b, show in page_cues(m):
            n += 1
            lines.append('%d\n%s --> %s\n%s\n'
                         % (n, srt_ts((t + HEAD + a) * k), srt_ts((t + HEAD + b) * k), show))
        t += m['clip']
    path.write_text('\n'.join(lines), encoding='utf-8')
    return n


def srt_text(path):
    """字幕里的全部文字，去掉标点和空白，用来和讲稿比对。"""
    body = [ln for block in path.read_text(encoding='utf-8').split('\n\n')
            for ln in block.strip().split('\n')[2:]]
    return bare(''.join(body))


def bare(s):
    return re.sub(r'[\W_]', '', s)


def write_timeline(meta, path, pptx_sha, script_sha, total):
    path.parent.mkdir(parents=True, exist_ok=True)
    t, rows = 0.0, []
    for m in meta:
        rows.append(dict(page=m['page'], title=m['title'], start=fmt(t),
                         end=fmt(t + m['clip']), seconds=round(m['clip'], 1),
                         chars=m['chars']))
        t += m['clip']
    path.write_text(json.dumps(
        dict(voice=VOICE, rate=RATE, total=fmt(total),
             source_pptx_sha256=pptx_sha, source_script_sha256=script_sha,
             sections=rows), ensure_ascii=False, indent=2), encoding='utf-8')


TIMETABLE_HEAD = '## 附：时间控制表'


def narration_body(path):
    """讲稿里**手写的那一半**（时间控制表之前，且不含表前的那条分隔线）。

    ⚠️ 必须归一化到「可重复」的形状，否则 write_timetable 每写一次，
    文末的分隔线就多一条、摘要就变一次 —— 视频从此永远显示「过期」，
    而实际上一个字都没改。第一次跑就踩了这个坑。
    """
    body = io.open(path, encoding='utf-8').read().split(TIMETABLE_HEAD)[0]
    return re.sub(r'\n+-{3,}\s*$', '', body.rstrip()).rstrip()


def write_timetable(script_path, meta, total):
    """把实测时长写回讲稿文末。手写的是词，机器写的是秒。"""
    head = narration_body(script_path)
    rows = ['%s\n' % TIMETABLE_HEAD,
            '<!-- 由 make_video.py 按实测时长自动生成，不要手改 -->\n',
            '语音 `%s`，语速 `%s`，合计 **%s**（%d 页，共 %d 字）。\n'
            % (VOICE, RATE, fmt(total), len(meta), sum(m['chars'] for m in meta)),
            '| 页 | 标题 | 起 | 止 | 时长 | 字数 |',
            '| ---: | --- | ---: | ---: | ---: | ---: |']
    t = 0.0
    for m in meta:
        rows.append('| %d | %s | %s | %s | %.1fs | %d |'
                    % (m['page'], m['title'], fmt(t), fmt(t + m['clip']),
                       m['clip'], m['chars']))
        t += m['clip']
    io.open(script_path, 'w', encoding='utf-8').write(
        head + '\n\n---\n\n' + '\n'.join(rows) + '\n')


# ---------------------------------------------------------------- --check
def check(week, pptx, script, mp4, timeline, key=None):
    """校验时间轴记录的来源摘要是否仍等于当前的课件与讲稿。

    成品 mp4 不入库（一周约 40MB），所以它缺席**不判红**，只提示可重建 ——
    和 tools/pdfref.py 缺少扫描件时的做法一致。判红的是「时间轴与来源对不上」：
    那说明课件或讲稿改过而视频没重建，此时哪怕 mp4 在，它也是旧的。
    """
    problems, hints = [], []
    for label, path in (('课件', pptx), ('讲稿', script), ('时间轴', timeline)):
        if not path.exists():
            problems.append(f'{label}不存在：{path.name}')
    if problems:
        return problems, hints
    tl = json.loads(timeline.read_text(encoding='utf-8'))
    if tl.get('source_pptx_sha256') != pptx_digest(pptx):
        problems.append(f'{week}视频过期：课件改过而视频没重建')
    if tl.get('source_script_sha256') != script_digest(script):
        problems.append(f'{week}视频过期：讲稿改过而视频没重建')
    pages_in_script = len(SECTION.findall(
        script.read_text(encoding='utf-8').split(TIMETABLE_HEAD)[0]))
    if len(tl.get('sections', [])) != pages_in_script:
        problems.append(f'{week}时间轴 {len(tl.get("sections", []))} 页，'
                        f'讲稿 {pages_in_script} 页 —— 对不上')
    srt = timeline.with_name(timeline.name.replace('.timeline.json', '.srt'))
    if not srt.exists():
        problems.append(f'{week}字幕不存在：{srt.name}')
    elif not problems:
        want = bare(''.join(s['text'] for s in parse_narration(script, pages_in_script)))
        if srt_text(srt) != want:
            problems.append(f'{week}字幕与讲稿文字不一致：'
                            f'`python3 make_video.py {key or week} --srt` 可重做')
    if not mp4.exists():
        hints.append(f'{week}成品视频不在本地（按设计不入库）：'
                     f'`python3 make_video.py {key or week}` 可重建')
    return problems, hints


def script_digest(path):
    """只对讲稿的**朗读部分**取摘要 —— 文末的时间控制表是这份脚本自己写回去的，
    把它算进来，视频就会永远显示「过期」。"""
    return hashlib.sha256(narration_body(path).encode('utf-8')).hexdigest()


# ---------------------------------------------------------------- 入口
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('week', help='周次，如 01；或附加课件键，如 nov')
    ap.add_argument('--audio-only', action='store_true', help='只跑 TTS 看总时长')
    ap.add_argument('--check', action='store_true', help='只校验产物是否最新')
    ap.add_argument('--preview', action='store_true',
                    help='从成品转一份 720p 轻量版，便于传阅')
    ap.add_argument('--srt', action='store_true',
                    help='只重做逐句字幕，不动视频')
    args = ap.parse_args()

    ch = args.week.zfill(2)
    extra = getattr(build_all, 'EXTRA_DECKS', {})
    if ch in build_all.WEEKS:
        stem, tag, label = build_all.WEEKS[ch], f'w{ch}', f'第{ch}周'
    elif args.week in extra:                 # 附加课件，如 nov（11 月月考讲评）
        ch = args.week
        stem, tag, label = extra[ch][0], ch, extra[ch][0]
    elif args.week in getattr(build_all, 'STATIC_DECKS', {}):   # 手工课件，如 talk
        ch = args.week
        stem = build_all.STATIC_DECKS[ch]
        tag, label = ch, stem
    else:
        keys = list(extra) + list(getattr(build_all, 'STATIC_DECKS', {}))
        sys.exit(f'未知周次：{args.week}（附加课件可用：{"、".join(keys)}）')
    pptx = HERE / (stem + '.pptx')
    script = HERE / 'content' / f'{tag}_narration.md'
    mp4 = HERE / (stem + '.mp4')
    srt = HERE / 'video' / f'{tag}.srt'
    timeline = HERE / 'video' / f'{tag}.timeline.json'

    if args.preview:
        if not mp4.exists():
            sys.exit(f'成品不存在：{mp4.name}。先跑 python3 make_video.py {ch}')
        preview = HERE / 'video' / f'{tag}-preview.mp4'
        make_preview(mp4, preview)
        print('输出：%s　%.1f MB（成品 %.1f MB）'
              % (preview.name, preview.stat().st_size / 1e6,
                 mp4.stat().st_size / 1e6))
        return 0

    if args.check:
        problems, hints = check(label, pptx, script, mp4, timeline, ch)
        for p in problems:
            print('❌', p)
        for h in hints:
            print('·', h)
        if not problems:
            tl = json.loads(timeline.read_text(encoding='utf-8'))
            print('✅ %s视频与课件、讲稿同版：%d 页，总时长 %s'
                  % (label, len(tl['sections']), tl['total']))
        return 1 if problems else 0

    if not pptx.exists():
        sys.exit(f'课件不存在：{pptx}。先跑 python3 build_all.py {ch}')
    if not script.exists():
        sys.exit(f'讲稿不存在：{script}')

    from pptx import Presentation
    pages = len(Presentation(str(pptx)).slides)
    sections = parse_narration(script, pages)

    global WORK
    WORK = WORK / f'{tag}'
    if args.srt:
        # 字幕要贴在已有的视频上：讲稿、每页时长都必须和时间轴记的一致
        if not timeline.exists():
            sys.exit(f'时间轴不存在：{timeline.name}。先合成视频')
        tl = json.loads(timeline.read_text(encoding='utf-8'))
        if tl.get('source_script_sha256') != script_digest(script):
            sys.exit(f'{label}讲稿改过而视频没重建，不能只做字幕')
        meta = synth(sections, WORK / 'audio', keep_audio=True)
        for m, s in zip(meta, tl['sections']):
            if abs(m['clip'] - s['seconds']) > 0.1:
                sys.exit(f'P{m["page"]} 语音 {m["clip"]:.2f}s，视频里是 {s["seconds"]}s，'
                         '对不上，只能整讲重做视频')
        video = mp4 if mp4.exists() else HERE / 'video' / f'{tag}-preview.mp4'
        n = write_srt(meta, srt, duration(video))
        print(f'\n输出：{srt.name}　{n} 条')
        return 0

    meta = synth(sections, WORK / 'audio')
    total = sum(m['clip'] for m in meta)
    print('\n合计 %s（%.1f 秒），%d 页，共 %d 字，voice=%s rate=%s'
          % (fmt(total), total, len(meta), sum(m['chars'] for m in meta),
             VOICE, RATE))
    if args.audio_only:
        return 0

    pptx_sha, nframes = export_frames(pptx, WORK / 'frames')
    if nframes != pages:
        sys.exit(f'导出 {nframes} 张画面，课件 {pages} 页 —— 对不上')

    build_clips(meta, WORK / 'frames', WORK / 'clips',
                extract_gifs(pptx, WORK / 'gifs'))
    concat([WORK / 'clips' / ('c-%02d.mp4' % m['page']) for m in meta], mp4)

    write_srt(meta, srt, duration(mp4))
    write_timeline(meta, timeline, pptx_sha, script_digest(script), total)
    write_timetable(script, meta, total)
    size = mp4.stat().st_size / 1e6
    print('\n输出：%s　总时长 %s　%.1f MB' % (mp4.name, fmt(total), size))
    return 0


if __name__ == '__main__':
    sys.exit(main())
