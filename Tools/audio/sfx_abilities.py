"""Agent ability sounds (mono, 3D) + the ult-ready chime (stereo UI)."""
from __future__ import annotations

import numpy as np

from dsp import (SR, TAU, bell_gain, bp, circular, colored, dust, env_ad, env_pts, fit, hp, hp_gain, lp, lp_gain,
                 nf, ns, place, saturate, saw, semi, shaped_noise, sine, square, stft_filter, sweep, to_st, tvec,
                 tvf, zeros)
from fx import PRE, at, blast, click, cloth, grit, metal, nwave, pk, room, scrape, sizzle, thump, whoosh
from registry import sound
from synth import bell, glock, pad, ppdelay, riser, sub_boom, supersaw, verb


def _mix_room(rng, y, t60=0.8, wet=0.15, hf=0.5):
    return room(y, rng, t60, wet, predelay=0.012, hf=hf)


def _chimes(rng, n, t_start, t_end, count, notes, amp, t60=(0.15, 0.4), density_pow=1.0):
    """Scatter crystalline glock pings across [t_start, t_end] (density rising with density_pow>1)."""
    y = zeros(n)
    for k in range(count):
        u = rng.random() ** (1.0 / density_pow)
        t0 = t_start + (t_end - t_start) * u
        f = nf(notes[rng.integers(len(notes))]) * (1 + 0.003 * rng.standard_normal())
        g = glock(f, min(1.0, (n - ns(t0)) / SR), rng, rng.uniform(*t60))
        place(y, g * amp * rng.uniform(0.4, 1.0), ns(t0))
    return y


# --------------------------------------------------------------------------- throwables
@sound("abl_throw", "Ability throw: arm whoosh with a small release click")
def abl_throw(rng):
    n = ns(0.36)
    y = (whoosh(rng, n, 500.0, 1900.0, 0.1, 0.045, 0.06, 1.0, 1.2)
         + whoosh(rng, n, 200.0, 450.0, 0.1, 0.05, 0.05, 0.3, 1.5)
         + metal(rng, n, 3300.0, 0.02, 0.25, 0.1, click_amp=0.5)
         + cloth(rng, n, 0.0, 0.18, 0.18))
    return _mix_room(rng, y, 0.3, 0.06)


@sound("abl_bounce", "Thrown orb bouncing: glassy metallic clink with a small knock")
def abl_bounce(rng):
    n = ns(0.3)
    y = (metal(rng, n, 2950.0, 0.14, 1.0, PRE, np.array([1.0, 1.5, 2.21, 2.93, 3.8]), jitter=0.01, tilt=0.3,
               click_amp=0.5)
         + thump(n, 260.0, 140.0, 0.006, 0.012, 0.45, drive=1.3)
         + blast(rng, n, 500.0, 3000.0, 0.003, 0.0, 0.0, 0.3, attack=0.0002))
    return _mix_room(rng, y, 0.35, 0.08)


@sound("abl_smoke_deploy", "Smoke deploy: canister pop, airy whoomph, long pressurized hiss")
def abl_smoke_deploy(rng):
    dur = 1.5
    n = ns(dur)
    t = tvec(n)
    pop = click(rng, n, 0.002, 0.6, 0.0006, 1500.0, 8000.0) + blast(rng, n, 300.0, 2000.0, 0.008, 0.0, 0.0, 0.5, t0=0.002)
    whoomph = (thump(n, 95.0, 50.0, 0.05, 0.14, 0.55, t0=0.01, attack=0.012, drive=1.3)
               + blast(rng, n, 60.0, 500.0, 0.12, 0.3, 0.5, 0.8, t0=0.01, attack=0.03, color=-5.0))
    hs = colored(n, rng, -1.0)
    hs = stft_filter(hs, lambda f, tt: hp_gain(f, 1800.0, 2) * lp_gain(f, 11000.0 - 5000.0 * np.clip(tt / dur, 0, 1), 2))
    flutter = 1 + 0.15 * lp(rng.standard_normal(n), 12.0, 2) / 0.02
    hiss = hs * env_pts(n, [(0, 0), (0.05, 1.0), (0.45, 0.8), (1.0, 0.45), (dur, 0.0)], "cos") * np.clip(flutter, 0.5, 1.5)
    air = whoosh(rng, n, 400.0, 1600.0, 0.25, 0.12, 0.5, 0.5, 1.6)
    y = pop + whoomph + pk(hiss) * 0.45 + air
    return _mix_room(rng, y, 0.9, 0.14)


@sound("abl_flash_warn", "Flash about to pop: short rising electric whine")
def abl_flash_warn(rng):
    dur = 0.3
    n = ns(dur)
    t = tvec(n)
    f = 1100.0 * (4400.0 / 1100.0) ** ((t / dur) ** 1.4)
    tone = np.sin(TAU * np.cumsum(f) / SR + 0.6 * np.sin(TAU * np.cumsum(f * 2.0) / SR))
    tone += 0.3 * np.sin(TAU * np.cumsum(f * 1.5) / SR)
    shimmer = hp(colored(n, rng, 0.0), 5000.0, 2) * 0.08
    env = env_pts(n, [(0, 0), (0.03, 0.35), (dur * 0.85, 1.0), (dur, 0.9)], "cos")
    return (tone * 0.8 + shimmer) * env


@sound("abl_flash_pop", "Flash detonation: sharp bright burst with a crystalline ringing tail")
def abl_flash_pop(rng):
    dur = 1.2
    n = ns(dur)
    t = tvec(n)
    burst = (nwave(n, 0.0004, 1.0) + sizzle(rng, n, 0.003, 2500.0, 1.0)
             + blast(rng, n, 2000.0, 14000.0, 0.02, 0.08, 0.3, 1.0, attack=0.0003, color=0.0)
             + thump(n, 220.0, 85.0, 0.008, 0.03, 0.6, drive=1.8))
    ring = metal(rng, n, 3050.0, 1.0, 0.45, 0.002, np.array([1.0, 1.51, 2.03, 2.6]), jitter=0.0, tilt=0.2,
                 decay_tilt=0.4, click_amp=0.0)
    whine = sine(4150.0 * (1 - 0.01 * t), n) * env_pts(n, [(0, 0), (0.05, 1.0), (dur, 0.0)]) * 0.12
    y = burst + ring + whine
    return _mix_room(rng, y, 1.0, 0.18, 0.3)


# --------------------------------------------------------------------------- fire
def _crackle_events(rng, n, rate, amp, lo=900.0, hi=6000.0, wrap=False):
    """Fire crackle: pops (short resonant clicks) + occasional snaps; placed circularly if wrap."""
    y = np.zeros(n)
    k = rng.poisson(rate * n / SR)
    for _ in range(k):
        L = ns(rng.uniform(0.004, 0.02))
        e = rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4))
        f = rng.uniform(lo, hi)
        pop = bp(e, f * 0.7, f * 1.4, 1)
        place(y, pop * np.exp(rng.normal(0, 0.6)) * amp, rng.integers(0, n), wrap=wrap)
    for _ in range(max(1, k // 12)):
        L = ns(rng.uniform(0.02, 0.05))
        e = rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 6))
        snap = bp(e, 400.0, 2500.0, 1) * 2.0
        place(y, snap * amp * rng.uniform(0.5, 1.2), rng.integers(0, n), wrap=wrap)
    return y


def _periodic_lfo(n, rng, fmin, fmax, count, depth):
    """Smooth random-ish modulation made only of whole-cycle sines (periodic over n samples)."""
    L = n / SR
    t = tvec(n)
    m = np.zeros(n)
    for _ in range(count):
        cyc = rng.integers(max(1, int(fmin * L)), max(2, int(fmax * L)) + 1)
        m += np.sin(TAU * cyc / L * t + rng.uniform(0, TAU)) / count
    return 1.0 + depth * m / (np.abs(m).max() + 1e-9)


@sound("abl_fire_ignite", "Fire ignition: rushing 'fwoomp' that blooms into crackling flame")
def abl_fire_ignite(rng):
    dur = 1.0
    n = ns(dur)
    t = tvec(n)
    roar = colored(n, rng, -4.0)
    roar = tvf(roar, 250.0 + 3200.0 * (1 - np.exp(-t / 0.08)) * np.exp(-t / 0.5), 0.8)
    roar *= env_pts(n, [(0, 0), (0.07, 1.0), (0.35, 0.6), (dur, 0.2)], "cos")
    flutter = 1 + 0.35 * lp(rng.standard_normal(n), 14.0, 2) / 0.03
    roar *= np.clip(flutter, 0.3, 1.8)
    thud = thump(n, 85.0, 45.0, 0.04, 0.2, 0.6, t0=0.01, attack=0.02, drive=1.3)
    rush = whoosh(rng, n, 300.0, 2500.0, 0.08, 0.04, 0.25, 0.6, 1.8)
    cr = _crackle_events(rng, n, 55.0, 1.0) * env_pts(n, [(0, 0), (0.15, 0.4), (0.4, 1.0), (dur, 0.8)])
    y = pk(roar) * 0.9 + thud + rush + pk(cr) * 0.35
    return _mix_room(rng, y, 0.6, 0.1, 0.6)


@sound("abl_fire_loop", "Burning fire zone: roaring flame bed with crackles and pops", loop=True)
def abl_fire_loop(rng):
    L = ns(3.0)
    roar = shaped_noise(L, rng, lambda f: lp_gain(f, 700.0, 2) * hp_gain(f, 60.0, 2) * (np.maximum(f, 20) / 300.0) ** -0.3)
    roar *= _periodic_lfo(L, rng, 0.6, 3.0, 5, 0.35)
    mid = shaped_noise(L, rng, lambda f: bell_gain(f, 1100.0, 1.8))
    mid *= _periodic_lfo(L, rng, 6.0, 14.0, 6, 0.6) * _periodic_lfo(L, rng, 0.7, 2.0, 3, 0.4)
    hiss = shaped_noise(L, rng, lambda f: hp_gain(f, 4000.0, 2) * lp_gain(f, 11000.0, 2)) * _periodic_lfo(L, rng, 3.0, 9.0, 4, 0.5)
    cr = _crackle_events(rng, L, 70.0, 1.0, wrap=True)
    y = roar * 0.55 + mid * 0.22 + hiss * 0.06 + pk(cr) * 0.9
    y = circular(y, lambda z: lp(z, 12000.0, 2))
    return y


# --------------------------------------------------------------------------- movement abilities
@sound("abl_dash", "Dash: fast wind whoosh with a thin electric zip")
def abl_dash(rng):
    dur = 0.5
    n = ns(dur)
    t = tvec(n)
    w = whoosh(rng, n, 450.0, 2600.0, 0.11, 0.045, 0.12, 1.0, 1.1, bw1=1.8)
    low = whoosh(rng, n, 180.0, 380.0, 0.1, 0.05, 0.12, 0.45, 1.6)
    zf = 2400.0 * (6200.0 / 2400.0) ** np.clip(t / 0.12, 0, 1)
    zip_ = np.sin(TAU * np.cumsum(zf) / SR) * env_pts(n, [(0, 0), (0.02, 1.0), (0.13, 0.0)], "cos") * 0.12
    return _mix_room(rng, w + low + zip_ + click(rng, n, 0.0, 0.1, 0.0005, 2000.0, 9000.0), 0.4, 0.08)


@sound("abl_updraft", "Updraft: low whoomph and a rising burst of wind")
def abl_updraft(rng):
    dur = 0.8
    n = ns(dur)
    t = tvec(n)
    base = (thump(n, 75.0, 40.0, 0.05, 0.18, 0.8, attack=0.01, drive=1.3)
            + blast(rng, n, 60.0, 600.0, 0.08, 0.2, 0.5, 0.7, attack=0.02, color=-4.0))
    rise = whoosh(rng, n, 350.0, 5200.0, 0.33, 0.14, 0.2, 1.0, 1.3, bw1=1.9)
    wf = 280.0 * (1150.0 / 280.0) ** np.clip(t / 0.45, 0, 1)
    whistle = np.sin(TAU * np.cumsum(wf) / SR) * env_pts(n, [(0, 0), (0.1, 0.4), (0.35, 1.0), (0.6, 0.0)], "cos") * 0.1
    y = base + rise + whistle + cloth(rng, n, 0.0, 0.3, 0.15)
    return _mix_room(rng, y, 0.6, 0.1)


# --------------------------------------------------------------------------- barrier / crystal
PENTA = ["D6", "E6", "F#6", "A6", "B6", "D7", "E7", "F#7", "A7"]


@sound("abl_wall_build", "Barrier forming: rising crystalline chimes over a building rumble, ends in a lock")
def abl_wall_build(rng):
    dur = 1.25
    n = ns(dur)
    t = tvec(n)
    rumble = colored(n, rng, -5.0, 30.0, 400.0) * env_pts(n, [(0, 0), (0.9, 1.0), (1.02, 0.4), (dur, 0.0)], "cos")
    grind = hp(colored(n, rng, 0.0), 4000.0, 2)
    grind *= np.abs(lp(dust(n, rng, 1800.0, 0.8), 700.0, 1)) * env_pts(n, [(0, 0), (0.95, 1.0), (1.02, 0.0)])
    tone_f = 147.0 * semi(12.0 * np.clip(t / 1.0, 0, 1) ** 1.5)
    tone = lp(saw(tone_f, n), 900.0, 2) * env_pts(n, [(0, 0), (0.8, 0.6), (1.0, 0.0)], "cos")
    ch = _chimes(rng, n, 0.02, 0.98, 34, PENTA, 0.5, (0.12, 0.35), density_pow=2.2)
    lock = (glock(nf("D6"), dur - 1.0, rng, 0.8) + glock(nf("A6"), dur - 1.0, rng, 0.6)
            + 0.6 * glock(nf("D7"), dur - 1.0, rng, 0.5))
    y = (pk(rumble) * 0.45 + pk(grind) * 0.12 + pk(tone) * 0.15 + pk(ch) * 0.55
         + at(n, lock, 1.0, 0.6) + thump(n, 180.0, 70.0, 0.01, 0.05, 0.6, t0=1.0, drive=1.5)
         + click(rng, n, 1.0, 0.4, 0.0005, 2000.0, 10000.0))
    return _mix_room(rng, y, 0.9, 0.16, 0.35)


@sound("abl_wall_break", "Barrier shattering: heavy crash and a cascade of crystal shards")
def abl_wall_break(rng):
    dur = 1.0
    n = ns(dur)
    y = (nwave(n, 0.0008, 0.8) + sizzle(rng, n, 0.004, 1500.0, 1.0)
         + blast(rng, n, 700.0, 12000.0, 0.02, 0.08, 0.3, 1.0, attack=0.0003, color=-1.0)
         + thump(n, 160.0, 60.0, 0.015, 0.06, 0.9, drive=2.0)
         + grit(rng, n, 0.005, 0.5, 400.0, 600.0, 3500.0, 0.3, tau=0.15))
    for k in range(64):
        t0 = 0.004 + rng.exponential(0.12)
        if t0 > 0.8:
            continue
        f = rng.uniform(2200.0, 9500.0)
        y += metal(rng, n, f, rng.uniform(0.05, 0.22), rng.uniform(0.1, 0.35) * np.exp(-t0 / 0.3), t0,
                   np.array([1.0, 1.41, 2.3]), jitter=0.02, click_amp=0.3, click_lo=4000.0)
    return _mix_room(rng, y, 0.8, 0.16, 0.35)


# --------------------------------------------------------------------------- support
@sound("abl_heal", "Heal cast: warm major-chord swell with soft shimmering sparkles")
def abl_heal(rng):
    dur = 1.5
    n = ns(dur)
    t = tvec(n)
    lift = semi(-2.0 * np.exp(-t / 0.2))
    y = zeros(n)
    for j, (name, a) in enumerate([("D4", 1.0), ("A4", 0.8), ("D5", 0.7), ("F#5", 0.6), ("A5", 0.4), ("E6", 0.25)]):
        f = nf(name) * lift
        v = sine(f, n) + 0.25 * sine(f * 2.0, n)
        y += a * v * (1 + 0.2 * np.sin(TAU * (4.5 + 0.7 * j) * t))
    y = lp(y, 3500.0, 2) * env_pts(n, [(0, 0), (0.3, 1.0), (0.9, 0.8), (dur, 0.0)], "cos")
    sp = _chimes(rng, n, 0.1, 1.2, 16, ["D6", "F#6", "A6", "D7", "F#7"], 0.3, (0.2, 0.5))
    air = whoosh(rng, n, 500.0, 3000.0, 0.4, 0.25, 0.5, 0.25, 1.8)
    return _mix_room(rng, pk(y) * 0.8 + sp + air, 1.2, 0.22, 0.4)


@sound("abl_slow_deploy", "Slow orb burst: low sub pulses under a fizzing, crackling field")
def abl_slow_deploy(rng):
    dur = 1.0
    n = ns(dur)
    t = tvec(n)
    hit = thump(n, 130.0, 45.0, 0.02, 0.08, 0.9, drive=2.0) + blast(rng, n, 150.0, 1500.0, 0.02, 0.0, 0.0, 0.5)
    pulse = sine(52.0, n) * (0.5 + 0.5 * np.cos(TAU * 5.0 * t)) ** 2 * env_ad(n, 0.02, 0.35)
    fz = bp(colored(n, rng, 0.0), 2500.0, 10000.0, 2) * (0.6 + 0.4 * np.sin(TAU * 31.0 * t))
    fz = fz + 1.5 * hp(dust(n, rng, 500.0, 0.9), 3000.0, 2)
    fz *= env_pts(n, [(0, 0), (0.04, 1.0), (0.6, 0.6), (dur, 0.0)], "cos")
    gloop = np.sin(TAU * np.cumsum(sweep(900.0, 180.0, n, tau=0.12)) / SR) * env_ad(n, 0.002, 0.12) * 0.25
    y = hit * 0.8 + pk(pulse) * 0.6 + pk(fz) * 0.75 + gloop
    return _mix_room(rng, y, 0.6, 0.12)


@sound("abl_reveal_ping", "Recon pulse: sonar ping with receding echoes")
def abl_reveal_ping(rng):
    dur = 1.2
    n = ns(dur)
    t = tvec(n)
    f = 1245.0 * (1 - 0.015 * (1 - np.exp(-t / 0.2)))

    def ping(scale=1.0, bright=1.0):
        p = np.sin(TAU * np.cumsum(f) / SR + 0.5 * bright * np.exp(-t / 0.05) * np.sin(TAU * np.cumsum(f * 2.0) / SR))
        p += 0.3 * np.sin(TAU * np.cumsum(f * 2.0) / SR) * np.exp(-t / 0.15)
        return p * env_ad(n, 0.002, 0.28) * scale
    y = ping()
    for k, (d, g) in enumerate([(0.2, 0.42), (0.4, 0.22), (0.6, 0.1)]):
        e = lp(ping(g, 0.5), 3000.0 / (k + 1), 2)
        y[ns(d):] += e[: n - ns(d)]
    y += thump(n, 140.0, 70.0, 0.01, 0.04, 0.35, drive=1.3)
    y += whoosh(rng, n, 2500.0, 700.0, 0.03, 0.01, 0.2, 0.15, 1.5)
    return _mix_room(rng, y, 1.3, 0.2, 0.4)


@sound("abl_nearsight", "Nearsight wave: dark, low whoosh with a dissonant shadowy drone")
def abl_nearsight(rng):
    dur = 1.2
    n = ns(dur)
    t = tvec(n)
    w = whoosh(rng, n, 160.0, 700.0, 0.42, 0.25, 0.35, 1.0, 1.6)
    drone = saw(nf("D2"), n) + saw(nf("D#2") * 1.002, n) + 0.6 * saw(nf("A1"), n)
    drone = tvf(drone, 180.0 + 500.0 * env_pts(n, [(0, 0), (0.45, 1.0), (dur, 0.1)], "cos"), 1.2)
    drone *= env_pts(n, [(0, 0), (0.45, 1.0), (0.8, 0.5), (dur, 0.0)], "cos")
    sub = sine(36.7, n) * env_pts(n, [(0, 0), (0.4, 1.0), (dur, 0.0)], "cos")
    hiss = bp(colored(n, rng, -2.0), 800.0, 3000.0, 2) * env_pts(n, [(0, 0), (0.4, 1.0), (0.5, 0.2), (dur, 0.0)], "cos")
    y = pk(w) + pk(drone) * 0.45 + sub * 0.35 + pk(hiss) * 0.12
    return _mix_room(rng, y, 1.4, 0.22, 0.7)


# --------------------------------------------------------------------------- blades / ultimates
@sound("abl_knife_throw", "Energy knife throw: sharp whoosh with a zinging blade")
def abl_knife_throw(rng):
    n = ns(0.32)
    t = tvec(n)
    w = whoosh(rng, n, 1500.0, 4200.0, 0.05, 0.02, 0.06, 1.0, 1.0)
    zing = np.sin(TAU * np.cumsum(sweep(5200.0, 2600.0, n, tau=0.08)) / SR) * env_ad(n, 0.002, 0.07) * 0.35
    zing += 0.5 * np.sin(TAU * np.cumsum(sweep(3100.0, 1700.0, n, tau=0.08)) / SR) * env_ad(n, 0.002, 0.05) * 0.35
    y = w + zing + click(rng, n, 0.0, 0.3, 0.0004, 2500.0, 12000.0)
    return _mix_room(rng, y, 0.35, 0.08)


@sound("abl_knife_ready", "Energy blades materialize: ascending metallic shings over an electric hum")
def abl_knife_ready(rng):
    dur = 1.0
    n = ns(dur)
    t = tvec(n)
    y = zeros(n)
    for k, (t0, base) in enumerate([(0.06, 2050.0), (0.2, 2450.0), (0.34, 2900.0)]):
        y += metal(rng, n, base, 0.45, 0.55, t0, np.array([1.0, 1.34, 2.07, 2.74, 3.51]), jitter=0.0, tilt=0.2,
                   decay_tilt=0.5, click_amp=0.5, click_lo=4000.0)
        y += scrape(rng, n, t0 - 0.05, 0.06, 2500.0, 10000.0, 0.25, rough=0.3, shape=(0.8, 0.95))
    hum = tvf(saw(110.0, n) + saw(110.6, n), 300.0 + 2500.0 * np.clip(t / 0.5, 0, 1), 0.8)
    hum *= env_pts(n, [(0, 0), (0.4, 1.0), (0.6, 0.6), (dur, 0.0)], "cos")
    crack = hp(dust(n, rng, 180.0, 0.9), 2500.0, 2) * env_pts(n, [(0, 0), (0.1, 1.0), (0.6, 0.3), (dur, 0.0)])
    chime = glock(nf("E7"), dur - 0.5, rng, 0.5)
    y = y + pk(hum) * 0.18 + pk(crack) * 0.3 + at(n, chime, 0.5, 0.25)
    return _mix_room(rng, y, 0.8, 0.15, 0.4)


@sound("abl_orbital_charge", "Orbital strike charging: rising, accelerating energy build (2.5 s)")
def abl_orbital_charge(rng):
    dur = 2.5
    n = ns(dur)
    t = tvec(n)
    u = t / dur
    f = 55.0 * 4.0 ** (u ** 1.3)
    tone = supersaw(f, n, rng, 5, 14.0, 0.0).mean(axis=1)
    tone = tvf(tone, 250.0 + 6000.0 * u ** 2, 2.0)
    rate = 4.0 + 22.0 * u ** 1.5
    trem = 0.6 + 0.4 * np.sin(TAU * np.cumsum(rate) / SR)
    tone *= trem * (0.15 + 0.85 * u ** 1.2)
    rz = riser(rng, dur, 300.0, 8000.0, tone=False, curve=1.6)
    sub = sine(40.0 + 20.0 * u, n) * u ** 1.5
    zap = hp(dust(n, rng, 40.0 + 200.0 * 0.5, 0.9), 3000.0, 2) * u ** 2
    y = pk(tone) * 0.7 + pk(rz) * 0.45 + sub * 0.35 + pk(zap) * 0.15
    return y * env_pts(n, [(0, 0), (0.1, 1.0), (dur, 1.0)])


@sound("abl_orbital_beam", "Orbital laser beam: steady searing buzz with sub rumble and crackle", loop=True)
def abl_orbital_beam(rng):
    L = ns(2.0)
    t = tvec(L)
    wob = 1 + 0.012 * np.sin(TAU * 4.0 * t) + 0.006 * np.sin(TAU * 7.5 * t + 1.0)
    core = (saw(110.0 * wob, L) + saw(110.5 * wob, L, 0.37) + 0.7 * saw(165.0 * wob, L, 0.61)
            + 0.5 * square(55.0 * wob, L, 0.5, 0.2))
    core = circular(core, lambda z: lp(z, 2600.0, 2))
    core *= 1 + 0.2 * np.sin(TAU * 15.0 * t)
    sizz = shaped_noise(L, rng, lambda f: bell_gain(f, 5500.0, 2.0)) * (0.7 + 0.3 * np.sin(TAU * 30.0 * t + 0.5))
    rumble = shaped_noise(L, rng, lambda f: lp_gain(f, 110.0, 2) * hp_gain(f, 25.0, 2))
    cr = np.zeros(L)
    for _ in range(90):
        Lc = ns(rng.uniform(0.002, 0.008))
        e = rng.standard_normal(Lc) * np.exp(-np.arange(Lc) / (Lc / 4))
        place(cr, hp(e, 2500.0, 1) * rng.uniform(0.3, 1.0), rng.integers(0, L), wrap=True)
    y = pk(core) * 0.6 + sizz * 0.07 + rumble * 0.25 + pk(cr) * 0.25
    return circular(y, lambda z: saturate(z, 1.4, os=2))


@sound("abl_revive", "Revive: rising major chord and ascending sparkles blooming to a bright finish")
def abl_revive(rng):
    dur = 2.0
    n = ns(dur)
    t = tvec(n)
    y = zeros(n)
    for name in ["D3", "A3", "D4", "F#4", "A4", "D5"]:
        p = pad(nf(name), 1.6, rng, 0.8, 0.4, 1200.0, 12.0, 5).mean(axis=1)
        y += fit(p, n)
    y = tvf(y, 600.0 + 4000.0 * np.clip(t / 1.5, 0, 1) ** 1.5, 0.9) * env_pts(n, [(0, 0), (1.5, 1.0), (dur, 0.0)], "cos")
    arp = ["D5", "F#5", "A5", "D6", "F#6", "A6", "D7", "F#7"]
    sp = zeros(n)
    for j, name in enumerate(arp):
        t0 = 0.15 + j * 0.17
        place(sp, glock(nf(name), dur - t0, rng, 0.7) * (0.3 + 0.08 * j), ns(t0))
    bloom = sum(glock(nf(nm_), 0.45, rng, 0.9) for nm_ in ["D6", "A6", "D7"])
    rz = riser(rng, 1.5, 400.0, 6000.0, tone=False, curve=2.0)
    out = pk(y) * 0.6 + pk(sp) * 0.5 + at(n, bloom, 1.55, 0.45) + at(n, rz, 0.05, 0.2)
    out += thump(n, 160.0, 70.0, 0.01, 0.08, 0.35, t0=1.55, drive=1.3)
    return _mix_room(rng, out, 1.6, 0.25, 0.4)


@sound("abl_rekindle", "Rekindle: sucking fire swell, ignition burst and a rising fiery tone")
def abl_rekindle(rng):
    dur = 1.5
    n = ns(dur)
    t = tvec(n)
    swell = colored(n, rng, -3.0)
    swell = tvf(swell, 300.0 + 3000.0 * np.clip(t / 0.6, 0, 1) ** 2, 0.9)
    swell *= env_pts(n, [(0, 0), (0.6, 1.0), (0.62, 0.3), (dur, 0.0)], "cos")
    burst = (thump(n, 110.0, 45.0, 0.03, 0.2, 0.9, t0=0.6, drive=2.0)
             + blast(rng, n, 150.0, 5000.0, 0.03, 0.2, 0.5, 1.0, t0=0.6, attack=0.002, close_to=900.0, close_tau=0.2))
    f = 180.0 * semi(19.0 * np.clip((t - 0.55) / 0.8, 0, 1) ** 0.7)
    rise = tvf(saw(f, n) + saw(f * 1.5, n), 800.0 + 3000.0 * np.clip((t - 0.6) / 0.6, 0, 1), 1.5)
    rise *= env_pts(n, [(0, 0), (0.55, 0.0), (0.7, 1.0), (1.2, 0.5), (dur, 0.0)], "cos")
    cr = _crackle_events(rng, n, 60.0, 1.0) * env_pts(n, [(0, 0), (0.6, 0.2), (0.7, 1.0), (dur, 0.3)])
    y = pk(swell) * 0.7 + burst + pk(rise) * 0.3 + pk(cr) * 0.35
    return _mix_room(rng, y, 1.0, 0.16, 0.6)


@sound("abl_ult_cast", "Ultimate cast: heavy impact, outward energy whoosh and a shimmering minor chord")
def abl_ult_cast(rng):
    dur = 1.5
    n = ns(dur)
    t = tvec(n)
    hit = (fit(pk(sub_boom(1.0, 120.0, 46.0, 0.05, 0.18, 1.6)), n) * 0.55 + nwave(n, 0.0006, 0.6)
           + blast(rng, n, 300.0, 9000.0, 0.02, 0.12, 0.4, 0.9, attack=0.0005, close_to=1200.0, close_tau=0.1))
    out = whoosh(rng, n, 4000.0, 400.0, 0.05, 0.02, 0.4, 0.7, 1.4, bw1=2.0)
    chord = zeros(n)
    for name in ["D4", "A4", "D5", "F5", "A5"]:
        s = supersaw(nf(name), n, rng, 5, 16.0, 0.0).mean(axis=1)
        chord += s
    chord = tvf(chord, 5000.0 * np.exp(-t / 0.4) + 700.0, 0.9) * env_pts(n, [(0, 0), (0.02, 1.0), (0.5, 0.5), (dur, 0.0)], "cos")
    fm = np.sin(TAU * np.cumsum(sweep(2000.0, 300.0, n, tau=0.25)) / SR + 3.0 * np.sin(TAU * 170.0 * t)) * env_ad(n, 0.01, 0.2)
    y = hit + out + pk(chord) * 0.4 + fm * 0.12
    return _mix_room(rng, y, 1.4, 0.22, 0.5)


@sound("abl_equip", "Ability equip: short two-tone tech beep")
def abl_equip(rng):
    n = ns(0.2)
    t = tvec(n)
    b1 = (square(1760.0, n, 0.5) * 0.15 + sine(1760.0, n)) * env_ad(n, 0.002, 0.018) * (t < 0.06)
    b2 = at(n, (square(2349.3, n, 0.5) * 0.15 + sine(2349.3, n)) * env_ad(n, 0.002, 0.03), 0.065)
    y = lp(b1 + b2, 7000.0, 2) + click(rng, n, 0.0, 0.3, 0.0004, 2500.0, 10000.0)
    return _mix_room(rng, y, 0.25, 0.08, 0.4)


@sound("ui_ult_ready", "Ultimate ready: shimmering three-note bell arpeggio (stereo)")
def ui_ult_ready(rng):
    dur = 1.4
    n = ns(dur)
    y = zeros(n, True)
    for j, (name, pan) in enumerate([("D6", -0.5), ("A6", 0.5), ("D7", 0.0), ("F#7", 0.3)]):
        g = glock(nf(name), dur, rng, 0.9) + 0.3 * bell(nf(name), dur, rng, 0.6, 3.5, 1.0, 0.03)
        place(y, to_st(g * (0.55 if j < 3 else 0.25), pan), ns(0.09 * j))
    y = ppdelay(y, 0.18, 0.35, 4, 0.2, 6000.0)
    y = verb(y, 1.6, 0.22, 0.02, 0.4)
    return fit(y, n)
