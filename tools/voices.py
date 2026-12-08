"""WARNING: the audio in audio/ now comes from ElevenLabs (model eleven_v4, free plan, Dec 8, 2026).
Narrator: "Christopher - Midnight Radio Host". News headlines 0 to 5: Walter, Madison Ray, Connery, Mira,
Newscaster Steve, Jay. Scenario cards 0 to 2: Mattstead Anchor, Christopher, Madison Ray. Running this script overwrites it with
Microsoft Edge voices. After a wording change, re-record the changed lines on ElevenLabs instead.

Record every spoken line as audio/<key>.mp3 with a neural voice (Microsoft Edge TTS, free).
Run again after you change words in src/words.js:
    ~/.local/py/bin/python tools/voices.py
One voice for every line, with broadcast studio processing:
    ~/.local/py/bin/python tools/voices.py --voice en-US-SteffanNeural --rate +5% --broadcast
"""
import argparse, asyncio, json, pathlib, subprocess
import edge_tts

ARGS = argparse.ArgumentParser()
ARGS.add_argument("--voice", help="one Edge voice that reads every line")
ARGS.add_argument("--rate", default="+5%")
ARGS.add_argument("--pitch", default="+0Hz")
ARGS.add_argument("--broadcast", action="store_true", help="add newsroom EQ, compression and loudness")
ARGS = ARGS.parse_args()
# High-pass, less mud, more presence, de-ess, compress, a little room, then level to -16 LUFS.
CHAIN = ("highpass=f=85,equalizer=f=220:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=3,highshelf=f=9000:g=2,"
         "deesser=i=0.35,acompressor=threshold=-20dB:ratio=4:attack=4:release=90:makeup=4,"
         "aecho=0.9:0.18:14|27:0.10|0.06,loudnorm=I=-16:TP=-1.5:LRA=7,alimiter=limit=-1dB:level=disabled")

# Cast on ElevenLabs (2026-12-08): narrator "Nathaniel - Deep, Meditative and Mellow" (pFQStpMdprGFILRDrWR2), no pitch change. Five headlines, in order: Madison Ray, Connery, Newscaster Steve, Mattstead, Jay. News and crisis clips are levelled to -17 LUFS (ffmpeg volume + limiter) so no anchor is quieter.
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
        if ARGS.voice:
            v, r, pt = ARGS.voice, ARGS.rate, ARGS.pitch
        out = ROOT / "audio" / f"{key}.mp3"
        await edge_tts.Communicate(text, v, rate=r, pitch=pt).save(str(out))
        if ARGS.broadcast:
            raw = out.with_suffix(".raw.mp3")
            out.rename(raw)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", CHAIN, "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", str(out)], check=True)
            raw.unlink()
        print("ok", key)

asyncio.run(main())
