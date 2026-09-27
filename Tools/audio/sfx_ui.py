"""Menu / HUD UI sounds and musical stingers (stereo). Home key D minor (wins resolve to D major)."""
from __future__ import annotations

import numpy as np

from dsp import (TAU, bp, colored, env_ad, env_pts, fit, lp, mix, nf, ns, place, resonate, saturate, saw, semi,
                 sine, square, stereoize, sweep, tri, tvec, tvf, zeros)
from fx import blast, click, metal, nwave, pk, whoosh, PLATE
from registry import sound
from synth import (brass, crash, endfade, glock, keys, kick, pad, pluck, ppdelay, put, reverse_swell, riser, snare,
                   stab, sub_boom, supersaw, tom, verb)


def _chord(buf, voice, names, t0, g, **kw):
    for j, name in enumerate(names):
        put(buf, voice(nf(name), **kw), t0, g, 0.0)


def _st_small(y, rng, amt=0.35):
    return stereoize(y, rng, amt, 0.06)


# --------------------------------------------------------------------------- menu clicks
@sound("ui_hover", "Menu hover: very soft high tick")
def ui_hover(rng):
    n = ns(0.06)
    t = tvec(n)
    y = sine(3150.0, n) * np.exp(-t / 0.005) * (1 - np.exp(-t / 0.0005)) + click(rng, n, 0.0, 0.2, 0.0003, 4000.0, 14000.0)
    return fit(_st_small(y, rng, 0.3), n)


@sound("ui_click", "Menu click: crisp confirm tick with a small body")
def ui_click(rng):
    n = ns(0.12)
    t = tvec(n)
    y = (click(rng, n, 0.0, 0.55, 0.0004, 2000.0, 12000.0)
         + sine(1520.0, n) * np.exp(-t / 0.012) * 0.8
         + sine(380.0, n) * np.exp(-t / 0.008) * 0.5) * (1 - np.exp(-t / 0.0004))
    return fit(_st_small(y, rng), n)


@sound("ui_back", "Menu back: two quick descending blips")
def ui_back(rng):
    n = ns(0.22)
    y = zeros(n)
    for t0, name in [(0.0, "E6"), (0.06, "B5")]:
        m = ns(0.18)
        tt = tvec(m)
        b = (sine(nf(name), m) + 0.3 * tri(nf(name) * 2, m)) * np.exp(-tt / 0.03) * (1 - np.exp(-tt / 0.0007))
        place(y, endfade(b, 0.01), ns(t0))
    y += click(rng, n, 0.0, 0.25, 0.0004, 2500.0, 10000.0)
    return fit(ppdelay(y, 0.07, 0.25, 2, 0.15), n)


@sound("ui_buy", "Buy confirm: bright ascending two-note chime with a sparkle")
def ui_buy(rng):
    n = ns(0.4)
    y = zeros(n)
    for t0, name in [(0.0, "A5"), (0.07, "E6")]:
        place(y, mix(glock(nf(name), 0.35, rng, 0.3) * 0.8, pluck(nf(name) / 2, 0.3, rng, 7000.0, 800.0, 0.04, 0.1) * 0.25), ns(t0))
    k = ns(0.12)
    sp = bp(colored(k, rng, 0.0), 6000.0, 13000.0, 2) * env_pts(k, [(0, 0), (0.01, 1), (0.12, 0)], "cos")
    place(y, sp * 0.12, ns(0.07))
    y += click(rng, n, 0.0, 0.3, 0.0004, 2500.0, 10000.0)
    return fit(verb(y, 0.6, 0.12, 0.01, 0.4), n)


@sound("ui_deny", "Denied: two short low buzzes")
def ui_deny(rng):
    n = ns(0.3)
    y = zeros(n)
    for t0 in (0.0, 0.11):
        m = ns(0.075)
        b = square(155.0, m, 0.4) + 0.7 * saw(158.0, m)
        b = lp(b, 1600.0, 2) * env_pts(m, [(0, 0), (0.004, 1), (0.06, 0.9), (0.075, 0)], "cos")
        place(y, b, ns(t0))
    y = saturate(y * 0.8, 1.6)
    return fit(_st_small(y, rng, 0.25), n)


@sound("ui_tick", "Countdown tick: dry woodblock-like tock")
def ui_tick(rng):
    n = ns(0.12)
    t = tvec(n)
    exc = np.zeros(n)
    exc[:8] = rng.standard_normal(8) * np.hanning(8)
    y = resonate(exc, [1120.0, 1790.0, 3050.0], [0.06, 0.035, 0.02], [1.0, 0.45, 0.2])
    y = pk(y) + sine(4200.0, n) * np.exp(-t / 0.003) * 0.25
    return fit(_st_small(y, rng, 0.25), n)


@sound("ui_ping", "Map ping: short sonar blip with a stereo echo")
def ui_ping(rng):
    n = ns(0.45)
    t = tvec(n)
    y = (sine(1567.98, n) + 0.35 * sine(3135.96, n) * np.exp(-t / 0.04)) * env_ad(n, 0.002, 0.09)
    y += 0.3 * glock(nf("G7"), 0.45, rng, 0.2)
    y = ppdelay(y, 0.11, 0.35, 3, 0.35, 4000.0)
    return fit(verb(y, 0.8, 0.12, 0.01, 0.4), n)


# --------------------------------------------------------------------------- stingers
@sound("ui_lockin", "Agent lock-in: cinematic impact, metallic clang, dark shimmering chord tail")
def ui_lockin(rng):
    dur = 1.6
    n = ns(dur)
    t = tvec(n)
    y = zeros(n, True)
    put(y, pk(sub_boom(1.0, 100.0, 40.0, 0.07, 0.30, 1.8)), 0.0, 0.63)
    put(y, nwave(n, 0.0007, 1.0), 0.0, 0.45)
    put(y, blast(rng, n, 300.0, 11000.0, 0.02, 0.12, 0.4, 1.0, attack=0.0004, close_to=900.0, close_tau=0.1), 0.0, 0.5)
    put(y, metal(rng, n, 212.0, 1.1, 1.0, 0.0, PLATE, jitter=0.01, tilt=0.15, decay_tilt=0.3, click_amp=0.3), 0.0, 0.3)
    braam = supersaw(nf("D1") * np.ones(n), n, rng, 5, 12.0, 0.6) + supersaw(nf("D2") * np.ones(n), n, rng, 5, 10.0, 0.8)
    braam = tvf(braam, 150.0 + 900.0 * np.exp(-t / 0.25), 1.0) * env_ad(n, 0.004, 0.45)[:, None]
    put(y, braam, 0.0, 0.5)
    for name in ["D4", "A4", "E5", "F5", "A5"]:
        put(y, stab(nf(name), 0.2, rng, 1.0, 4500.0, 900.0, 0.3, 16.0, 5, 1.0), 0.0, 0.14)
    for j, name in enumerate(["D6", "A6", "E7"]):
        put(y, glock(nf(name), 1.4, rng, 1.1), 0.02 + 0.06 * j, 0.12, -0.5 + 0.5 * j)
    y = verb(y, 2.4, 0.28, 0.02, 0.5)
    return fit(y, n)


@sound("ui_round_start", "Round start: quick reverse swell into a punchy power-chord hit with echoes")
def ui_round_start(rng):
    dur = 1.5
    n = ns(dur)
    y = zeros(n, True)
    hit_t = 0.22
    put(y, reverse_swell(rng, hit_t, 1.1), 0.0, 0.3)
    put(y, riser(rng, hit_t, 800.0, 7000.0, False, 1.5), 0.0, 0.2)
    put(y, kick(rng, 150.0, 45.0, 0.03, 0.3), hit_t, 0.9)
    put(y, snare(rng, 190.0, 0.18, 0.25), hit_t, 0.45)
    put(y, pk(sub_boom(1.0, 90.0, 40.0, 0.06, 0.30)), hit_t, 0.35)
    stab_l = zeros(ns(1.2), True)
    for name in ["D3", "A3", "D4", "A4", "D5"]:
        put(stab_l, brass(nf(name), 0.28, rng, 0.25, 0.008, 3200.0), 0.0, 0.2)
    stab_l = ppdelay(stab_l, 0.25, 0.4, 3, 0.35, 3500.0)
    put(y, stab_l, hit_t, 1.0)
    y = verb(y, 1.6, 0.2, 0.015, 0.5)
    return fit(y, n)


@sound("ui_round_win", "Round won: bVI-bVII-I brass stabs resolving to a bright D-major chord")
def ui_round_win(rng):
    dur = 2.5
    n = ns(dur)
    y = zeros(n, True)
    for t0, names, g, L in [(0.0, ["Bb3", "D4", "F4", "Bb4"], 0.17, 0.18), (0.25, ["C4", "E4", "G4", "C5"], 0.17, 0.18),
                            (0.5, ["D4", "F#4", "A4", "D5", "F#5"], 0.16, 1.3)]:
        for name in names:
            put(y, brass(nf(name), L, rng, 0.5 if L > 1 else 0.12, 0.012, 3400.0), t0, g)
        put(y, kick(rng, 140.0, 48.0, 0.03, 0.25), t0, 0.55)
    put(y, pk(sub_boom(1.0, 95.0, 40.0, 0.07, 0.30)), 0.5, 0.35)
    put(y, crash(rng, 2.0, 0.9), 0.5, 0.15)
    for j, name in enumerate(["D6", "F#6", "A6", "D7"]):
        put(y, glock(nf(name), 1.6, rng, 1.0), 0.55 + 0.08 * j, 0.16, -0.6 + 0.4 * j)
    y = verb(y, 2.2, 0.24, 0.02, 0.5)
    return fit(y, n)


@sound("ui_round_lose", "Round lost: dark minor pad with a slow descending key motif")
def ui_round_lose(rng):
    dur = 2.5
    n = ns(dur)
    y = zeros(n, True)
    put(y, pk(sub_boom(1.0, 70.0, 40.0, 0.1, 0.30, 1.2)), 0.0, 0.32)
    for t0, names, L in [(0.0, ["D3", "A3", "D4", "F4"], 0.8), (0.8, ["Bb2", "F3", "D4", "F4"], 0.8),
                         (1.6, ["D3", "A3", "D4", "F4"], 0.7)]:
        for name in names:
            put(y, pad(nf(name), L, rng, 0.08, 0.5, 1400.0, 10.0, 5), t0, 0.14)
    for t0, name, L in [(0.0, "A4", 0.4), (0.4, "F4", 0.4), (0.8, "E4", 0.4), (1.2, "D4", 1.1)]:
        put(y, keys(nf(name), L, rng, 0.6, 2.0, 1.2), t0, 0.32, 0.15)
    y = verb(lp(y, 5000.0, 2), 2.6, 0.3, 0.03, 0.7)
    return fit(y, n) * env_pts(n, [(0, 1), (2.1, 1), (dur, 0)], "cos")[:, None]


@sound("ui_match_win", "Match victory: big fanfare, rising arpeggio, IV-V then bVI-bVII-I resolution")
def ui_match_win(rng):
    dur = 4.0
    n = ns(dur)
    y = zeros(n, True)
    put(y, pk(sub_boom(1.0, 100.0, 40.0, 0.07, 0.30, 1.6)), 0.0, 0.42)
    put(y, crash(rng, 2.5, 1.0), 0.0, 0.16)
    for name in ["D3", "A3", "D4", "F#4", "A4"]:
        put(y, brass(nf(name), 0.8, rng, 0.3, 0.01, 3200.0), 0.0, 0.13)
    arp = ["D5", "F#5", "A5", "D6", "F#6", "A6", "D7", "A6"]
    for j, name in enumerate(arp):
        put(y, pluck(nf(name), 0.3, rng, 7000.0, 700.0, 0.05, 0.14), 0.05 + j * 0.115, 0.12, -0.5 + (j % 4) * 0.33)
    for t0, names, L in [(1.0, ["G3", "D4", "G4", "B4"], 0.45), (1.5, ["A3", "E4", "A4", "C#5"], 0.45),
                         (2.0, ["Bb3", "F4", "Bb4", "D5"], 0.2), (2.25, ["C4", "G4", "C5", "E5"], 0.2)]:
        for name in names:
            put(y, brass(nf(name), L, rng, 0.15, 0.012, 3200.0), t0, 0.14)
        put(y, kick(rng, 140.0, 48.0, 0.03, 0.25), t0, 0.45)
    for k in range(6):  # tom build
        put(y, tom(rng, 95.0 + 12.0 * k, 0.25), 1.75 + k * 0.125, 0.2 + 0.04 * k, -0.4 + 0.16 * k)
    for name in ["D3", "A3", "D4", "F#4", "A4", "D5", "F#5"]:
        put(y, brass(nf(name), 1.1, rng, 0.35, 0.03, 3600.0), 2.5, 0.12)
    put(y, pk(sub_boom(1.0, 95.0, 40.0, 0.07, 0.30, 1.4)), 2.5, 0.42)
    put(y, crash(rng, 1.5, 0.9, 1.1), 2.5, 0.18)
    for j, name in enumerate(["D6", "A6", "F#7", "D7"]):
        put(y, glock(nf(name), 1.4, rng, 1.2), 2.52 + 0.06 * j, 0.14, -0.6 + 0.4 * j)
    y = verb(y, 2.4, 0.24, 0.02, 0.5)
    return fit(y, n) * env_pts(n, [(0, 1), (3.5, 1), (dur, 0)], "cos")[:, None]


@sound("ui_match_lose", "Match defeat: slow somber minor progression with falling keys and a low drone")
def ui_match_lose(rng):
    dur = 4.0
    n = ns(dur)
    y = zeros(n, True)
    put(y, pk(sub_boom(1.0, 65.0, 40.0, 0.12, 0.30, 1.2)), 0.0, 0.32)
    drone = (saw(nf("D2"), n) + saw(nf("D2") * 1.004, n, 0.4) + 0.5 * sine(nf("D1"), n))
    drone = lp(drone, 350.0, 2) * env_pts(n, [(0, 0), (0.6, 1.0), (3.2, 0.8), (dur, 0.0)], "cos")
    put(y, drone, 0.0, 0.2)
    for t0, names, L in [(0.0, ["D3", "A3", "D4", "F4"], 1.0), (1.0, ["Bb2", "F3", "Bb3", "D4"], 1.0),
                         (2.0, ["G2", "D3", "G3", "Bb3"], 0.8), (2.8, ["A2", "E3", "A3", "C#4"], 0.8)]:
        for name in names:
            put(y, pad(nf(name), L, rng, 0.15, 0.8, 1300.0, 10.0, 5), t0, 0.12)
    for t0, name, L in [(0.0, "F5", 0.5), (0.5, "E5", 0.5), (1.0, "D5", 0.5), (1.5, "A4", 0.5), (2.0, "Bb4", 0.4),
                        (2.4, "A4", 0.4), (2.8, "E4", 0.4), (3.2, "D4", 0.8)]:
        put(y, keys(nf(name), L, rng, 0.8, 2.5, 1.2), t0, 0.26, 0.2)
    y = verb(lp(y, 5000.0, 2), 3.0, 0.32, 0.03, 0.7)
    return fit(y, n) * env_pts(n, [(0, 1), (3.3, 1), (dur, 0)], "cos")[:, None]


@sound("ui_buy_phase_end", "Buy phase over: short tense low hit with a dissonant stab")
def ui_buy_phase_end(rng):
    dur = 0.9
    n = ns(dur)
    y = zeros(n, True)
    put(y, pk(sub_boom(0.9, 90.0, 40.0, 0.05, 0.30, 1.6)), 0.0, 0.56)
    put(y, kick(rng, 130.0, 45.0, 0.03, 0.2), 0.0, 0.5)
    for name in ["D3", "D#3", "A3", "G#4"]:
        put(y, stab(nf(name), 0.15, rng, 0.45, 3500.0, 700.0, 0.12, 22.0, 5, 1.0), 0.0, 0.15)
    put(y, whoosh(rng, n, 5000.0, 1200.0, 0.02, 0.01, 0.25, 0.3, 1.5), 0.0, 1.0)
    y = verb(y, 1.2, 0.2, 0.015, 0.6)
    return fit(y, n)


@sound("ui_spike_alert", "Spike planted alert: two-tone synth siren with low pulses")
def ui_spike_alert(rng):
    dur = 2.0
    n = ns(dur)
    t = tvec(n)
    # siren: alternating tones with portamento, 4 cycles
    target = np.where((t // 0.25) % 2 == 0, nf("A5"), nf("D6"))
    f = lp(target, 25.0, 1)
    f[: ns(0.03)] = nf("A5")
    osc = saw(f, n) + 0.6 * square(f * 1.002, n, 0.5) + 0.3 * saw(f * 0.5, n)
    s = tvf(osc, 2600.0 + 800.0 * np.sin(TAU * 2.0 * t), 1.2)
    s *= env_pts(n, [(0, 0), (0.02, 1.0), (1.5, 0.9), (dur, 0.0)], "cos")
    y = zeros(n, True)
    put(y, s, 0.0, 0.3)
    for k in range(4):
        put(y, kick(rng, 120.0, 45.0, 0.03, 0.18, 0.2), k * 0.5, 0.35)
    put(y, pk(sub_boom(0.8, 90.0, 40.0, 0.05, 0.30)), 0.0, 0.28)
    y = ppdelay(y, 0.125, 0.3, 3, 0.18, 4000.0)
    y = verb(y, 1.3, 0.15, 0.015, 0.5)
    return fit(y, n)


@sound("ui_switch_sides", "Switch sides: panning whoosh and rising sus chord into an impact")
def ui_switch_sides(rng):
    dur = 2.0
    n = ns(dur)
    t = tvec(n)
    y = zeros(n, True)
    w = whoosh(rng, n, 300.0, 3500.0, 0.95, 0.35, 0.3, 1.0, 1.4)
    pan = np.clip((t - 0.2) / 1.0, 0, 1) * 2 - 1
    ang = (pan + 1) * np.pi / 4
    y += np.stack([w * np.cos(ang), w * np.sin(ang)], axis=1) * 0.4
    for name in ["D4", "G4", "A4", "D5"]:
        p = pad(nf(name), 0.95, rng, 0.8, 0.1, 2400.0, 14.0, 5)
        put(y, p, 0.0, 0.1)
    for name in ["D4", "F#4", "A4", "D5"]:
        put(y, brass(nf(name), 0.6, rng, 0.4, 0.01, 3000.0), 1.0, 0.12)
    put(y, pk(sub_boom(1.0, 95.0, 40.0, 0.06, 0.30)), 1.0, 0.42)
    put(y, crash(rng, 1.0, 0.7), 1.0, 0.14)
    y = verb(y, 1.8, 0.24, 0.02, 0.5)
    return fit(y, n)


@sound("ui_clutch", "Clutch (last alive): heartbeat thumps under a tense, rising dissonant cluster")
def ui_clutch(rng):
    dur = 2.0
    n = ns(dur)
    t = tvec(n)
    y = zeros(n, True)
    for t0, g in [(0.0, 1.0), (0.17, 0.7), (0.9, 0.95), (1.07, 0.65), (1.8, 0.5)]:
        hb = sine(sweep(75.0, 45.0, ns(0.3), tau=0.03), ns(0.3)) * env_ad(ns(0.3), 0.004, 0.06)
        put(y, saturate(hb, 1.5), t0, 0.7 * g)
    cl = zeros(n)
    for name in ["D5", "D#5", "A5"]:
        cl += supersaw(nf(name) * semi(0.5 * t / dur), n, rng, 5, 18.0, 0.0).mean(axis=1)
    cl = tvf(cl, 800.0 + 2500.0 * (t / dur) ** 1.5, 0.9) * env_pts(n, [(0, 0), (1.6, 1.0), (dur, 0.0)], "cos")
    put(y, cl, 0.0, 0.18)
    ticks = zeros(n)
    for k in range(8):
        place(ticks, click(rng, ns(0.02), 0.0, 1.0, 0.0004, 3000.0, 9000.0), ns(k * 0.25))
    put(y, ticks, 0.0, 0.08, 0.3)
    put(y, riser(rng, dur, 400.0, 5000.0, False, 2.0), 0.0, 0.1)
    y = verb(y, 1.8, 0.22, 0.02, 0.6)
    return fit(y, n) * env_pts(n, [(0, 1), (1.85, 1), (dur, 0)], "cos")[:, None]
