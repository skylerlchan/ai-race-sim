"""Record every spoken line as audio/<key>.mp3 with a neural voice (Microsoft Edge TTS, free).
Run again after you change words in src/words.js:
    ~/.local/py/bin/python tools/voices.py
"""
import asyncio, json, pathlib, subprocess
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE, RATE, PITCH = "en-US-ChristopherNeural", "-8%", "-6Hz"  # the narrator
ANCHORS = [("en-US-AriaNeural", "+8%", "+0Hz"), ("en-US-GuyNeural", "+8%", "-2Hz")]  # two news anchors, alternating

DUMP = """
import { WORDS as W } from './src/words.js';
const out = { welcome: W.welcome, question: W.subtitle };
W.news.forEach((n, i) => { out['news-' + i] = n.head + '.'; });
W.crisis.forEach((c, i) => { out['crisis-' + i] = c.head + '.'; });
for (const [k, t] of Object.entries(W.crises)) out['event-' + k] = t + '.';
for (const [k, d] of Object.entries(W.dilemmas)) out['dilemma-' + k] = d.title + '.';
for (const [k, e] of Object.entries(W.endings)) out['ending-' + k] = e.head + '. ' + e.body;
console.log(JSON.stringify(out));
"""

async def main():
    lines = json.loads(subprocess.run(["node", "--input-type=module", "-e", DUMP], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    (ROOT / "audio").mkdir(exist_ok=True)
    for key, text in lines.items():
        if "[" in text:  # a blank the author has not filled yet
            continue
        anchor = key.startswith("news-") or key.startswith("crisis-")
        v, r, pt = ANCHORS[int(key.split("-")[1]) % 2] if anchor else (VOICE, RATE, PITCH)
        await edge_tts.Communicate(text, v, rate=r, pitch=pt).save(str(ROOT / "audio" / f"{key}.mp3"))
        print("ok", key)

asyncio.run(main())
