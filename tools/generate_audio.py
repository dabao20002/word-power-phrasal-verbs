"""
Word Power 動詞片語與例句 MP3 音檔產生腳本
使用 Microsoft Edge Neural TTS (en-US-AriaNeural) 為全部 17 個 Particles
的片語與英文例句產生高音質 MP3 檔，支援斷點續傳（略過已存在的有效音檔）。

用法：
  python tools/generate_audio.py          # 產生全部缺少的 MP3
  python tools/generate_audio.py --limit 2 # 僅測試產生前 2 個
"""

import argparse
import asyncio
import pathlib
import re
import sys
import time
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / 'data'
AUDIO_DIR = ROOT / 'audio'

PARTICLES = [
    'out', 'in', 'into', 'up', 'down', 'off', 'away', 'on', 'over',
    'under', 'back', 'about', 'around', 'across', 'through', 'by', 'along'
]

VOICE = 'en-US-AriaNeural'
PHRASE_RATE = '-8%'   # 片語略慢清晰易跟讀
EXAMPLE_RATE = '-3%'  # 例句自然偏清晰語速


def slugify(phrase: str) -> str:
    return re.sub(r'[^a-z0-9]+', '-', phrase.strip().lower()).strip('-')


def parse_particle_file(particle: str):
    fp = DATA_DIR / f'{particle}.js'
    text = fp.read_text(encoding='utf-8')

    # 以每個 item 區塊解析 phrase 與對應的 meanings/example
    item_blocks = re.split(r"(?=\{\s*verb:\s*')", text)
    tasks = []
    for block in item_blocks[1:]:
        pm = re.search(r"phrase:\s*'([^']+)'", block)
        if not pm:
            continue
        phrase = pm.group(1)
        slug = slugify(phrase)
        out_dir = AUDIO_DIR / particle

        tasks.append({
            'particle': particle,
            'text': phrase,
            'rate': PHRASE_RATE,
            'path': out_dir / f'{slug}.mp3',
        })

        examples = re.findall(r"example:\s*'([^']+)'", block)
        for idx, ex in enumerate(examples, start=1):
            tasks.append({
                'particle': particle,
                'text': ex,
                'rate': EXAMPLE_RATE,
                'path': out_dir / f'{slug}-ex{idx}.mp3',
            })
    return tasks


async def synthesize_one(task, sem: asyncio.Semaphore, retries: int = 4):
    path: pathlib.Path = task['path']
    if path.exists() and path.stat().st_size > 512:
        return 'skipped'

    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix('.tmp.mp3')

    for attempt in range(1, retries + 1):
        try:
            async with sem:
                comm = edge_tts.Communicate(task['text'], VOICE, rate=task['rate'])
                await comm.save(str(tmp_path))
            if tmp_path.exists() and tmp_path.stat().st_size > 512:
                tmp_path.replace(path)
                return 'created'
            raise RuntimeError('Generated MP3 too small or missing')
        except Exception as exc:
            if tmp_path.exists():
                try:
                    tmp_path.unlink()
                except OSError:
                    pass
            if attempt == retries:
                return f'failed: {path.name} ({exc})'
            await asyncio.sleep(0.8 * attempt)


async def main_async(limit: int, concurrency: int):
    all_tasks = []
    for p in PARTICLES:
        all_tasks.extend(parse_particle_file(p))

    if limit > 0:
        all_tasks = all_tasks[:limit]

    total = len(all_tasks)
    print(f'Total audio targets: {total} (concurrency={concurrency}, voice={VOICE})', flush=True)

    sem = asyncio.Semaphore(concurrency)
    start = time.time()
    created = 0
    skipped = 0
    failed = []

    batch_size = 60
    for i in range(0, total, batch_size):
        batch = all_tasks[i:i + batch_size]
        results = await asyncio.gather(*(synthesize_one(t, sem) for t in batch))
        for res in results:
            if res == 'created':
                created += 1
            elif res == 'skipped':
                skipped += 1
            else:
                failed.append(res)
        done = min(i + batch_size, total)
        elapsed = time.time() - start
        print(f'Progress: {done}/{total} (created={created}, skipped={skipped}, failed={len(failed)}, {elapsed:.1f}s)', flush=True)

    print(f'Finished in {time.time() - start:.1f}s: created={created}, skipped={skipped}, failed={len(failed)}', flush=True)
    if failed:
        print('Failed items:', failed[:20], flush=True)
        sys.exit(1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--limit', type=int, default=0, help='Limit number of files for testing')
    parser.add_argument('--concurrency', type=int, default=12, help='Concurrent TTS requests')
    args = parser.parse_args()
    asyncio.run(main_async(args.limit, args.concurrency))


if __name__ == '__main__':
    main()
