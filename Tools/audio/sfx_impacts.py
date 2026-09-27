"""Bullet impacts on surfaces / bodies, the headshot 'tink', and supersonic bullet pass-bys."""
from __future__ import annotations

import numpy as np

from dsp import bp, colored, dust, env_ad, lp, ns, sine, tvec, tvf, zeros
from fx import (PLATE, PRE, at, blast, click, grit, metal, nwave, pk, room, sizzle, thump, whoosh)
from registry import sound, variants

WOOD = np.array([1.0, 2.31, 3.87, 5.12, 6.8])


def _ricochet(rng, n, t0, f0, f1, dur, amp):
    """Ricochet whine: Doppler-falling tone with a little noise and wobble."""
    k = ns(dur)
    t = tvec(k)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.01 * np.sin(2 * np.pi * 38 * t))
    tone = sine(f, k) + 0.3 * sine(f * 2.01, k)
    env = env_ad(k, 0.012, dur * 0.35)
    nz = bp(colored(k, rng, 0.0), f0 * 0.6, f0 * 1.6, 2) * 0.35
    return at(n, (tone + nz) * env, t0, amp)


@variants("imp_concrete", 3, "Bullet into concrete: sharp crack, chip burst, gritty crumble")
def imp_concrete(rng, i):
    n = ns(0.45)
    y = (sizzle(rng, n, 0.0012, 1400.0 + 350.0 * i, 1.0)
         + blast(rng, n, 400.0, 6500.0, 0.006, 0.028, 0.3, 1.1, attack=0.0002, color=-1.5, close_to=2200.0,
                 close_tau=0.02)
         + thump(n, 190.0, 95.0, 0.008, 0.016, 0.4, drive=1.5)
         + grit(rng, n, 0.004, 0.25, 900.0, 1500.0, 7000.0, 0.35, tau=0.06)
         + grit(rng, n, 0.02, 0.32, 110.0, 700.0, 3500.0, 0.2, tau=0.11))
    if i == 3:
        y += _ricochet(rng, n, 0.01, 3400.0, 2100.0, 0.3, 0.12)
    return room(y, rng, 0.5, 0.12, hf=0.6)


@variants("imp_metal", 3, "Bullet hitting metal: hard spark crack and ringing clang")
def imp_metal(rng, i):
    n = ns(0.65)
    base = [820.0, 1130.0, 640.0][i - 1]
    y = (sizzle(rng, n, 0.001, 2500.0, 1.0)
         + metal(rng, n, base, 0.55, 1.0, PRE, PLATE, jitter=0.02, tilt=0.25, decay_tilt=0.5, click_amp=0.6)
         + metal(rng, n, base * 3.7, 0.22, 0.4, PRE, PLATE, jitter=0.02, tilt=0.3, click_amp=0.0)
         + blast(rng, n, 1500.0, 9000.0, 0.004, 0.02, 0.2, 0.55, attack=0.0002, color=0.0)
         + thump(n, 240.0, 120.0, 0.006, 0.012, 0.3, drive=1.5))
    if i == 2:
        y += _ricochet(rng, n, 0.006, 4300.0, 2500.0, 0.35, 0.22)
    return room(y, rng, 0.6, 0.12, hf=0.5)


@variants("imp_wood", 2, "Bullet into wood: hollow knock with splintering crackle")
def imp_wood(rng, i):
    n = ns(0.4)
    base = [235.0, 305.0][i - 1]
    y = (sizzle(rng, n, 0.001, 1500.0, 0.7)
         + metal(rng, n, base, 0.09, 1.0, PRE, WOOD, jitter=0.05, tilt=0.3, decay_tilt=0.8, click_amp=0.4)
         + blast(rng, n, 300.0, 3500.0, 0.009, 0.025, 0.3, 0.8, attack=0.0003, color=-2.0)
         + grit(rng, n, 0.003, 0.16, 650.0, 1500.0, 6500.0, 0.4, tau=0.035)
         + thump(n, 210.0, 115.0, 0.006, 0.02, 0.45, drive=1.5))
    return room(y, rng, 0.4, 0.1, hf=0.6)


@sound("imp_glass_1", "Bullet through glass: bright crack and a shower of tinkling shards")
def imp_glass_1(rng):
    n = ns(0.9)
    y = (sizzle(rng, n, 0.0015, 3000.0, 1.0)
         + blast(rng, n, 2000.0, 12000.0, 0.01, 0.05, 0.3, 0.8, attack=0.0002, color=0.0)
         + thump(n, 260.0, 140.0, 0.005, 0.01, 0.2, drive=1.2))
    for k in range(46):
        t0 = 0.008 + rng.exponential(0.11)
        if t0 > 0.72:
            continue
        f = rng.uniform(2600.0, 9500.0)
        y += metal(rng, n, f, rng.uniform(0.04, 0.16), rng.uniform(0.1, 0.4) * np.exp(-t0 / 0.25), t0,
                   np.array([1.0, 1.41, 2.3]), jitter=0.02, click_amp=0.3, click_lo=4000.0)
    return room(y, rng, 0.5, 0.14, hf=0.3)


@sound("imp_dirt_1", "Bullet into dirt: dull thud and a soft debris spray")
def imp_dirt_1(rng):
    n = ns(0.45)
    y = (thump(n, 150.0, 70.0, 0.01, 0.028, 0.8, drive=1.6)
         + blast(rng, n, 150.0, 2500.0, 0.012, 0.05, 0.4, 1.0, attack=0.0005, color=-4.0)
         + grit(rng, n, 0.01, 0.32, 700.0, 800.0, 5000.0, 0.35, tau=0.08)
         + whoosh(rng, n, 1500.0, 3500.0, 0.05, 0.03, 0.07, 0.3, 1.8))
    return room(y, rng, 0.35, 0.08, hf=0.7)


@variants("imp_body", 3, "Bullet into armored body: dull punchy thud with a faint metal ring")
def imp_body(rng, i):
    n = ns(0.3)
    y = (thump(n, 150.0 + 15.0 * i, 66.0, 0.01, 0.028, 1.0, drive=2.5)
         + blast(rng, n, 200.0, 1800.0, 0.01, 0.03, 0.3, 1.25, attack=0.0004, color=-3.0)
         + click(rng, n, PRE, 0.3, 0.0005, 1500.0, 6000.0)
         + metal(rng, n, [1650.0, 1900.0, 2150.0][i - 1], 0.15, 0.13, 0.002, PLATE, click_amp=0.2))
    return room(y, rng, 0.2, 0.06, hf=0.7)


@sound("imp_head", "Headshot: sharp bright metallic 'tink' over a crunchy punch (iconic confirm)")
def imp_head(rng):
    n = ns(0.55)
    t = tvec(n)
    # the 'tink': near-harmonic bright partials (small bell/helmet), slightly detuned pairs for shimmer
    f0 = 2640.0
    parts = [(1.0, 1.0, 0.34), (1.004, 0.55, 0.30), (2.03, 0.55, 0.2), (2.77, 0.35, 0.14), (3.92, 0.22, 0.09),
             (5.4, 0.12, 0.06)]
    tink = zeros(n)
    for r, a, T in parts:
        tink += a * np.exp(-6.9 * t / T) * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6.28))
    tink *= 1 - np.exp(-t / 0.0004)
    tink = at(n, tink, PRE, 1.0)
    strike = click(rng, n, PRE, 0.7, 0.0003, 3000.0, 14000.0)
    # the crunch: short granular mid-high burst (armor/helmet cracking)
    k = ns(0.05)
    g = np.abs(lp(dust(k, rng, 2500.0, 0.8), 900.0, 1))
    cr = bp(colored(k, rng, -1.0), 1200.0, 6500.0, 2) * (0.3 + g / (g.max() + 1e-9)) * env_ad(k, 0.0003, 0.011)
    crunch = at(n, cr, PRE + 0.0005, 0.85)
    punch = thump(n, 230.0, 95.0, 0.008, 0.024, 0.85, drive=2.2)
    thud = blast(rng, n, 150.0, 1200.0, 0.012, 0.0, 0.0, 0.6, attack=0.0004, color=-3.0)
    y = tink * 0.9 + strike + crunch + punch + thud
    return room(y, rng, 0.45, 0.1, hf=0.35)


@variants("bullet_whiz", 2, "Supersonic bullet passing the ear: sharp crack and quick Doppler whizz")
def bullet_whiz(rng, i):
    n = ns(0.38)
    tc = [0.025, 0.035][i - 1]
    f0, f1 = [(5200.0, 1700.0), (4400.0, 1400.0)][i - 1]
    crack = nwave(n, 0.0003, 1.0, tc) + at(n, sizzle(rng, n, 0.0006, 3000.0, 1.0, 0.0), tc, 0.5)
    k = n
    t = tvec(k)
    ptime = tc + 0.012
    env = np.where(t < ptime, np.exp(-((t - ptime) / 0.018) ** 2), np.exp(-(t - ptime) / 0.055))
    f = f1 + (f0 - f1) / (1 + np.exp((t - ptime) / 0.02))  # Doppler: high -> low around the pass
    z = tvf(colored(k, rng, -1.0), f, q=3.0, kind="bp") * env
    tone = sine(f * 0.8, k) * env * 0.25
    air = whoosh(rng, n, 400.0, 250.0, ptime, 0.02, 0.05, 0.25, 1.5)
    y = crack * 0.9 + pk(z) * 0.75 + tone * 0.5 + air
    return room(y, rng, 0.3, 0.06, hf=0.4)
