"""从 script.json 合成配音。改了文案后重跑本脚本即可，不用改游戏代码。

用法（在 handwashing-voice 目录下）:
    ..\\.ttsenv\\Scripts\\python.exe build_voice.py
需要 edge-tts 与 mutagen；语音与语速在 script.json 的 voice 字段里改。
"""
import asyncio, json, sys
from pathlib import Path

import edge_tts
from mutagen.mp3 import MP3

HERE = Path(__file__).resolve().parent
OUT = HERE / "audio"
PROXY = __import__("os").environ.get("HTTPS_PROXY") or __import__("os").environ.get("HTTP_PROXY")


async def synth(text, path, voice, rate, pitch):
    kwargs = {"voice": voice, "rate": rate, "pitch": pitch}
    if PROXY:
        kwargs["proxy"] = PROXY
    await edge_tts.Communicate(text, **kwargs).save(str(path))


def main():
    config = json.loads((HERE / "script.json").read_text(encoding="utf-8"))
    v = config["voice"]
    OUT.mkdir(exist_ok=True)
    manifest = {}
    for line in config["lines"]:
        target = OUT / f"{line['key']}.mp3"
        asyncio.run(synth(line["text"], target, v["name"], v["rate"], v["pitch"]))
        seconds = round(MP3(target).info.length, 2)
        manifest[line["key"]] = {"file": f"audio/{line['key']}.mp3", "text": line["text"], "seconds": seconds}
        print(f"{line['key']:<18} {seconds:>5.2f}s  {target.stat().st_size:>6}B")
    (HERE / "audio-manifest.json").write_text(
        json.dumps({"voice": v, "clips": manifest}, ensure_ascii=False, indent=1), encoding="utf-8"
    )
    total = sum(m["seconds"] for m in manifest.values())
    print(f"\n共 {len(manifest)} 条，合计 {total:.1f} 秒，平均 {total / len(manifest):.1f} 秒/条")


if __name__ == "__main__":
    sys.exit(main())
