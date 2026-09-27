"""Music (stereo OGG): menu loop (100 BPM dark synthwave, D minor), buy-phase loop (120 BPM tension, E phrygian),
victory / defeat stingers.

Loops are rendered on a linear timeline with extra tail, every bus is folded back onto the loop start (so reverb
and delay tails wrap exactly like they would on repeat), sidechain ducking uses a circular kick envelope, and the
master chain runs on a tiled copy (dsp.circular) -- the result is sample-exact seamless.
"""
from __future__ import annotations

from functools import lru_cache

import numpy as np

from dsp import (SR, TAU, circular, compress, convolve, env_pts, fit, fold, hp, limiter, lp, make_ir, mix, mtof,
                 nf, nm, ns, onepole, rng_for, saw, sine, to_st, zeros)
from registry import track
from synth import (Arr, bass, brass, clap, crash, endfade, glock, hat, keys, kick, lead, pad, pluck, ppdelay, put,
                   reverse_swell, riser, send, snare, sub_boom, tom, verb)

STEMS: dict = {}  # debug hook: per-track folded stems (inspected by tuning scripts)


# =========================================================================== shared helpers
def circ_duck(L: int, hits, depth: float, release: float, attack: float = 0.003) -> np.ndarray:
    """Circular sidechain gain curve from hit positions (samples)."""
    k = np.arange(ns(release * 6)) / SR
    shape = depth * np.exp(-k / release)
    a = ns(attack)
    shape[:a] *= np.linspace(0.0, 1.0, a)
    red = np.zeros(L)
    for h in hits:
        idx = (h + np.arange(len(shape))) % L
        red[idx] = np.maximum(red[idx], shape)
    return 1.0 - red


def gated_verb(x, rng, open_s=0.22, close_s=0.06, t60=1.4, wet=0.8):
    """80s gated reverb for snares/claps (mono in -> stereo out)."""
    ir = make_ir(t60, rng, predelay=0.004, hf=0.35, stereo=True, buildup=0.002)
    w = convolve(x, ir)
    n = len(w)
    g = env_pts(n, [(0, 1.0), (open_s, 1.0), (open_s + close_s, 0.0), (n / SR, 0.0)], "cos")
    w = w * g[:, None] * wet
    return endfade(to_st(fit(x, n)) + w)


def master_loop(mixbus: np.ndarray, thresh=-16.0, ratio=2.0, lp_hz=None, push=1.2) -> np.ndarray:
    """Glue compression + gentle limiting, run with wrap-around context so the loop stays seamless."""
    ref = np.abs(mixbus).max() + 1e-9

    def chain(z):
        if lp_hz:
            z = lp(z, lp_hz, 2)
        z = compress(z / ref, thresh, ratio, 0.01, 0.15, 6.0)
        z = z / (np.abs(z).max() + 1e-9) * push
        return limiter(z, -1.0, 0.004, 0.03)
    return circular(mixbus, chain, pad=4.0)


def master_oneshot(mixbus: np.ndarray, thresh=-16.0, ratio=2.0) -> np.ndarray:
    z = compress(mixbus / (np.abs(mixbus).max() + 1e-9), thresh, ratio, 0.01, 0.15, 6.0)
    z = z / (np.abs(z).max() + 1e-9) * 1.4
    z = limiter(z, -1.0, 0.004, 0.03)
    return endfade(z, 0.05)


def lead_line(A: Arr, events, start_beat: float, rng, octave=0, glide=0.03, vib=0.12, cut=3000.0,
              detune=9.0, rel=0.09) -> np.ndarray:
    """Render a monophonic legato line for events [(beat, dur_beats, note)] as one mono buffer spanning
    [start_beat, end]; returned buffer starts at start_beat."""
    end_beat = max(b + d for b, d, _ in events)
    n = A.b2s(end_beat) + ns(0.6)
    f = np.full(n, np.nan)
    env = np.zeros(n)
    for b, d, name in events:
        s, e = A.b2s(b), A.b2s(b + d)
        f[s:e] = mtof(nm(name) + 12 * octave)
        seg = e - s
        tt = np.arange(seg + ns(rel)) / SR
        a = np.minimum(1.0, tt / 0.012)
        r = np.where(tt < seg / SR - 0.02, 1.0, np.clip(1 - (tt - (seg / SR - 0.02)) / rel, 0, 1))
        ne = a * r * (0.85 + 0.15 * np.exp(-tt / 0.15))
        m = min(len(ne), n - s)
        env[s : s + m] = np.maximum(env[s : s + m], ne[:m])
    # hold last pitch through gaps, then glide in log-frequency
    idx = np.where(np.isnan(f), 0, np.arange(n))
    np.maximum.accumulate(idx, out=idx)
    f = f[idx]
    f[np.isnan(f)] = mtof(nm(events[0][2]) + 12 * octave)
    lf = onepole(np.log2(f), 1.0 / (TAU * glide))
    lf[: ns(0.05)] = np.log2(f[: ns(0.05)])
    y = lead(2.0 ** lf, n, rng, env, vib=vib, cut=cut, detune=detune)
    return y


# =========================================================================== menu theme
CH = {  # pad voicing, arp cell (8 x 16ths), bass root
    "Dm": (["A3", "D4", "F4", "A4", "E5"], ["D4", "A4", "D5", "F5", "A5", "F5", "D5", "A4"], "D2"),
    "Bb": (["F3", "Bb3", "D4", "F4", "A4"], ["Bb3", "F4", "Bb4", "D5", "F5", "D5", "Bb4", "F4"], "Bb1"),
    "F": (["F3", "A3", "C4", "F4", "G4"], ["F4", "A4", "C5", "F5", "A5", "F5", "C5", "A4"], "F2"),
    "C": (["G3", "C4", "E4", "G4", "D5"], ["C4", "G4", "C5", "E5", "G5", "E5", "C5", "G4"], "C2"),
    "Gm": (["G3", "Bb3", "D4", "G4", "A4"], ["G3", "D4", "G4", "Bb4", "D5", "Bb4", "G4", "D4"], "G1"),
    "A": (["A3", "C#4", "E4", "A4", "E5"], ["A3", "E4", "A4", "C#5", "E5", "C#5", "A4", "E4"], "A1"),
}
PROG = ["Dm", "Bb", "F", "C", "Dm", "Bb", "Gm", "A"]

MOTIF = [  # 8 bars (32 beats): the RIFTLINE theme
    (0.0, 0.75, "A4"), (0.75, 0.75, "D5"), (1.5, 0.5, "F5"), (2.0, 1.0, "E5"), (3.0, 0.5, "D5"), (3.5, 0.5, "C5"),
    (4.0, 1.5, "D5"), (5.5, 0.5, "A4"), (6.0, 1.0, "Bb4"), (7.0, 1.0, "A4"),
    (8.0, 0.75, "A4"), (8.75, 0.75, "D5"), (9.5, 0.5, "F5"), (10.0, 1.0, "G5"), (11.0, 0.5, "F5"), (11.5, 0.5, "E5"),
    (12.0, 1.0, "F5"), (13.0, 0.5, "E5"), (13.5, 0.5, "C5"), (14.0, 2.0, "E5"),
    (16.0, 0.75, "A4"), (16.75, 0.75, "D5"), (17.5, 0.5, "F5"), (18.0, 1.0, "E5"), (19.0, 0.5, "D5"), (19.5, 0.5, "C5"),
    (20.0, 1.5, "D5"), (21.5, 0.5, "F5"), (22.0, 0.5, "E5"), (22.5, 0.5, "D5"), (23.0, 1.0, "C5"),
    (24.0, 0.75, "Bb4"), (24.75, 0.75, "D5"), (25.5, 0.5, "G5"), (26.0, 1.0, "F5"), (27.0, 0.5, "E5"), (27.5, 0.5, "D5"),
    (28.0, 1.0, "C#5"), (29.0, 1.0, "E5"), (30.0, 2.0, "A5"),
]


@track("mus_menu", "Main menu theme: dark synthwave, 100 BPM D minor, arps/pads/drums + the RIFTLINE motif (96 s)", loop=True)
def mus_menu(rng):
    bars = 40
    A = Arr(100.0, bars * 4, tail=7.0)
    spb = A.beat

    def sec(bar):
        return "I" if bar < 8 else "A" if bar < 16 else "B" if bar < 24 else "C" if bar < 32 else "D"

    r = rng_for("mus_menu_inst")

    @lru_cache(maxsize=None)
    def pad_s(ch, cut):
        out = None
        for name in CH[ch][0]:
            v = pad(nf(name), 4 * spb + 0.05, r, 0.35, 0.9, cut, 13.0, 5)
            out = v if out is None else out + v
        return out

    @lru_cache(maxsize=None)
    def pluck_s(name, cut):
        p = pluck(nf(name), 0.42, r, cut, 260.0, 0.07, 0.2, 1.3, 6.0, 0.35)
        return p

    @lru_cache(maxsize=None)
    def bass_s(name, gate, cut):
        return bass(nf(name), gate, r, cut, 1400.0, 0.06, 0.9, 0.03, 1.1, 1.8)

    @lru_cache(maxsize=None)
    def glock_s(name, t60):
        return glock(nf(name), min(2.5, t60 * 1.3), r, t60)

    K = kick(r, 150.0, 46.0, 0.032, 0.3, 0.35, 2.2, 0.7)
    SN = gated_verb(mix(snare(r, 195.0, 0.15, 0.2, 0.8, 0.5) * 0.8, clap(r, 0.4, 0.1) * 0.35), r)
    HC = hat(r, 0.035)
    HO = hat(r, 0.22, 0.6)
    CR = crash(r, 3.0, 1.0)
    TOMS = [tom(r, f, 0.3) for f in (196.0, 147.0, 110.0, 82.0)]
    REV = reverse_swell(r, 1.2, 1.0)
    RIS = riser(r, 2.4, 300.0, 7000.0, True, 2.2)

    kicks = []
    for bar in range(bars):
        s = sec(bar)
        ch = PROG[bar % 8]
        b0 = bar * 4
        # ---- pads
        cut = {"I": 900.0 + 180.0 * bar, "A": 2200.0, "B": 2400.0, "C": 1500.0, "D": 2600.0}[s]
        cut = float(round(cut / 100.0) * 100.0)
        A.add("pad", pad_s(ch, cut), b0, 0.16 if s != "C" else 0.2)
        # ---- arp (16ths)
        if not (s == "I" and bar < 2):
            acut = {"I": 700.0 + 350.0 * bar, "A": 3500.0, "B": 3800.0, "C": 1800.0, "D": 4500.0}[s]
            acut = float(round(acut / 250.0) * 250.0)
            cell = CH[ch][1]
            for k in range(16):
                vel = [1.0, 0.55, 0.75, 0.55][k % 4] * (0.9 if k % 8 < 4 else 1.0)
                A.add("arp", pluck_s(cell[k % 8], acut), b0 + k * 0.25, 0.13 * vel, 0.0)
        # ---- bass
        root = CH[ch][2]
        up = root[:-1] + str(int(root[-1]) + 1)
        if s == "I" and bar >= 4:
            A.add("bass", bass_s(root, 4 * spb - 0.05, 200.0), b0, 0.3)
        elif s == "C" and bar < 28:
            A.add("bass", bass_s(root, 4 * spb - 0.05, 260.0), b0, 0.38)
        elif s != "I":
            for k in range(8):
                nme = root if k % 2 == 0 else up
                A.add("bass", bass_s(nme, 0.26, 420.0 if s != "D" else 520.0), b0 + k * 0.5, 0.33 if k % 2 == 0 else 0.26)
        # ---- drums
        full = s in ("A", "B", "D")
        if full or (s == "C" and bar >= 28):
            kpos = [0.0, 2.0] + ([2.5] if bar % 2 == 1 else []) if full else [0.0, 1.0, 2.0, 3.0]
            if bar == 39:
                kpos = [0.0, 2.0]
            for kp in kpos:
                A.add("kick", K, b0 + kp, 0.9)
                kicks.append(A.b2s(b0 + kp))
        if full and bar != 39:
            for sp in (1.0, 3.0):
                A.add("snare", SN, b0 + sp, 0.5)
        elif bar == 39:
            A.add("snare", SN, b0 + 1.0, 0.5)
        if full or (s == "C" and bar >= 26):
            step = 0.25 if s == "D" else 0.5
            for k in range(int(4 / step)):
                pos = k * step
                if bar == 39 and pos >= 3.0:
                    break
                acc = 1.0 if (pos % 1.0) == 0.5 else 0.6
                A.add("hat", HC, b0 + pos, 0.16 * acc, 0.25 if k % 2 else -0.15)
            if full and bar % 2 == 1:
                A.add("hat", HO, b0 + 3.5, 0.12, 0.3)
        elif s == "I" and bar >= 4:
            for k in range(4):
                A.add("hat", HC, b0 + k + 0.5, 0.07, 0.2)
        if s == "C" and bar == 31:  # snare roll build
            for k in range(16):
                A.add("snare", SN, b0 + k * 0.25, 0.12 + 0.3 * k / 15)
        # ---- fills / fx
        if bar in (15, 23, 35):
            for j, tpos in enumerate([3.0, 3.25, 3.5, 3.75]):
                A.add("tom", TOMS[j], b0 + tpos, 0.35, -0.4 + 0.27 * j)
        if bar in (8, 16, 32):
            A.add("fx", CR, b0, 0.22)
            A.add("fx", sub_boom(1.2, 95.0, 38.0, 0.06, 0.35), b0, 0.4)
        if bar == 0:
            A.add("fx", CR, b0, 0.12)
        if bar in (7, 15, 23, 31, 39):
            A.add("fx", REV, b0 + 4 - REV.shape[0] / SR / spb, 0.22)
            A.add("fx", RIS, b0, 0.06 if bar != 31 else 0.1)

    # ---- lead (B and D) and bells (C)
    ln = lead_line(A, MOTIF, 0, r, 0, cut=3200.0)
    A.add("lead", ln, 16 * 4, 0.2)
    A.add("lead", ln, 32 * 4, 0.2)
    ln_hi = lead_line(A, MOTIF, 0, r, 1, cut=4200.0, vib=0.1)
    A.add("lead", ln_hi, 32 * 4, 0.06)
    for (b, d, name) in MOTIF:
        A.add("bells", glock_s(name[:-1] + str(int(name[-1]) + 1), 0.9), 24 * 4 + b, 0.2, 0.2)

    # ---- bus processing: delays per bus, two shared reverb sends, then fold everything onto the loop
    L = A.L
    arp_d = fit(ppdelay(A.get("arp"), 0.45, 0.38, 5, 0.3, 3500.0), A.n)
    lead_d = fit(ppdelay(A.get("lead"), 0.45, 0.35, 4, 0.22, 3000.0), A.n)
    bell_d = fit(ppdelay(A.get("bells"), 0.45, 0.4, 5, 0.3, 5000.0), A.n)
    hall_in = A.get("pad") * 0.3 + arp_d * 0.2 + lead_d * 0.26 + bell_d * 0.35 + A.get("fx") * 0.2
    room_in = A.get("snare") * 0.12 + A.get("tom") * 0.25
    st = {
        "pad": fold(A.get("pad"), L), "arp": fold(arp_d, L), "lead": fold(lead_d, L), "bells": fold(bell_d, L),
        "bass": fold(A.get("bass"), L), "kick": fold(A.get("kick"), L), "snare": fold(A.get("snare"), L),
        "hat": fold(A.get("hat"), L), "tom": fold(A.get("tom"), L), "fx": fold(A.get("fx"), L),
        "hall": fold(send(hall_in, 2.8, 0.03, 0.6), L), "room": fold(send(room_in, 1.7, 0.01, 0.6), L),
    }
    duck = circ_duck(L, kicks, 0.55, 0.16)[:, None]
    duck_b = circ_duck(L, kicks, 0.35, 0.12)[:, None]
    duck_h = circ_duck(L, kicks, 0.3, 0.2)[:, None]
    g = {"pad": 1.0, "arp": 2.4, "lead": 1.0, "bells": 1.4, "bass": 1.3, "kick": 0.6, "snare": 1.0, "hat": 3.4,
         "tom": 0.9, "fx": 0.9, "hall": 1.0, "room": 1.3}
    st["pad"] *= duck
    st["arp"] *= duck
    st["bass"] *= duck_b
    st["hall"] *= duck_h
    STEMS["mus_menu"] = st
    mixbus = sum(st[k] * g[k] for k in st)
    return master_loop(mixbus, -16.0, 2.0)


# =========================================================================== buy phase
@track("mus_buy", "Buy-phase tension loop: pulsing E-phrygian bass, ticking hats, taiko toms, low drones (32 s, 120 BPM)", loop=True)
def mus_buy(rng):
    bars = 16
    A = Arr(120.0, bars * 4, tail=5.0)
    spb = A.beat
    L = A.L
    r = rng_for("mus_buy_inst")
    t_loop = np.arange(L) / SR

    @lru_cache(maxsize=None)
    def bass_s(name, cut, acc):
        return bass(nf(name), 0.105, r, cut, 900.0 * acc, 0.035, 1.0, 0.02, 1.2, 2.0)

    @lru_cache(maxsize=None)
    def pulse_s(name, cut):
        return pluck(nf(name), 0.3, r, cut, 250.0, 0.05, 0.09, 1.0, 5.0, 0.2)

    CELL = ["E1", "E2", "E1", "E1", "E2", "E1", "F1", "E1", "E1", "E2", "E1", "E1", "G1", "E1", "F1", "E1"]
    CELL2 = ["E1", "E2", "E1", "E1", "E2", "E1", "F1", "E1", "E1", "E2", "E1", "B0", "C1", "B0", "F1", "E1"]
    K = kick(r, 130.0, 42.0, 0.035, 0.35, 0.25, 2.2, 0.8)
    TK = tom(r, 62.0, 0.5, 1.2, 0.35)
    TM = [tom(r, f, 0.3) for f in (98.0, 82.0, 73.0)]
    HC = hat(r, 0.03, None, 1.1)
    HO = hat(r, 0.18, 0.5, 1.1)
    TICK = hp(clap(r, 0.08, 0.01), 2000.0, 2)
    SN = gated_verb(snare(r, 180.0, 0.14, 0.18, 0.6, 0.45), r, 0.18, 0.05, 1.2, 0.6)
    RIS = riser(r, 2.0, 300.0, 5000.0, False, 2.2)

    kicks = []
    for bar in range(bars):
        b0 = bar * 4
        second_half = bar >= 8
        # ---- pulsing bass (16ths), filter breathes over the whole loop (periodic cosine)
        cell = CELL if bar % 4 != 3 else CELL2
        for k in range(16):
            ph = ((b0 + k * 0.25) / (bars * 4))
            cut = 380.0 + 520.0 * (0.5 - 0.5 * np.cos(TAU * ph))
            cut = float(round(cut / 60.0) * 60.0)
            acc = 1.0 if k % 4 == 0 else 0.6
            A.add("bass", bass_s(cell[k], cut, acc), b0 + k * 0.25, 0.3 * (1.0 if k % 4 == 0 else 0.72))
        # ---- kick / taiko
        for kp in ([0.0, 2.5] if not second_half else [0.0, 1.5, 2.5]):
            A.add("kick", K, b0 + kp, 0.75)
            kicks.append(A.b2s(b0 + kp))
        if bar % 2 == 0:
            A.add("taiko", TK, b0, 0.55)
        if second_half and bar % 2 == 1:
            A.add("taiko", TK, b0 + 3.0, 0.35)
        # ---- hats + ticks
        for k in range(16):
            vel = [1.0, 0.35, 0.65, 0.35][k % 4]
            A.add("hat", HC, b0 + k * 0.25, 0.1 * vel, 0.3 if k % 2 else -0.2)
        for k in range(4):
            A.add("tick", TICK, b0 + k + 0.5, 0.12, -0.35)
        if bar % 4 == 3:
            A.add("hat", HO, b0 + 3.5, 0.1, 0.3)
        if second_half and bar % 2 == 1:
            A.add("snare", SN, b0 + 3.0, 0.35)
        if bar in (7, 15):
            for j, tpos in enumerate([3.0, 3.25, 3.5, 3.75]):
                A.add("tom", TM[min(j, 2)], b0 + tpos, 0.3, -0.3 + 0.2 * j)
        if bar == 15:
            for k in range(8):
                A.add("snare", SN, b0 + 2.0 + k * 0.25, 0.08 + 0.2 * k / 7)
        # ---- muted mid pulse (8ths) outlining E-phrygian, gives the loop definition without a melody
        pcell = ["E4", "B3", "E4", "F4", "E4", "B3", "G4", "F4"] if bar % 2 == 0 else ["E4", "B3", "E4", "F4", "E4", "C4", "B3", "F4"]
        for k in range(8):
            A.add("pulse", pulse_s(pcell[k], 1400.0 if second_half else 900.0), b0 + k * 0.5,
                  (0.1 if second_half else 0.06) * (1.0 if k % 2 == 0 else 0.7), -0.25 if k % 2 else 0.25)
        if bar % 4 == 3:
            A.add("fx", RIS, b0 + 3.0 - RIS.shape[0] / SR / spb + 1.0, 0.05)
        if bar in (0, 8):
            A.add("fx", sub_boom(1.5, 80.0, 36.0, 0.08, 0.45), b0, 0.35)
            A.add("fx", crash(r, 2.5, 0.9), b0, 0.08)

    # ---- drones: low E fifth + a dissonant high cluster that swells every 4 bars (periodic)
    drone = zeros(L, True)
    for name, g in [("E2", 0.5), ("B2", 0.35), ("E3", 0.2)]:
        f = nf(name)
        f = round(f * 32.0) / 32.0  # whole cycles per 32 s loop -> periodic oscillator
        drone += to_st(saw(f, L, 0.1) + saw(f * 1.0 + 1.0 / 32.0, L, 0.6), 0.0) * g
    drone = circular(drone, lambda z: lp(z, 420.0, 2))
    drone *= (0.8 + 0.2 * np.cos(TAU * t_loop / (4 * 4 * spb)))[:, None]
    cl = zeros(L, True)
    for name, pan in [("F5", -0.5), ("E5", 0.5), ("B5", 0.0)]:
        f = round(nf(name) * 32.0) / 32.0
        cl += to_st(saw(f, L, 0.3) + saw(f + 3.0 / 32.0, L, 0.8), pan)
    cl = circular(cl, lambda z: lp(z, 1800.0, 2))
    swell = (0.5 - 0.5 * np.cos(TAU * t_loop / (4 * 4 * spb))) ** 2
    halfmask = 0.35 + 0.65 * (0.5 - 0.5 * np.cos(TAU * t_loop / (L / SR)))
    cl *= (swell * halfmask)[:, None]

    hall_in = A.get("taiko") * 0.3 + A.get("tom") * 0.25 + A.get("fx") * 0.2 + A.get("pulse") * 0.25
    room_in = A.get("snare") * 0.15 + A.get("tick") * 0.15
    st = {
        "bass": fold(A.get("bass"), L), "kick": fold(A.get("kick"), L), "taiko": fold(A.get("taiko"), L),
        "hat": fold(A.get("hat"), L), "tick": fold(A.get("tick"), L), "snare": fold(A.get("snare"), L),
        "tom": fold(A.get("tom"), L), "fx": fold(A.get("fx"), L),
        "pulse": fold(fit(ppdelay(A.get("pulse"), 0.375, 0.35, 4, 0.3, 3000.0), A.n), L),
        "drone": drone, "cluster": cl,
        "hall": fold(send(hall_in, 2.2, 0.02, 0.6, 90.0), L), "room": fold(send(room_in, 1.2, 0.01, 0.6), L),
    }
    duck = circ_duck(L, kicks, 0.45, 0.1)[:, None]
    st["bass"] *= duck
    st["drone"] *= duck
    st["pulse"] *= circ_duck(L, kicks, 0.3, 0.1)[:, None]
    STEMS["mus_buy"] = st
    g = {"bass": 1.3, "kick": 0.45, "taiko": 0.7, "hat": 5.0, "tick": 4.0, "snare": 1.2, "tom": 1.0, "fx": 1.0,
         "pulse": 6.0, "drone": 0.1, "cluster": 0.05, "hall": 1.0, "room": 1.5}
    mixbus = sum(st[k] * g[k] for k in st)
    return master_loop(mixbus, -18.0, 2.0, lp_hz=11000.0)


# =========================================================================== stingers
@track("mus_victory", "Victory stinger (8 s): driving drums, major-key motif, IV-V and bVI-bVII-I brass finale")
def mus_victory(rng):
    A = Arr(120.0, 16, tail=0.0)
    n = ns(8.0)
    r = rng_for("mus_victory_inst")
    y = zeros(n, True)
    beat = A.beat
    K = kick(r, 150.0, 46.0, 0.03, 0.3)
    SN = gated_verb(snare(r, 200.0, 0.15, 0.2), r)
    HC = hat(r, 0.035)
    # drums: 12 beats of groove, fill, final hit
    for b in range(12):
        put(y, K, b * beat, 0.5)
        if b % 2 == 1:
            put(y, SN, b * beat, 0.22)
        put(y, HC, (b + 0.5) * beat, 0.2, 0.2)
    for j in range(4):
        put(y, tom(r, [196.0, 147.0, 110.0, 82.0][j], 0.3), (11 + j * 0.25) * beat, 0.35, -0.4 + 0.27 * j)
    put(y, crash(r, 3.0, 1.0), 0.0, 0.18)
    put(y, crash(r, 3.5, 1.2), 12 * beat, 0.22)
    put(y, sub_boom(1.2, 95.0, 38.0, 0.06, 0.35), 0.0, 0.45)
    put(y, sub_boom(1.5, 95.0, 38.0, 0.06, 0.45), 12 * beat, 0.55)
    # harmony: D | G A | Bb C | D
    chords = [(0, 4, ["D3", "A3", "D4", "F#4", "A4"]), (4, 2, ["G3", "D4", "G4", "B4"]), (6, 2, ["A3", "E4", "A4", "C#5"]),
              (8, 2, ["Bb3", "F4", "Bb4", "D5"]), (10, 2, ["C4", "G4", "C5", "E5"]), (12, 4, ["D3", "A3", "D4", "F#4", "A4", "D5"])]
    for b, d, names in chords:
        for name in names:
            put(y, brass(nf(name), d * beat - 0.05 if b < 12 else 2.4, r, 0.4 if b < 12 else 1.2, 0.02, 3200.0), b * beat, 0.1)
            put(y, pad(nf(name), d * beat, r, 0.1, 0.6, 2400.0, 12.0, 5), b * beat, 0.05)
    for b, d, names in chords[:-1]:
        root = names[0][:-1] + "2"
        for k in range(int(d * 2)):
            put(y, to_st(bass(nf(root), 0.2, r, 500.0, 1200.0, 0.05)), (b + k * 0.5) * beat, 0.3)
    put(y, to_st(bass(nf("D2"), 1.5, r, 400.0, 800.0, 0.2, rel=0.5)), 12 * beat, 0.35)
    # the motif in major (lead) over the first 4 beats + sparkle arpeggio at the end
    motif = [(0.0, 0.75, "A4"), (0.75, 0.75, "D5"), (1.5, 0.5, "F#5"), (2.0, 1.0, "E5"), (3.0, 0.5, "D5"), (3.5, 0.5, "E5"),
             (4.0, 1.0, "D5"), (5.0, 1.0, "B4"), (6.0, 1.0, "C#5"), (7.0, 1.0, "E5"),
             (8.0, 0.75, "F5"), (8.75, 0.75, "D5"), (9.5, 0.5, "Bb4"), (10.0, 1.0, "G5"), (11.0, 1.0, "E5"),
             (12.0, 3.0, "F#5")]
    ln = lead_line(A, motif, 0, r, 0, cut=3600.0)
    put(y, ppdelay(ln, 0.375, 0.3, 3, 0.2, 3500.0), 0.0, 0.2)
    for j, name in enumerate(["D6", "F#6", "A6", "D7", "F#7", "A7"]):
        put(y, glock(nf(name), 2.0, r, 1.4), 12 * beat + j * 0.06, 0.1, -0.5 + 0.2 * j)
    y = verb(y, 2.4, 0.22, 0.02, 0.5)
    y = fit(y, n) * env_pts(n, [(0, 1), (7.0, 1), (8.0, 0)], "cos")[:, None]
    return master_oneshot(y)


@track("mus_defeat", "Defeat stinger (8 s): slow somber D-minor pads, falling electric-piano motif, fading drone")
def mus_defeat(rng):
    n = ns(8.0)
    r = rng_for("mus_defeat_inst")
    A = Arr(72.0, 10, tail=0.0)
    beat = A.beat
    y = zeros(n, True)
    put(y, sub_boom(2.0, 70.0, 32.0, 0.12, 0.7, 1.2), 0.0, 0.5)
    for k, t0 in enumerate([0.0, 1.667, 3.333]):
        put(y, kick(r, 90.0, 40.0, 0.05, 0.4, 0.05, 1.3, 0.9), t0, 0.35 - 0.08 * k)
    drone = saw(nf("D2"), n) + saw(nf("D2") * 1.004, n, 0.4) + 0.6 * sine(nf("D1"), n)
    drone = lp(drone, 320.0, 2) * env_pts(n, [(0, 0), (1.0, 1.0), (6.0, 0.7), (8.0, 0.0)], "cos")
    put(y, drone, 0.0, 0.12)
    prog = [(0.0, 2.0, ["D3", "A3", "D4", "F4"]), (2.0, 2.0, ["Bb2", "F3", "Bb3", "D4"]),
            (4.0, 2.0, ["G2", "D3", "G3", "Bb3"]), (6.0, 2.0, ["D3", "A3", "D4", "F4"])]
    for t0, d, names in prog:
        for name in names:
            put(y, pad(nf(name), d, r, 0.4, 1.2, 1300.0, 10.0, 5), t0, 0.1)
    mel = [(0.0, 0.75, "A4"), (0.75, 0.75, "D5"), (1.5, 0.5, "F5"), (2.0, 1.5, "E5"), (3.5, 0.5, "D5"),
           (4.0, 1.0, "C5"), (5.0, 1.0, "Bb4"), (6.0, 1.0, "A4"), (7.0, 1.0, "G4"), (8.0, 2.0, "D4")]
    for b, d, name in mel:
        put(y, keys(nf(name), d * beat, r, 0.9, 3.0, 1.1), b * beat, 0.22, 0.15)
        put(y, glock(nf(name[:-1] + str(int(name[-1]) + 1)), 1.5, r, 1.0), b * beat, 0.03, -0.3)
    y = verb(lp(y, 6000.0, 2), 3.2, 0.35, 0.03, 0.7)
    y = fit(y, n) * env_pts(n, [(0, 1), (6.5, 1), (8.0, 0)], "cos")[:, None]
    return master_oneshot(y, -18.0, 1.8)
