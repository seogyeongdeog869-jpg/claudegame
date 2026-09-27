"""Combat feedback (stereo, 2D): hitmarker tick, headshot ding, escalating kill confirms, ace stinger."""
from __future__ import annotations

import numpy as np

from dsp import fit, nf, ns, sine, stereoize, sweep, to_st, tvec, width, zeros
from fx import click, pk, whoosh
from registry import sound
from synth import bell, brass, crash, glock, pluck, ppdelay, put, stab, sub_boom, verb


@sound("ui_hitmarker", "Hit confirm: soft, short tonal tick")
def ui_hitmarker(rng):
    n = ns(0.09)
    t = tvec(n)
    tick = sine(sweep(2500.0, 2050.0, n, tau=0.004), n) * np.exp(-t / 0.009)
    body = sine(1050.0, n) * np.exp(-t / 0.006) * 0.35
    y = tick + body + click(rng, n, 0.0, 0.35, 0.0003, 3000.0, 12000.0)
    y = y * (1 - np.exp(-t / 0.0004))
    return fit(stereoize(y, rng, 0.25, 0.04), n)


@sound("ui_headshot_ding", "Headshot confirm: bright crystalline ding")
def ui_headshot_ding(rng):
    n = ns(0.45)
    y = (glock(nf("A6"), 0.45, rng, 0.5)
         + 0.35 * bell(nf("E7"), 0.45, rng, 0.3, 1.41, 1.5, 0.02)
         + 0.25 * glock(nf("A7"), 0.45, rng, 0.2)
         + click(rng, n, 0.0, 0.3, 0.0003, 4000.0, 14000.0))
    y = verb(pk(y), 0.7, 0.14, 0.01, 0.4)
    return fit(width(y, 1.3), n)


KILL_TOP = ["A5", "C6", "D6", "E6", "A6"]
KILL_CHORD = [["A4"], ["A4", "E5"], ["D5", "F5", "A5"], ["C5", "E5", "A5"], ["A4", "C#5", "E5", "A5"]]
KILL_DUR = [0.5, 0.6, 0.75, 0.9, 1.3]


def kill_confirm(rng, k: int):
    """Escalating kill confirm k=1..5: rising pitch, more layers, bigger space."""
    dur = KILL_DUR[k - 1]
    n = ns(dur)
    t = tvec(n)
    top = nf(KILL_TOP[k - 1])
    y = zeros(n, True)
    # the confirm 'ding' on top (+ octave sheen from k>=3)
    ding = glock(top, dur, rng, 0.35 + 0.12 * k) + 0.25 * bell(top, dur, rng, 0.25 + 0.05 * k, 3.5, 1.2, 0.02)
    if k >= 3:
        ding += 0.3 * glock(top * 2, dur, rng, 0.25)
    y += to_st(pk(ding), 0.0)
    # chord body: plucked saws
    for j, name in enumerate(KILL_CHORD[k - 1]):
        p = pluck(nf(name), dur, rng, 4500.0 + 600 * k, 400.0, 0.08 + 0.02 * k, 0.18 + 0.05 * k, 1.1)
        y += to_st(pk(p) * (0.42 - 0.03 * j), (-0.45 + 0.9 * j / max(1, len(KILL_CHORD[k - 1]) - 1)) if j else -0.1)
    # transient + sub weight
    y += to_st(click(rng, n, 0.0, 0.25 + 0.08 * k, 0.0004, 2500.0, 12000.0))
    if k >= 2:
        y += to_st(pk(sub_boom(dur, 150.0, 55.0, 0.03, 0.06 + 0.02 * k, 1.5)) * (0.18 + 0.08 * k))
    if k >= 3:  # airy descending swoosh
        y += to_st(whoosh(rng, n, 7000.0, 1800.0, 0.02, 0.008, 0.08 + 0.03 * k, 0.07 * k, 1.4), 0.0)
    if k >= 4:  # sparkle arpeggio
        arp = [top * r for r in ([1.5, 2.0, 2.52, 3.0] if k == 4 else [1.26, 1.5, 2.0, 2.52, 3.0, 4.0])]
        for j, f in enumerate(arp):
            s0 = ns(0.035 + 0.04 * j)
            g = glock(f, dur, rng, 0.3)[: n - s0]
            y[s0:] += to_st(g * 0.16, 0.6 if j % 2 else -0.6)
    if k == 5:  # full triumphant stab
        for name in ["A3", "E4", "A4", "C#5", "E5"]:
            put(y, stab(nf(name), 0.25, rng, 0.5, 6000.0, 1800.0, 0.2, 20.0, 5, 1.0), 0.0, 0.16)
    y = verb(y, 0.7 + 0.35 * k, 0.1 + 0.04 * k, 0.015, 0.5)
    if k >= 4:
        y = ppdelay(y, 0.14, 0.3, 3, 0.12, 5000.0)
    return fit(y, n)


@sound("ui_kill_1", "Kill confirm #1: single bright synth chime")
def ui_kill_1(rng):
    return kill_confirm(rng, 1)


@sound("ui_kill_2", "Kill confirm #2: higher chime with a fifth and sub weight")
def ui_kill_2(rng):
    return kill_confirm(rng, 2)


@sound("ui_kill_3", "Kill confirm #3: minor-chord hit with octave sheen and swoosh")
def ui_kill_3(rng):
    return kill_confirm(rng, 3)


@sound("ui_kill_4", "Kill confirm #4: bright chord, sparkle arpeggio, delay throw")
def ui_kill_4(rng):
    return kill_confirm(rng, 4)


@sound("ui_kill_5", "Kill confirm #5 (ace-level): triumphant major stab, full sparkle, big space")
def ui_kill_5(rng):
    return kill_confirm(rng, 5)


@sound("ui_ace", "ACE stinger: impact, rising arpeggio, bVII -> I heroic brass resolution")
def ui_ace(rng):
    dur = 2.2
    n = ns(dur)
    y = zeros(n, True)

    def P(x, t0, g=1.0, pan=0.0):
        put(y, x, t0, g, pan)

    # opening impact
    P(pk(sub_boom(1.2, 95.0, 34.0, 0.08, 0.45, 1.6)), 0.0, 0.8)
    P(pk(crash(rng, 2.0, 0.8)), 0.0, 0.22)
    P(click(rng, n, 0.0, 1.0, 0.0006, 1500.0, 12000.0), 0.0, 0.35)
    for name in ["A2", "A3", "E4", "A4", "C#5"]:
        P(stab(nf(name), 0.3, rng, 0.35, 6500.0, 1500.0, 0.2), 0.0, 0.2)
    # rising arpeggio
    arp = ["A5", "C#6", "E6", "A6", "C#7", "E7"]
    for j, name in enumerate(arp):
        P(pk(glock(nf(name), 0.8, rng, 0.6)), 0.08 + j * 0.075, 0.28, -0.5 + j * 0.2)
        P(pk(pluck(nf(name) / 2, 0.35, rng, 7000.0, 600.0, 0.05, 0.15)), 0.08 + j * 0.075, 0.12, 0.5 - j * 0.2)
    # bVII (G) pickup -> I (A) resolution
    for name in ["G3", "D4", "G4", "B4", "D5"]:
        P(brass(nf(name), 0.2, rng, 0.12, 0.02, 2800.0), 0.55, 0.16)
    P(pk(sub_boom(0.6, 110.0, 50.0, 0.03, 0.15)), 0.55, 0.3)
    for name in ["A3", "E4", "A4", "C#5", "E5", "A5"]:
        P(brass(nf(name), 1.0, rng, 0.55, 0.035, 3200.0), 0.8, 0.15)
    P(pk(sub_boom(1.3, 100.0, 36.0, 0.06, 0.5, 1.4)), 0.8, 0.55)
    P(pk(crash(rng, 1.4, 0.7, 1.1)), 0.8, 0.18)
    for j, name in enumerate(["A6", "E7", "C#7", "A7"]):
        P(pk(glock(nf(name), 1.2, rng, 0.9)), 0.82 + 0.05 * j, 0.14, -0.6 + 0.4 * j)
    y = verb(y, 2.2, 0.26, 0.02, 0.5)
    return fit(y, n)
