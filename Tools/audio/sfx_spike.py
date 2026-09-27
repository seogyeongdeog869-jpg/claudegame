"""Spike (bomb) sounds: plant/defuse loops, planted, beep, defused, explosion, pickup/drop."""
from __future__ import annotations

import numpy as np

from dsp import (SR, TAU, bell_gain, circular, env_ad, env_pts, fit, limiter, lp, make_ir, ns, place, reverb,
                 saturate, saw, semi, shaped_noise, sine, square, sweep, tvec, tvf, zeros)
from fx import PLATE, blast, click, grit, metal, nwave, pk, room, sizzle, slap, tail, thump
from registry import sound

KEYS = [(697.0, 1209.0), (770.0, 1336.0), (852.0, 1477.0), (941.0, 1209.0), (770.0, 1477.0), (852.0, 1336.0)]


def _key_beep(rng, lo, hi, dur=0.065):
    n = ns(dur + 0.02)
    b = (sine(lo, n) + 0.8 * sine(hi, n)) * env_pts(n, [(0, 0), (0.003, 1.0), (dur, 0.85), (dur + 0.012, 0.0)], "cos")
    press = click(rng, n, 0.0, 0.5, 0.0004, 1500.0, 7000.0) + metal(rng, n, 3400.0, 0.012, 0.25, 0.0, click_amp=0.0)
    return b * 0.55 + press


@sound("spike_plant_loop", "Planting: keypad code beeps over a whirring arming mechanism", loop=True)
def spike_plant_loop(rng):
    L = ns(1.0)
    t = tvec(L)
    y = np.zeros(L)
    for k, t0 in enumerate([0.015, 0.265, 0.49, 0.745]):
        lo, hi = KEYS[k]
        place(y, _key_beep(rng, lo, hi), ns(t0), wrap=True)
    motor = (saw(120.0, L) + 0.5 * saw(180.0, L, 0.3)) * (0.7 + 0.3 * np.sin(TAU * 8.0 * t))
    motor = circular(motor, lambda z: lp(z, 900.0, 2))
    whirr = shaped_noise(L, rng, lambda f: bell_gain(f, 1600.0, 1.2)) * (0.6 + 0.4 * np.sin(TAU * 16.0 * t))
    ticks = np.zeros(L)
    for k in range(8):
        place(ticks, metal(rng, ns(0.03), 2600.0 + 200.0 * (k % 2), 0.01, 1.0, 0.0, click_amp=0.4), ns(0.0625 + k * 0.125),
              wrap=True)
    return pk(y) * 0.8 + pk(motor) * 0.18 + whirr * 0.035 + pk(ticks) * 0.12


@sound("spike_planted", "Spike planted: heavy latch clunk, lock click and a rising power-up hum")
def spike_planted(rng):
    dur = 2.0
    n = ns(dur)
    t = tvec(n)
    latch = (thump(n, 150.0, 60.0, 0.012, 0.06, 1.0, drive=2.0)
             + blast(rng, n, 150.0, 2500.0, 0.012, 0.04, 0.3, 0.9, attack=0.0005)
             + metal(rng, n, 820.0, 0.2, 0.5, 0.002, PLATE, click_amp=0.4)
             + metal(rng, n, 3300.0, 0.02, 0.6, 0.085, click_amp=0.6)
             + blast(rng, n, 500.0, 2500.0, 0.003, 0.0, 0.0, 0.3, t0=0.085, attack=0.0002))
    f = 70.0 * semi(24.0 * (1 - np.exp(-np.maximum(t - 0.1, 0) / 0.35)))
    pw = saw(f, n) + 0.6 * saw(f * 1.5, n, 0.25) + 0.4 * sine(f * 0.5, n)
    pw = tvf(pw, 200.0 + 3500.0 * (1 - np.exp(-np.maximum(t - 0.1, 0) / 0.3)) * np.exp(-np.maximum(t - 0.9, 0) / 0.5), 1.2)
    pw *= env_pts(n, [(0, 0), (0.1, 0.0), (0.4, 1.0), (1.0, 0.55), (dur, 0.0)], "cos")
    hum = (sine(280.0, n) + 0.4 * sine(560.0, n) + 0.3 * sine(46.7, n)) * env_pts(n, [(0, 0), (0.6, 0.0), (1.0, 1.0), (dur, 0.0)], "cos")
    arm = zeros(n)
    for t0, fr in [(1.05, 1760.0), (1.17, 2349.3)]:
        m = ns(0.09)
        place(arm, sine(fr, m) * env_pts(m, [(0, 0), (0.003, 1), (0.07, 0.8), (0.09, 0)], "cos"), ns(t0))
    y = latch + pk(pw) * 0.45 + pk(hum) * 0.18 + arm * 0.3
    return room(y, rng, 0.9, 0.14, hf=0.5)


@sound("spike_beep", "Spike countdown beep: single short clean tone")
def spike_beep(rng):
    n = ns(0.12)
    y = sine(2093.0, n) + 0.12 * sine(4186.0, n)
    return y * env_pts(n, [(0, 0), (0.004, 1.0), (0.09, 0.9), (0.115, 0.0), (0.12, 0.0)], "cos")


@sound("spike_defuse_loop", "Defusing: spinning electronic whirr with soft ticking", loop=True)
def spike_defuse_loop(rng):
    L = ns(1.0)
    t = tvec(L)
    wob = 1 + 0.03 * np.sin(TAU * 8.0 * t)
    tone = np.sin(TAU * np.cumsum(440.0 * wob) / SR + 1.2 * np.sin(TAU * 220.0 * t))
    tone += 0.5 * np.sin(TAU * np.cumsum(660.0 * wob) / SR)
    tone *= 0.65 + 0.35 * np.sin(TAU * 16.0 * t)
    whirr = shaped_noise(L, rng, lambda f: bell_gain(f, 2400.0, 1.0)) * (0.5 + 0.5 * np.sin(TAU * 24.0 * t) ** 2)
    motor = circular(saw(75.0, L) + saw(150.0, L, 0.5), lambda z: lp(z, 600.0, 2)) * (0.8 + 0.2 * np.sin(TAU * 4.0 * t))
    ticks = np.zeros(L)
    for k in range(4):
        place(ticks, metal(rng, ns(0.03), 3000.0, 0.012, 1.0, 0.0, click_amp=0.5), ns(0.125 + k * 0.25), wrap=True)
    return pk(tone) * 0.35 + whirr * 0.05 + pk(motor) * 0.3 + pk(ticks) * 0.25


@sound("spike_defused", "Spike defused: descending power-down with a release click and hiss")
def spike_defused(rng):
    dur = 1.5
    n = ns(dur)
    t = tvec(n)
    f = 55.0 + 385.0 * np.exp(-t / 0.35)
    tone = saw(f, n) + 0.6 * square(f * 0.5, n, 0.4) + 0.5 * sine(f * 2.0, n)
    tone = tvf(tone, 150.0 + 4000.0 * np.exp(-t / 0.3), 1.3) * env_pts(n, [(0, 0), (0.01, 1.0), (0.9, 0.35), (1.3, 0.0)], "cos")
    rel = (metal(rng, n, 2700.0, 0.03, 0.7, 1.05, click_amp=0.6) + thump(n, 160.0, 70.0, 0.01, 0.04, 0.5, t0=1.05)
           + blast(rng, n, 2000.0, 9000.0, 0.03, 0.2, 0.5, 0.3, t0=1.06, attack=0.005, color=0.0))
    blips = zeros(n)
    for t0, fr in [(0.02, 2349.3), (0.14, 1760.0), (0.26, 1174.7)]:
        m = ns(0.08)
        place(blips, sine(fr, m) * env_pts(m, [(0, 0), (0.003, 1), (0.06, 0.7), (0.08, 0)], "cos"), ns(t0))
    y = pk(tone) * 0.55 + rel + blips * 0.3
    return room(y, rng, 0.8, 0.14, hf=0.5)


@sound("spike_explode", "Spike detonation: massive crack, sub boom, energy shockwave, debris, long rolling tail")
def spike_explode(rng):
    dur = 4.0
    n = ns(dur)
    t = tvec(n)
    crack = nwave(n, 0.0014, 1.0) + sizzle(rng, n, 0.006, 1200.0, 1.0)
    boom = thump(n, 85.0, 26.0, 0.14, 0.9, 1.4, attack=0.002, drive=2.5)
    punch = thump(n, 160.0, 55.0, 0.02, 0.08, 1.0, drive=2.5)
    body = blast(rng, n, 40.0, 9000.0, 0.08, 0.7, 0.6, 1.5, attack=0.001, close_to=260.0, close_tau=0.45, color=-4.0)
    shock = np.sin(TAU * np.cumsum(sweep(1400.0, 55.0, n, tau=0.18)) / SR + 2.0 * np.sin(TAU * 90.0 * t))
    shock *= env_ad(n, 0.003, 0.35) * 0.35
    rumble = tail(rng, n, 0.05, 1.3, 1200.0, 120.0, 0.8, 0.7, attack=0.08)
    debris = grit(rng, n, 0.15, 2.6, 160.0, 700.0, 5000.0, 0.35, tau=0.8)
    clatter = zeros(n)
    for k in range(10):
        t0 = 0.3 + rng.exponential(0.5)
        if t0 > 3.0:
            continue
        clatter += metal(rng, n, rng.uniform(900.0, 3500.0), rng.uniform(0.05, 0.15), rng.uniform(0.04, 0.12), t0,
                         click_amp=0.4)
    core = saturate(crack + punch + body + shock, 1.8) + boom * 0.9
    y = core + rumble + debris + clatter
    y = slap(y, [(160, 0.35), (330, 0.28), (560, 0.2), (820, 0.14), (1150, 0.09), (1500, 0.06)], 1500.0, 60.0)
    ir = make_ir(3.2, rng, predelay=0.03, hf=0.7)
    y = fit(reverb(y, ir, 0.3), n)
    y = y * env_pts(n, [(0, 1.0), (2.6, 1.0), (dur, 0.0)], "cos")
    return limiter(pk(y) * 2.0, 0.0, 0.003, 0.02)


@sound("spike_pickup", "Spike picked up: mechanical grab and a short rising tech chirp")
def spike_pickup(rng):
    n = ns(0.45)
    y = (blast(rng, n, 200.0, 2000.0, 0.01, 0.0, 0.0, 0.6, attack=0.0005)
         + metal(rng, n, 1500.0, 0.06, 0.5, 0.005, PLATE, click_amp=0.4)
         + metal(rng, n, 3100.0, 0.02, 0.4, 0.07, click_amp=0.5))
    chirp = zeros(n)
    for t0, fr in [(0.12, 1318.5), (0.19, 1975.5)]:
        m = ns(0.07)
        place(chirp, sine(fr, m) * env_pts(m, [(0, 0), (0.003, 1), (0.05, 0.7), (0.07, 0)], "cos"), ns(t0))
    return room(y + chirp * 0.2, rng, 0.35, 0.1)


@sound("spike_drop", "Spike dropped: heavy thud, small bounce and a descending tech blip")
def spike_drop(rng):
    n = ns(0.6)
    y = zeros(n)
    for t0, a in [(0.002, 1.0), (0.16, 0.35)]:
        y += thump(n, 140.0, 55.0, 0.012, 0.05, 0.9 * a, t0=t0, drive=2.0)
        y += blast(rng, n, 150.0, 2500.0, 0.012, 0.03, 0.3, 0.8 * a, t0=t0, attack=0.0005)
        y += metal(rng, n, 950.0, 0.12, 0.35 * a, t0, PLATE, click_amp=0.4)
    blip = zeros(n)
    for t0, fr in [(0.06, 1975.5), (0.13, 1318.5)]:
        m = ns(0.07)
        place(blip, sine(fr, m) * env_pts(m, [(0, 0), (0.003, 1), (0.05, 0.7), (0.07, 0)], "cos"), ns(t0))
    return room(y + blip * 0.18, rng, 0.4, 0.1)
