"""Ambience: stereo seamless city loop (everything built circularly: periodic noise, whole-cycle LFOs,
events placed with wrap-around, reverb applied on a tiled signal)."""
from __future__ import annotations

import numpy as np

from dsp import (SR, TAU, bell_gain, circular, convolve, hp_gain, lp, lp_gain, make_ir, ns, place,
                 shaped_noise, tvec, zeros)
from registry import sound


def _lfo(L, rng, cycles, depth):
    """Periodic smooth modulation from whole-cycle sines (cycles per loop)."""
    t = np.arange(L) / L
    m = sum(np.sin(TAU * c * t + rng.uniform(0, TAU)) * rng.uniform(0.5, 1.0) for c in cycles)
    m = m / (np.abs(m).max() + 1e-9)
    return 1.0 + depth * m


def _pan(x, p):
    a = (p + 1.0) * np.pi / 4.0
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1) * np.sqrt(2.0)


@sound("amb_city_loop", "Rooftop city ambience: distant hum, wind gusts, faint traffic passes, occasional birds", loop=True)
def amb_city_loop(rng):
    L = ns(20.0)
    t = tvec(L)
    out = zeros(L, True)
    # distant city hum / rumble (stereo, partially correlated)
    common = shaped_noise(L, rng, lambda f: lp_gain(f, 180.0, 2) * hp_gain(f, 28.0, 2))
    hum_l = common + 0.6 * shaped_noise(L, rng, lambda f: lp_gain(f, 220.0, 2) * hp_gain(f, 28.0, 2))
    hum_r = common + 0.6 * shaped_noise(L, rng, lambda f: lp_gain(f, 220.0, 2) * hp_gain(f, 28.0, 2))
    hmod = _lfo(L, rng, [1, 2, 3], 0.2)
    out += np.stack([hum_l, hum_r], axis=1) * hmod[:, None] * 0.32
    # very faint tonal drone of the city (ventilation / traffic)
    drone = (np.sin(TAU * 59.5 * t) + 0.5 * np.sin(TAU * 119.0 * t + 1.0) + 0.3 * np.sin(TAU * 88.25 * t)) * 0.02
    out += np.stack([drone, drone * 0.9], axis=1) * _lfo(L, rng, [1, 2], 0.4)[:, None]
    # wind: band noise with gusts (whole-cycle LFOs) and a slowly moving band
    for c, pan in [(0, -0.5), (1, 0.5)]:
        w_lo = shaped_noise(L, rng, lambda f: bell_gain(f, 450.0, 2.2))
        w_hi = shaped_noise(L, rng, lambda f: bell_gain(f, 1500.0, 1.8))
        g1 = _lfo(L, rng, [1, 2, 3, 5], 0.65) ** 2
        g2 = _lfo(L, rng, [2, 3, 7], 0.7) ** 2
        w = w_lo * g1 * 0.09 + w_hi * g2 * 0.035
        out[:, c] += w
    # faint traffic passes (wrap-around placement)
    for k, (tc, dur, direction, lvl) in enumerate([(2.5, 5.0, 1, 0.17), (8.2, 6.0, -1, 0.13), (13.0, 4.5, 1, 0.15),
                                                     (17.6, 5.5, -1, 0.12)]):
        n = ns(dur)
        u = np.linspace(-1, 1, n)
        env = np.exp(-(u / 0.45) ** 2)
        roar = shaped_noise(n, rng, lambda f: bell_gain(f, 420.0 + 120.0 * k, 2.4))
        eng_f = (95.0 + 12.0 * k) * (1.0 + 0.04 * direction * -np.tanh(u * 2.0))
        engine = np.sin(TAU * np.cumsum(eng_f) / SR) + 0.4 * np.sin(TAU * np.cumsum(eng_f * 2.0) / SR)
        car = (roar * 0.8 + engine * 0.15) * env * lvl
        car = lp(car, 1600.0, 2)
        p = np.clip(direction * u * 0.8, -0.8, 0.8)
        a = (p + 1.0) * np.pi / 4.0
        st = np.stack([car * np.cos(a), car * np.sin(a)], axis=1) * np.sqrt(2.0)
        place(out, st, ns(tc - dur / 2), wrap=True)
    # occasional birds: short FM chirp phrases, distant
    for (t0, pan, base) in [(4.1, -0.6, 3600.0), (11.7, 0.5, 4300.0), (16.2, -0.2, 3900.0)]:
        phrase = zeros(ns(0.9))
        tt = 0.0
        for j in range(int(rng.integers(3, 6))):
            m = ns(rng.uniform(0.05, 0.09))
            tm = np.arange(m) / SR
            f = base * (1.0 + rng.uniform(0.1, 0.35) * np.sin(np.pi * tm / tm[-1])) * (1 + 0.03 * j)
            ch = np.sin(TAU * np.cumsum(f) / SR + 0.8 * np.sin(TAU * 60.0 * tm)) * np.sin(np.pi * tm / tm[-1]) ** 2
            place(phrase, ch, ns(tt))
            tt += rng.uniform(0.09, 0.16)
        phrase = lp(phrase, 7000.0, 2) * 0.08
        place(out, _pan(phrase, pan), ns(t0), wrap=True)
    # outdoor space: gentle stereo reverb applied circularly (tail wraps into the start)
    ir = make_ir(1.6, rng, predelay=0.02, hf=0.7, stereo=True)

    def space(z):
        w = convolve(z, ir)[: len(z)]
        return z + 0.25 * w
    y = circular(out, space, reps=3)
    return circular(y, lambda z: lp(z, 12000.0, 2))
