#!/usr/bin/env python3
"""RIFTLINE -- regenerate every procedural sound effect and music track.

    python Tools/audio/gen_audio.py                 # everything (SFX WAVs + music OGGs + manifest)
    python Tools/audio/gen_audio.py --only "wpn_*"  # subset (comma separated globs); manifest still covers all files
    python Tools/audio/gen_audio.py --no-music      # skip the (slowest) music renders

Requires numpy, scipy, soundfile (libsndfile with Vorbis); tested with Python 3.11, numpy 1.26, scipy 1.17,
soundfile 0.14 / libsndfile 1.2.2 (~1 min single-threaded).  Fully deterministic: every sound draws its
randomness from a generator seeded by its own name, so renders are byte-identical run to run (Ogg stream
serials are pinned too) and a subset render produces the same files as a full render.
"""
from __future__ import annotations

import argparse
import fnmatch
import sys
import time
import zlib
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True  # keep Tools/audio free of __pycache__

import dsp  # noqa: E402
from registry import REG, Spec  # noqa: E402

# generator modules (importing registers their sounds, in manifest order)
import sfx_weapons  # noqa: E402,F401
import sfx_impacts  # noqa: E402,F401
import sfx_feedback  # noqa: E402,F401
import sfx_movement  # noqa: E402,F401
import sfx_abilities  # noqa: E402,F401
import sfx_spike  # noqa: E402,F401
import sfx_ui  # noqa: E402,F401
import sfx_ambience  # noqa: E402,F401
import music  # noqa: E402,F401

ROOT = HERE.parents[1]
AUDIO = ROOT / "RIFTLINE" / "Assets" / "_Project" / "Audio" / "Resources" / "Audio"
SFX_DIR = AUDIO / "SFX"
MUS_DIR = AUDIO / "Music"
MANIFEST = HERE / "manifest.md"

SFX_PEAK_DB = -1.0
LOOP_PEAK_DB = -3.0
MUSIC_PEAK_DB = -1.5   # a little extra headroom for Vorbis overshoot
TRIM_DB = -66.0

# Loudness hierarchy (guns loudest, UI moderate, footsteps quiet): one-shots are peak-normalized to -1 dBFS,
# then turned down only if their 100 ms K-weighted loudness (LK100) exceeds their family cap.  Main guns
# land around -8..-10 LK100, so nothing else may be louder than them.
LOUD_CAPS = [            # (glob, max LK100 in LUFS-like units); first match wins
    ("wpn_*_fire", None),  # the reference: main guns land around -8 .. -10
    ("wpn_fire_distant", None),
    ("foot_concrete_*", -20.5),   # quiet but crisp; also evens out the variation sets
    ("foot_metal_*", -20.5),
    ("foot_land", -16.0),
    ("ui_hover", -20.0),   # UI: hover < click/tick < small blips < stingers (all below the guns)
    ("ui_click", -16.0),
    ("ui_tick", -16.0),
    ("ui_back", -13.0),
    ("ui_buy", -13.0),
    ("ui_deny", -13.0),
    ("ui_ping", -13.0),
    ("ui_hitmarker", -13.0),
    ("ui_kill_1", -12.5),  # kill confirms keep a loudness escalation 1 -> 5
    ("ui_kill_2", -12.0),
    ("ui_kill_3", -11.5),
    ("ui_kill_4", -11.0),
    ("ui_kill_5", -10.5),
    ("ui_ace", -10.0),
    ("ui_*", -11.0),       # other stingers: moderate, just under the guns
    ("*", -8.5),           # abilities / impacts / foley / spike: never louder than the loudest gun
]


def loud_cap(name: str):
    for pat, cap in LOUD_CAPS:
        if fnmatch.fnmatch(name, pat):
            return cap
    return None


def out_path(spec: Spec) -> Path:
    return (MUS_DIR / f"{spec.name}.ogg") if spec.kind == "music" else (SFX_DIR / f"{spec.name}.wav")


def trim_tail(x, rel_db: float) -> np.ndarray:
    a = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    thr = a.max() * dsp.db2a(rel_db)
    idx = np.nonzero(a > thr)[0]
    if len(idx) == 0:
        return x
    end = min(len(a), idx[-1] + dsp.ns(0.012))
    return x[:end]


def tail_fade(x, rel_db: float = -48.0) -> np.ndarray:
    """If the ending is still audible (> rel_db re. peak in the last 40 ms), fade the last ~20% smoothly
    instead of letting the 5 ms edge fade truncate a ringing tail."""
    a = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    if a[-dsp.ns(0.04):].max() <= a.max() * dsp.db2a(rel_db):
        return x
    k = int(np.clip(0.2 * len(a), dsp.ns(0.04), dsp.ns(0.4)))
    w = np.ones(len(a))
    w[-k:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(1, k + 1) / k)
    return x * (w[:, None] if x.ndim == 2 else w)


def master(x, spec: Spec) -> np.ndarray:
    x = np.asarray(x, dtype=np.float64)
    if not np.all(np.isfinite(x)):
        raise ValueError(f"{spec.name}: non-finite samples")
    if spec.stereo and x.ndim == 1:
        x = dsp.to_st(x)
    if not spec.stereo and x.ndim == 2:
        x = x.mean(axis=1)
    if spec.kind == "music":
        x = dsp.remove_dc(x, loop=spec.loop)
        return dsp.normalize(x, MUSIC_PEAK_DB)
    if spec.loop:
        x = dsp.remove_dc(x, loop=True)
        return dsp.normalize(x, LOOP_PEAK_DB)
    peak = spec.peak_db if spec.peak_db is not None else SFX_PEAK_DB
    x = dsp.normalize(dsp.hp(x, 16.0, 2), peak)
    if spec.trim:
        x = trim_tail(x, TRIM_DB)
    x = tail_fade(x)
    x = dsp.fade(x, fin=0.0003 if spec.instant else 0.002, fout=0.005)
    x = dsp.demean(x)  # window-shaped mean removal keeps the endpoints exactly at zero
    x = dsp.normalize(x, peak)
    cap = loud_cap(spec.name)
    if cap is not None:
        lk = dsp.analyze(x)["lk100"]
        if lk > cap:
            x = x * dsp.db2a(cap - lk)
    return x


def quantize16(x, rng, loop: bool) -> np.ndarray:
    """TPDF-dithered 16-bit quantization; one-shots keep exact digital silence at both ends."""
    d = (rng.random(x.shape) - rng.random(x.shape))
    y = np.round(x * 32767.0 + d)
    y = np.clip(y, -32768, 32767).astype(np.int16)
    if not loop:
        y[0] = 0
        y[-1] = 0
    return y


def _ogg_crc_table() -> list[int]:
    table = []
    for i in range(256):
        r = i << 24
        for _ in range(8):
            r = ((r << 1) ^ 0x04C11DB7) if (r & 0x80000000) else (r << 1)
        table.append(r & 0xFFFFFFFF)
    return table


_OGG_CRC = _ogg_crc_table()


def stabilize_ogg(path: Path, serial: int) -> None:
    """libsndfile gives every Ogg stream a random serial number, so identical audio would produce different
    bytes on each run. Rewrite the serial with a fixed value and recompute every page CRC -> byte-identical
    regeneration (clean diffs in version control)."""
    data = bytearray(path.read_bytes())
    pos = 0
    tab = _OGG_CRC
    while pos < len(data):
        if data[pos:pos + 4] != b"OggS":
            raise ValueError(f"{path.name}: bad Ogg page at {pos}")
        nseg = data[pos + 26]
        plen = 27 + nseg + sum(data[pos + 27:pos + 27 + nseg])
        data[pos + 14:pos + 18] = serial.to_bytes(4, "little")
        data[pos + 22:pos + 26] = b"\0\0\0\0"
        crc = 0
        for byte in data[pos:pos + plen]:
            crc = ((crc << 8) & 0xFFFFFFFF) ^ tab[((crc >> 24) & 0xFF) ^ byte]
        data[pos + 22:pos + 26] = crc.to_bytes(4, "little")
        pos += plen
    path.write_bytes(bytes(data))


def render(spec: Spec) -> tuple[Path, dict]:
    rng = dsp.rng_for(spec.name)
    t0 = time.time()
    raw = spec.fn(rng, *spec.args)
    x = master(raw, spec)
    path = out_path(spec)
    path.parent.mkdir(parents=True, exist_ok=True)
    if spec.kind == "music":
        # chunked writes: libsndfile's Vorbis encoder allocates per-call buffers on the stack and can
        # overflow (segfault) when handed a whole long track in one call
        data = np.ascontiguousarray(x, dtype=np.float32)
        with sf.SoundFile(str(path), "w", dsp.SR, data.shape[1], format="OGG", subtype="VORBIS",
                          compression_level=0.5) as f:
            for i in range(0, len(data), 8192):
                f.write(data[i:i + 8192])
        stabilize_ogg(path, zlib.crc32(spec.name.encode("utf-8")))
    else:
        q = quantize16(x, dsp.rng_for(spec.name, 1), spec.loop)
        sf.write(str(path), q, dsp.SR, subtype="PCM_16")
    return path, {"secs": time.time() - t0}


def check(spec: Spec, path: Path) -> tuple[dict, list[str]]:
    x, sr = sf.read(str(path), always_2d=False)
    if len(x) < 16:
        return {"dur": len(x) / sr, "ch": 0, "lufs_m": -99.0, "lk100": -99.0, "peak_db": -99.0}, ["empty or unreadable file"]
    info = dsp.analyze(x)
    warn = []
    if sr != dsp.SR:
        warn.append(f"sample rate {sr}")
    want_ch = 2 if spec.stereo else 1
    if info["ch"] != want_ch:
        warn.append(f"channels {info['ch']} != {want_ch}")
    target = MUSIC_PEAK_DB if spec.kind == "music" else (LOOP_PEAK_DB if spec.loop else SFX_PEAK_DB)
    tol = 0.6 if spec.kind == "music" else 0.05
    cap = loud_cap(spec.name) if spec.kind == "sfx" and not spec.loop else None
    capped = cap is not None and info["peak_db"] < target - tol and abs(info["lk100"] - cap) < 0.3
    info["capped"] = capped
    if abs(info["peak_db"] - target) > tol and not capped:
        warn.append(f"peak {info['peak_db']:.2f} dBFS (target {target})")
    if info["dc"] > 1e-3:
        warn.append(f"DC {info['dc']:.2e}")
    if spec.loop:
        seam = dsp.loop_seam(x)
        info["seam"] = seam["jump_ratio"]
        if seam["jump_ratio"] > 1.0:
            warn.append(f"loop seam jump ratio {seam['jump_ratio']:.2f}")
    elif spec.kind == "sfx" and (info["first"] > 1e-4 or info["last"] > 1e-4):
        warn.append("non-zero first/last sample")
    return info, warn


GROUPS = {
    "sfx_weapons": "Weapons", "sfx_impacts": "Impacts", "sfx_feedback": "Combat feedback (2D, stereo)",
    "sfx_movement": "Movement & player", "sfx_abilities": "Abilities", "sfx_spike": "Spike",
    "sfx_ui": "UI & stingers (stereo)", "sfx_ambience": "Ambience", "music": "Music (OGG Vorbis)",
}


def write_manifest(rows: list[tuple[Spec, dict]]) -> None:
    total = sum(out_path(s).stat().st_size for s, _ in rows if out_path(s).exists())
    dur = sum(i["dur"] for _, i in rows)
    capped = [s.name for s, i in rows if i.get("capped")]
    lines = [
        "# RIFTLINE audio manifest",
        "",
        "Every sound and music track is synthesized procedurally by `Tools/audio/gen_audio.py`",
        "(numpy/scipy only: no samples, no copyrighted material). Deterministic -- each sound is seeded",
        "from its own name. Regenerate everything (about 1 minute) with:",
        "",
        "```",
        "python Tools/audio/gen_audio.py            # add --only \"wpn_*\" to rebuild a subset, --list to list",
        "```",
        "",
        "## Format",
        "",
        "* **SFX** `RIFTLINE/Assets/_Project/Audio/Resources/Audio/SFX/<name>.wav`: 44.1 kHz 16-bit PCM (TPDF",
        "  dither). **Mono** for 3D sources; `ui_*` / `amb_*` are **stereo**. One-shots: DC-free, start and end on",
        "  digital silence (2 ms fade-in, 5 ms fade-out; weapon shots use a sub-ms fade so the crack stays",
        "  instant), peak **-1 dBFS**. Loops: peak **-3 dBFS**, seamless (seam = wrap jump / 99th-pct sample",
        "  step, verified < 1).",
        "* **Music** `.../Audio/Music/<name>.ogg`: Vorbis q0.5, stereo 44.1 kHz, mastered to about -1.5 dBFS.",
        "  Loops are sample-exact (tails folded onto the start); set `AudioSource.loop = true`.",
        "* Load with `Resources.Load<AudioClip>(\"Audio/SFX/<name>\")` or `\"Audio/Music/<name>\"`.",
        "",
        "## Loudness",
        "",
        "`LK100` = max 100 ms K-weighted loudness (LUFS-style units; stereo sums both channels). It tracks how",
        "loud a short one-shot feels better than peak does. Hierarchy: main guns -8 to -10 (loudest), UI",
        "stingers -10 to -12.5 (kill confirms escalate 1 -> 5), small UI blips -13 to -20, everything else",
        "never above -8.5, footsteps about -20.5 to -22 (quiet but crisp). Files whose loudness at -1 dBFS peak",
        "would break that hierarchy (mostly UI and sustained tones) are turned down to their family cap instead,",
        "so their peak is below -1 dBFS",
        f"({len(capped)} files: " + ", ".join(f"`{c}`" for c in capped) + ").",
        "Suggested mixer groups: Weapons 0 dB, Impacts -3, Abilities -2, UI -4, Footsteps 0, Ambience -12, Music -8.",
        "",
        f"**Total: {len(rows)} files, {dur / 60:.1f} min of audio, {total / 1e6:.1f} MB.**",
    ]
    cur = None
    for spec, info in rows:
        grp = GROUPS.get(spec.fn.__module__, spec.fn.__module__)
        if grp != cur:
            cur = grp
            lines += ["", f"## {grp}", "",
                      "| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |",
                      "|---|---:|:---:|:---:|---:|---:|---|"]
        loop = "yes" if spec.loop else "no"
        lines.append(f"| `{spec.name}` | {info['dur']:.2f} | {loop} | {info['ch']} | {info['peak_db']:.1f} | "
                     f"{info['lk100']:.1f} | {spec.desc} |")
    MANIFEST.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="", help="comma separated glob patterns of sound names to (re)render")
    ap.add_argument("--no-music", action="store_true", help="skip music tracks")
    ap.add_argument("--list", action="store_true", help="list registered sounds and exit")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    names = [s.name for s in REG]
    dup = {n for n in names if names.count(n) > 1}
    if dup:
        print("duplicate names:", dup)
        return 1
    if args.list:
        for s in REG:
            print(f"{s.name:28s} {'LOOP ' if s.loop else ''}{s.desc}")
        return 0

    pats = [p.strip() for p in args.only.split(",") if p.strip()]
    todo = [s for s in REG if (not pats or any(fnmatch.fnmatch(s.name, p) for p in pats))
            and not (args.no_music and s.kind == "music")]
    t_all = time.time()
    for s in todo:
        path, st = render(s)
        if not args.quiet:
            print(f"  rendered {s.name:28s} {st['secs']:6.2f}s", flush=True)

    rows, problems = [], []
    for s in REG:
        p = out_path(s)
        if not p.exists():
            problems.append(f"{s.name}: missing")
            continue
        info, warn = check(s, p)
        rows.append((s, info))
        if warn:
            problems.append(f"{s.name}: " + "; ".join(warn))
        if not args.quiet and (not pats or s in todo):
            extra = f" seam={info['seam']:.2f}" if "seam" in info else ""
            print(f"{s.name:28s} {info['dur']:6.2f}s ch{info['ch']} pk{info['peak_db']:6.2f} rms{info['rms_db']:6.1f} "
                  f"lk100{info['lk100']:6.1f} lufsM{info['lufs_m']:6.1f} cen{info['centroid']:7.0f}{extra}")
    write_manifest(rows)
    print(f"\n{len(todo)} rendered in {time.time() - t_all:.1f}s; {len(rows)}/{len(REG)} files present; "
          f"manifest -> {MANIFEST.relative_to(ROOT)}")
    if problems:
        print("PROBLEMS:")
        for p in problems:
            print("  " + p)
        return 2 if not pats else 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
