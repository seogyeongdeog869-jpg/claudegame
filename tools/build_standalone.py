#!/usr/bin/env python3
"""
Bundle ETHERGARD into ONE self-contained .html file:
all JS inlined, all images/audio embedded as base64 data URIs.
Double-click the result to play — no server needed.

Audio is transcoded WAV -> OGG Vorbis (needs `pip install soundfile`) so the
single file stays small (~3 MB instead of ~32 MB). If soundfile is missing it
falls back to raw WAV. OGG plays in Chrome / Firefox / Edge / Safari 15+.
"""
import os, base64

ROOT = os.path.join(os.path.dirname(__file__), "..")
IMG = os.path.join(ROOT, "assets", "img")
AUD = os.path.join(ROOT, "assets", "audio")
JS_ORDER = ["core", "data", "sprites", "world", "entities", "ui", "game"]
OUT = os.path.join(ROOT, "ethergard.html")

def datauri_bytes(data, mime):
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")

def datauri(path, mime):
    with open(path, "rb") as f:
        return datauri_bytes(f.read(), mime)

# ---- embed images ----
emb_img = {}
for fn in sorted(os.listdir(IMG)):
    if fn.endswith(".png"):
        emb_img[fn[:-4]] = datauri(os.path.join(IMG, fn), "image/png")

# ---- embed audio (transcode WAV -> OGG Vorbis to shrink the file) ----
emb_aud = {}
try:
    import soundfile as sf, io
    for fn in sorted(os.listdir(AUD)):
        if not fn.endswith(".wav"):
            continue
        data, sr = sf.read(os.path.join(AUD, fn))
        buf = io.BytesIO()
        sf.write(buf, data, sr, format="OGG", subtype="VORBIS")
        emb_aud[fn[:-4]] = datauri_bytes(buf.getvalue(), "audio/ogg")
    print("  audio: transcoded to OGG Vorbis")
except Exception as e:
    print(f"  audio: soundfile unavailable ({e}); embedding raw WAV")
    for fn in sorted(os.listdir(AUD)):
        if fn.endswith(".wav"):
            emb_aud[fn[:-4]] = datauri(os.path.join(AUD, fn), "audio/wav")

def js_obj(d):
    return "{" + ",".join(f'"{k}":"{v}"' for k, v in d.items()) + "}"

# ---- read + patch JS ----
js = []
for name in JS_ORDER:
    with open(os.path.join(ROOT, "game", name + ".js"), encoding="utf-8") as f:
        js.append("/* ===== " + name + ".js ===== */\n" + f.read())
code = "\n".join(js)

# route asset loading at the embedded data URIs
code = code.replace("`${base}${n}.wav`", "EMB_AUD[n]")
code = code.replace("`${base}${name}.wav`", "EMB_AUD[name]")
code = code.replace(
    "await Assets.loadImages(Object.fromEntries(Object.entries(IMG_LIST).map(([k, v]) => [k, IMG_BASE + v + '.png'])));",
    "await Assets.loadImages(EMB_IMG);")

assert "EMB_AUD[n]" in code and "EMB_AUD[name]" in code and "Assets.loadImages(EMB_IMG)" in code, "patch failed"

head = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
<title>ETHERGARD — 잊혀진 왕국</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230d0a18'/%3E%3Cpath d='M16 4 L19 20 L16 24 L13 20 Z' fill='%23e6ecf5'/%3E%3Crect x='11' y='20' width='10' height='3' fill='%23c8a24a'/%3E%3C/svg%3E">
<style>
  html,body{{margin:0;padding:0;height:100%;background:#05040a;overflow:hidden;
    font-family:-apple-system,"Segoe UI",system-ui,sans-serif;color:#fff;
    user-select:none;-webkit-user-select:none;touch-action:none;}}
  #stage{{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;
    background:radial-gradient(circle at 50% 35%,#171528 0%,#08060f 60%,#04030a 100%);}}
  #game{{display:block;width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh;
    background:#05040a;box-shadow:0 0 100px rgba(90,50,160,0.35),0 0 0 1px rgba(200,162,74,0.15);
    image-rendering:auto;cursor:crosshair;}}
</style>
</head>
<body>
  <div id="stage"><canvas id="game" width="1280" height="720"></canvas></div>
<script>
window.EMB_IMG = {js_obj(emb_img)};
window.EMB_AUD = {js_obj(emb_aud)};
</script>
<script>
{code}
</script>
</body>
</html>
"""

with open(OUT, "w", encoding="utf-8") as f:
    f.write(head)
print(f"wrote {OUT}  {os.path.getsize(OUT)/1e6:.1f} MB  "
      f"({len(emb_img)} images, {len(emb_aud)} audio)")
