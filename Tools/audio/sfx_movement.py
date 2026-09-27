"""Movement (footsteps, landing, jump) and player-state sounds (hurt, death, heal)."""
from __future__ import annotations

import numpy as np

from dsp import bitcrush, bp, colored, dust, env_ad, env_pts, hp, lp, ns, saw, semi, sine, square, tvec, tvf, zeros
from fx import PLATE, at, blast, click, cloth, grit, metal, pk, room, thump, whoosh
from registry import sound, variants


def _step(rng, n, t0, weight, pitch, crisp):
    """One sole contact: soft low thud + short scuff + gritty high detail."""
    return (thump(n, 170.0 * pitch, 95.0 * pitch, 0.005, 0.011, 0.42 * weight, t0=t0, drive=1.5)
            + blast(rng, n, 350.0, 5000.0, 0.0035, 0.012, 0.3, 1.0 * weight, t0=t0, attack=0.0003, color=-1.5)
            + click(rng, n, t0, 0.4 * weight * crisp, 0.0003, 2500.0, 11000.0)
            + grit(rng, n, t0, 0.07, 1800.0, 2600.0, 9500.0, 0.45 * weight * crisp, tau=0.016))


@variants("foot_concrete", 4, "Tactical boot on concrete: soft heel thud + crisp gritty toe scuff")
def foot_concrete(rng, i):
    n = ns(0.22)
    pitch = [1.0, 0.94, 1.06, 0.98][i - 1] * rng.uniform(0.98, 1.02)
    toe_t = [0.042, 0.05, 0.038, 0.055][i - 1]
    y = (_step(rng, n, 0.002, 1.0, pitch, 1.0)
         + _step(rng, n, toe_t, 0.55, pitch * 1.15, 1.25)
         + blast(rng, n, 1500.0, 7000.0, 0.01, 0.03, 0.3, 0.12, t0=toe_t + 0.004, color=0.0))
    return room(y, rng, 0.3, 0.07, predelay=0.004, hf=0.6)


@variants("foot_metal", 4, "Boot on metal plate/grate: heel clank with short hollow ring + toe tick")
def foot_metal(rng, i):
    n = ns(0.26)
    pitch = [1.0, 0.93, 1.08, 1.02][i - 1] * rng.uniform(0.98, 1.02)
    base = [265.0, 243.0, 290.0, 275.0][i - 1]
    toe_t = [0.045, 0.052, 0.04, 0.058][i - 1]
    y = (_step(rng, n, 0.002, 0.9, pitch, 0.9)
         + metal(rng, n, base, 0.22, 0.55, 0.002, PLATE, jitter=0.03, tilt=0.2, decay_tilt=0.4, click_amp=0.3)
         + metal(rng, n, base * 4.3, 0.07, 0.3, 0.002, PLATE, jitter=0.03, click_amp=0.2)
         + _step(rng, n, toe_t, 0.5, pitch * 1.2, 1.1)
         + metal(rng, n, base * 1.7, 0.12, 0.25, toe_t, PLATE, jitter=0.03, click_amp=0.3))
    for k in range(3):  # grate rattle
        y += metal(rng, n, rng.uniform(1800.0, 4200.0), 0.03, 0.08, 0.01 + rng.uniform(0, 0.05), click_amp=0.3)
    return room(y, rng, 0.35, 0.08, predelay=0.004, hf=0.5)


@sound("foot_land", "Landing from a jump: heavy double-foot impact with gear rattle")
def foot_land(rng):
    n = ns(0.45)
    y = (_step(rng, n, 0.002, 1.0, 0.85, 0.9)
         + _step(rng, n, 0.024, 0.85, 0.8, 0.9)
         + thump(n, 120.0, 52.0, 0.012, 0.045, 0.9, t0=0.002, drive=2.0)
         + cloth(rng, n, 0.01, 0.3, 0.3, 400.0, 5000.0))
    for k in range(4):
        y += metal(rng, n, rng.uniform(2200.0, 5200.0), rng.uniform(0.03, 0.07), 0.1, 0.02 + rng.uniform(0, 0.12),
                   click_amp=0.4)
    return room(y, rng, 0.3, 0.08, predelay=0.004, hf=0.6)


@sound("jump", "Jump take-off: push-off scuff, gear rustle and small equipment jingle")
def jump(rng):
    n = ns(0.38)
    y = (_step(rng, n, 0.002, 0.6, 1.1, 1.1)
         + cloth(rng, n, 0.0, 0.3, 0.55, 500.0, 6000.0, bursts=5)
         + whoosh(rng, n, 500.0, 1500.0, 0.09, 0.05, 0.08, 0.25, 1.4))
    for k in range(3):
        y += metal(rng, n, rng.uniform(2500.0, 5500.0), rng.uniform(0.03, 0.06), 0.09, 0.04 + rng.uniform(0, 0.15),
                   click_amp=0.4)
    return room(y, rng, 0.25, 0.06, predelay=0.004)


def _zap(rng, n, t0, f0, f1, dur, amp):
    k = ns(dur)
    t = tvec(k)
    f = f0 * (f1 / f0) ** (t / dur)
    y = np.sin(2 * np.pi * np.cumsum(f) / 44100 + 3.0 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / 44100))
    return at(n, y * env_ad(k, 0.001, dur * 0.4), t0, amp)


def _crackle(rng, n, t0, dur, amp, rate=260.0, buzz_hz=110.0):
    """Electric crackle: gated buzz bursts + sparse bright sparks."""
    k = ns(dur)
    t = tvec(k)
    gate = (lp(dust(k, rng, 60.0, 0.4) != 0, 30.0, 1) > 0.002).astype(float)
    gate = lp(gate, 200.0, 1)
    buzz = lp(square(buzz_hz * (1 + 0.1 * rng.standard_normal()), k, 0.3) + 0.5 * saw(buzz_hz * 2.02, k), 3500.0, 2)
    sparks = hp(dust(k, rng, rate, 0.9), 2500.0, 2)
    sparks = sparks + 0.5 * bp(dust(k, rng, rate * 0.5, 0.9), 1500.0, 6000.0, 2)
    y = pk(buzz * gate) * 0.5 + pk(sparks) * 0.9
    return at(n, y * env_pts(k, [(0, 1.0), (dur * 0.5, 0.6), (dur, 0.0)]), t0, amp)


@variants("pl_hurt", 2, "Player hit: armor impact thud with an electric crackle (no voice)")
def pl_hurt(rng, i):
    n = ns(0.42)
    base = [1250.0, 1520.0][i - 1]
    y = (thump(n, 150.0, 62.0, 0.01, 0.03, 1.0, drive=2.2)
         + blast(rng, n, 200.0, 2800.0, 0.01, 0.04, 0.3, 1.1, attack=0.0004, color=-2.5)
         + metal(rng, n, base, 0.16, 0.3, 0.002, PLATE, click_amp=0.3)
         + _crackle(rng, n, 0.012, 0.3, 0.45, 240.0 + 60.0 * i, 100.0 + 20.0 * i)
         + _zap(rng, n, 0.006, 3200.0 - 400 * i, 700.0, 0.08, 0.22))
    return room(y, rng, 0.3, 0.07, hf=0.6)


@sound("pl_death", "Player death: impact then a glitching electronic power-down")
def pl_death(rng):
    dur = 1.25
    n = ns(dur)
    t = tvec(n)
    f = 30.0 + 190.0 * np.exp(-t / 0.32)
    tone = saw(f, n) * 0.6 + square(f * 0.5, n, 0.4) * 0.5 + sine(f * 2.0, n) * 0.3
    tone = tvf(tone, 250.0 + 4500.0 * np.exp(-t / 0.28), 1.5)
    tone *= env_pts(n, [(0, 0), (0.01, 1.0), (0.5, 0.75), (1.05, 0.25), (dur, 0.0)], "cos")
    # glitch: progressive bit/sample-rate reduction, with stutter repeats
    g = np.zeros(n)
    seg = [(0.0, 0.3, 16, 1), (0.3, 0.55, 7, 3), (0.55, 0.8, 5, 6), (0.8, dur, 4, 12)]
    for (a, b, bits, hold) in seg:
        s, e = ns(a), ns(b)
        g[s:e] = bitcrush(tone[s:e], bits, hold)
    g = lp(g, 9000.0, 2)
    st = g.copy()
    for (src, dst, L) in [(0.36, 0.42, 0.03), (0.36, 0.45, 0.03), (0.62, 0.7, 0.04), (0.62, 0.74, 0.04)]:
        a, b, k = ns(src), ns(dst), ns(L)
        st[b : b + k] = g[a : a + k] * np.hanning(k) + st[b : b + k] * (1 - np.hanning(k))
    hiss = hp(colored(n, rng, 0.0), 3000.0, 2) * env_ad(n, 0.002, 0.25) * 0.15
    impact = (thump(n, 140.0, 55.0, 0.012, 0.05, 1.0, drive=2.0)
              + blast(rng, n, 200.0, 3000.0, 0.012, 0.05, 0.3, 0.9, attack=0.0004)
              + _crackle(rng, n, 0.01, 0.35, 0.3))
    off = click(rng, n, 1.02, 0.25, 0.0006, 800.0, 5000.0) + thump(n, 90.0, 45.0, 0.02, 0.06, 0.35, t0=1.02)
    y = impact + pk(st) * 0.7 + hiss + off
    return room(y, rng, 0.6, 0.12, hf=0.5)


@sound("pl_heal", "Healing received: soft rising shimmer (major chord glide + sparkles)")
def pl_heal(rng):
    dur = 1.25
    n = ns(dur)
    t = tvec(n)
    glide = semi(-3.0 * np.exp(-t / 0.18))
    y = zeros(n)
    for j, (f, a) in enumerate([(587.33, 1.0), (739.99, 0.8), (880.0, 0.7), (1318.5, 0.45), (1760.0, 0.3)]):
        trem = 1 + 0.25 * np.sin(2 * np.pi * (6.0 + j * 1.3) * t + rng.uniform(0, 6.28))
        y += a * sine(f * glide * (1 + 0.002 * (j - 2)), n) * trem
    y *= env_pts(n, [(0, 0), (0.35, 1.0), (0.8, 0.7), (dur, 0.0)], "cos")
    sp = zeros(n)
    for k in range(14):
        t0 = 0.08 + k * 0.07 + rng.uniform(0, 0.03)
        if t0 > dur - 0.1:
            break
        f = rng.choice([1760.0, 2217.5, 2637.0, 3520.0, 4434.9])
        m = ns(0.25)
        s = ns(t0)
        seg = np.sin(2 * np.pi * f * tvec(m)) * env_ad(m, 0.003, 0.05)
        seg[-ns(0.01):] *= np.linspace(1, 0, ns(0.01))
        sp[s : s + m] += seg[: max(0, min(m, n - s))] * (0.25 + 0.2 * k / 14)
    air = whoosh(rng, n, 600.0, 4500.0, 0.55, 0.3, 0.4, 0.3, 1.6)
    out = pk(y) * 0.7 + sp * 0.5 + air
    return room(out, rng, 1.0, 0.2, hf=0.4)
