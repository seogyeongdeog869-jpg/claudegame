"""Weapon sounds: gunshots (layered), handling / mechanical foley, knife, casings."""
from __future__ import annotations

import numpy as np

from dsp import colored, compress, db2a, env_ad, env_pts, limiter, lp, ns, saturate, sine, sweep, tvec, tvf, zeros
from fx import (METAL, PRE, TUBE, at, blast, clack, click, cloth, metal, nwave, pk, room, scrape, sizzle, slap,
                tail, thump, whoosh)
from registry import sound, variants


# =========================================================================== gunshot engine
def _lv(d):
    return db2a(d.get("db", 0.0))


def gunshot(rng, dur, *, nw=None, crack=None, snap=None, body=None, thump_p=None, punch=None, boom=None,
            mech=(), tail_p=None, slaps=(), slap_lp=3000.0, t60=0.8, wet=0.15, hf=0.6, drive=1.5,
            push=4.0, extra=None, dbg=None, comp=None):
    """Layered gunshot. Each layer is peak-normalized then scaled by its 'db' level.
    nw     : N-wave muzzle/supersonic snap            dict(dur, db)
    crack  : very short bright noise burst            dict(tau, hp, db, scatter=[(dt, db_rel)])
    snap   : mid-band crack body (1-5 kHz, ~5-10 ms)  dict(lo, hi, tau, db)
    body   : blast noise, two-stage decay, closing LP dict(lo, hi, tau1, tau2, mix2, close_to, close_tau, db)
    thump_p: pitch-dropping sine punch                dict(f0, f1, ptau, atau, drive, db)
    punch  : upper-bass knock                         dict(f0, f1, ptau, atau, db)
    boom   : long sub layer (kept clean)              dict(f0, f1, ptau, atau, db)
    mech   : action clacks                            [(t0, base_hz, t60, db), ...]
    tail_p : darkening environment rumble             dict(tau, lp0, lp1, lp_tau, db)
    Bus: saturate(core) + mech + boom + tail -> slap-back -> room -> +push dB into a look-ahead limiter.
    """
    n = ns(dur)
    core = zeros(n)
    L = {} if dbg is None else dbg

    def add(name, layer):
        L[name] = L.get(name, 0) + layer
        return layer
    if nw:
        core += add("nw", nwave(n, nw["dur"], _lv(nw)))
    if crack:
        core += add("crack", sizzle(rng, n, crack["tau"], crack["hp"], _lv(crack)))
        for (dt, rel) in crack.get("scatter", ()):
            core += add("crack", sizzle(rng, n, crack["tau"] * 0.8, crack["hp"] * 1.2, _lv(crack) * db2a(rel), PRE + dt))
    if snap:
        core += add("snap", blast(rng, n, snap["lo"], snap["hi"], snap["tau"], 0.0, 0.0, _lv(snap), attack=0.0002, color=0.0))
    if body:
        core += add("body", blast(rng, n, body["lo"], body["hi"], body["tau1"], body.get("tau2", 0.0), body.get("mix2", 0.3),
                      _lv(body), t0=PRE + body.get("delay", 0.0012), close_to=body.get("close_to"),
                      close_tau=body.get("close_tau", 0.03),
                      color=body.get("color", -2.0)))
    if thump_p:
        core += add("thump", thump(n, thump_p["f0"], thump_p["f1"], thump_p["ptau"], thump_p["atau"], _lv(thump_p),
                                   drive=thump_p.get("drive", 2.5)))
    if punch:
        core += add("punch", thump(n, punch["f0"], punch["f1"], punch["ptau"], punch["atau"], _lv(punch), drive=1.5))
    if extra is not None:
        core += add("extra", extra(n))
    y = saturate(core, drive) if drive else core
    if boom:
        y = y + add("boom", thump(n, boom["f0"], boom["f1"], boom["ptau"], boom["atau"], _lv(boom), attack=0.003, drive=1.2))
    for (t0, base, mt60, d) in mech:
        y = y + add("mech", clack(rng, n, PRE + t0, base, mt60, db2a(d)))
    if tail_p:
        y = y + add("tail", tail(rng, n, PRE + 0.004, tail_p["tau"], tail_p["lp0"], tail_p["lp1"], tail_p["lp_tau"],
                                 _lv(tail_p), attack=tail_p.get("attack", 0.01), hp_hz=90.0))
    if slaps:
        y = slap(y, slaps, slap_lp, hp_hz=140.0)
    if wet > 0:
        y = room(y, rng, t60, wet, predelay=0.01, hf=hf)
    if comp:  # (threshold dB re. peak, ratio): attack lets the crack through, then fattens the body
        y = compress(pk(y), comp[0], comp[1], attack=0.002, release=0.06, knee_db=6.0)
    y = pk(y, db2a(push))
    return limiter(y, 0.0, win=0.0012, smooth=0.003)


@sound("wpn_dart_fire", "Light pistol: snappy bright crack, small slide clack, short slap tail", instant=True)
def wpn_dart_fire(rng):
    return gunshot(
        rng, 0.5,
        nw=dict(dur=0.00035, db=0.0),
        crack=dict(tau=0.0018, hp=2600.0, db=1.0),
        snap=dict(lo=1200.0, hi=6500.0, tau=0.006, db=4.0),
        body=dict(lo=300.0, hi=6500.0, tau1=0.009, tau2=0.035, mix2=0.3, close_to=1800.0, close_tau=0.025, db=7.0),
        thump_p=dict(f0=220.0, f1=85.0, ptau=0.01, atau=0.028, drive=2.5, db=-5.0),
        mech=[(0.003, 2700.0, 0.035, -7.0), (0.017, 3500.0, 0.025, -9.0)],
        tail_p=dict(tau=0.11, lp0=3500.0, lp1=600.0, lp_tau=0.08, db=-12.0),
        slaps=[(33, 0.26), (57, 0.17), (89, 0.1)], slap_lp=3500.0,
        t60=0.55, wet=0.14, drive=1.6, push=5.0,
    )


@sound("wpn_warden_fire", "Heavy revolver: big boom, deep thump, cylinder clank, rolling slap-back", instant=True)
def wpn_warden_fire(rng):
    def ring(n):  # faint ringing of the heavy frame
        return metal(rng, n, 930.0, 0.28, 0.06, PRE + 0.002, METAL, click_amp=0.0)
    return gunshot(
        rng, 0.9,
        nw=dict(dur=0.0007, db=0.0),
        crack=dict(tau=0.003, hp=1800.0, db=0.0),
        snap=dict(lo=900.0, hi=4500.0, tau=0.009, db=3.0),
        body=dict(lo=120.0, hi=5000.0, tau1=0.022, tau2=0.09, mix2=0.4, close_to=900.0, close_tau=0.06, db=8.0),
        thump_p=dict(f0=150.0, f1=52.0, ptau=0.02, atau=0.07, drive=3.0, db=-3.0),
        punch=dict(f0=230.0, f1=100.0, ptau=0.012, atau=0.03, db=-9.0),
        boom=dict(f0=70.0, f1=36.0, ptau=0.05, atau=0.18, db=-13.0),
        mech=[(0.004, 1250.0, 0.07, -11.0)],
        tail_p=dict(tau=0.3, lp0=2200.0, lp1=260.0, lp_tau=0.2, db=-9.0),
        slaps=[(45, 0.3), (76, 0.22), (118, 0.15), (183, 0.1), (260, 0.06)], slap_lp=2600.0,
        t60=1.3, wet=0.2, drive=1.7, push=5.0, extra=ring,
    )


@sound("wpn_hornet_fire", "Suppressed SMG: soft 'thup' + airy puff, crisp bolt clack, tiny tail (fast-fire safe)", instant=True)
def wpn_hornet_fire(rng):
    def pop(n):
        a = thump(n, 430.0, 170.0, 0.008, 0.016, 0.4, drive=1.5)
        air = blast(rng, n, 2000.0, 7500.0, 0.011, 0.0, 0.0, 0.35, attack=0.001, color=-1.0)
        return a + air
    return gunshot(
        rng, 0.35,
        crack=dict(tau=0.0008, hp=3200.0, db=-6.0),
        body=dict(lo=250.0, hi=1800.0, tau1=0.008, tau2=0.022, mix2=0.3, db=6.0, delay=0.0),
        thump_p=dict(f0=130.0, f1=70.0, ptau=0.008, atau=0.02, drive=2.0, db=-6.0),
        mech=[(0.002, 2250.0, 0.026, -5.0), (0.014, 3150.0, 0.02, -7.0)],
        tail_p=dict(tau=0.06, lp0=1500.0, lp1=400.0, lp_tau=0.05, db=-16.0),
        t60=0.35, wet=0.1, drive=1.4, push=3.0, extra=pop,
    )


@sound("wpn_breaker_fire", "Shotgun: wide low-mid blast with scattered attack, heavy boom, long slap tail", instant=True)
def wpn_breaker_fire(rng):
    return gunshot(
        rng, 0.9,
        nw=dict(dur=0.0009, db=-1.0),
        crack=dict(tau=0.0035, hp=1500.0, db=-1.0,
                   scatter=[(0.0008, -4.0), (0.0021, -5.0), (0.0037, -6.0), (0.0055, -8.0)]),
        snap=dict(lo=700.0, hi=4000.0, tau=0.012, db=3.0),
        body=dict(lo=100.0, hi=4000.0, tau1=0.03, tau2=0.11, mix2=0.5, close_to=700.0, close_tau=0.09, db=9.0),
        thump_p=dict(f0=130.0, f1=46.0, ptau=0.025, atau=0.08, drive=3.0, db=-3.0),
        punch=dict(f0=200.0, f1=90.0, ptau=0.015, atau=0.04, db=-9.0),
        boom=dict(f0=62.0, f1=33.0, ptau=0.06, atau=0.2, db=-12.0),
        mech=[(0.01, 1400.0, 0.06, -16.0)],
        tail_p=dict(tau=0.32, lp0=1800.0, lp1=220.0, lp_tau=0.2, db=-8.0),
        slaps=[(48, 0.32), (83, 0.24), (129, 0.16), (197, 0.1), (290, 0.06)], slap_lp=2400.0,
        t60=1.4, wet=0.22, drive=1.8, push=6.0,
    )


@sound("wpn_talon_fire", "Hero rifle: sharp crack over a deep punchy thump, bolt clack, slap-back tail", instant=True)
def wpn_talon_fire(rng):
    return gunshot(
        rng, 0.7,
        nw=dict(dur=0.0005, db=0.0),
        crack=dict(tau=0.0025, hp=2200.0, db=1.0),
        snap=dict(lo=1000.0, hi=5000.0, tau=0.008, db=4.0),
        body=dict(lo=160.0, hi=5500.0, tau1=0.016, tau2=0.06, mix2=0.35, close_to=1300.0, close_tau=0.045, db=8.0),
        thump_p=dict(f0=165.0, f1=56.0, ptau=0.015, atau=0.05, drive=3.0, db=-3.0),
        punch=dict(f0=240.0, f1=115.0, ptau=0.01, atau=0.028, db=-8.0),
        boom=dict(f0=68.0, f1=42.0, ptau=0.04, atau=0.11, db=-15.0),
        mech=[(0.006, 1850.0, 0.04, -7.0), (0.024, 2650.0, 0.03, -9.0)],
        tail_p=dict(tau=0.16, lp0=2500.0, lp1=350.0, lp_tau=0.1, db=-13.0),
        slaps=[(41, 0.24), (67, 0.16), (103, 0.11), (160, 0.07)], slap_lp=2800.0,
        t60=0.9, wet=0.18, drive=1.7, push=6.0,
    )


@sound("wpn_wraith_fire", "Suppressed rifle: snappy descending 'thwip' + crisp 'clack', short tail", instant=True)
def wpn_wraith_fire(rng):
    def thwip(n):
        z = colored(n, rng, -1.0)
        t = tvec(n)
        fc = 900.0 + 4200.0 * np.exp(-t / 0.012)
        z = tvf(z, fc, q=2.2, kind="bp") * env_ad(n, 0.0005, 0.016)
        tone = sine(sweep(700.0, 210.0, n, tau=0.01), n) * env_ad(n, 0.0004, 0.02)
        return at(n, pk(z) * 0.95 + tone * 0.35, PRE)
    return gunshot(
        rng, 0.45,
        crack=dict(tau=0.001, hp=3500.0, db=-7.0),
        body=dict(lo=300.0, hi=2200.0, tau1=0.008, tau2=0.025, mix2=0.3, db=3.0, delay=0.0),
        thump_p=dict(f0=140.0, f1=68.0, ptau=0.01, atau=0.026, drive=2.2, db=-7.0),
        mech=[(0.008, 1900.0, 0.035, -4.0), (0.022, 2700.0, 0.028, -7.0)],
        tail_p=dict(tau=0.08, lp0=1800.0, lp1=400.0, lp_tau=0.06, db=-15.0),
        t60=0.4, wet=0.1, drive=1.4, push=3.0, extra=thwip,
    )


@sound("wpn_longshot_fire", "Sniper: massive supersonic crack + sub boom, rolling-thunder echo tail", instant=True)
def wpn_longshot_fire(rng):
    def extra(n):
        hiss = sizzle(rng, n, 0.0015, 4000.0, 0.45)
        ring = metal(rng, n, 720.0, 0.3, 0.05, PRE + 0.002, METAL, click_amp=0.0)
        return hiss + ring
    return gunshot(
        rng, 1.6,
        nw=dict(dur=0.001, db=0.0),
        crack=dict(tau=0.004, hp=1600.0, db=1.0),
        snap=dict(lo=800.0, hi=5000.0, tau=0.014, db=4.0),
        body=dict(lo=80.0, hi=5000.0, tau1=0.035, tau2=0.16, mix2=0.55, close_to=600.0, close_tau=0.12, db=9.0),
        thump_p=dict(f0=125.0, f1=44.0, ptau=0.03, atau=0.1, drive=3.5, db=-2.0),
        punch=dict(f0=210.0, f1=90.0, ptau=0.015, atau=0.04, db=-8.0),
        boom=dict(f0=62.0, f1=30.0, ptau=0.1, atau=0.32, db=-9.0),
        tail_p=dict(tau=0.6, lp0=1500.0, lp1=180.0, lp_tau=0.35, db=-7.0),
        slaps=[(60, 0.36), (110, 0.29), (190, 0.23), (300, 0.18), (450, 0.13), (640, 0.09), (850, 0.06), (1080, 0.04)],
        slap_lp=2500.0, t60=1.8, wet=0.25, drive=1.8, push=7.0, extra=extra,
    )


@sound("wpn_fire_distant", "Generic far-away gunshot: dull low-passed pop with long reflective rumble")
def wpn_fire_distant(rng):
    n = ns(1.2)
    core = (nwave(n, 0.0012, 0.6, 0.004) + thump(n, 110.0, 55.0, 0.02, 0.05, 0.7, t0=0.004)
            + blast(rng, n, 120.0, 2500.0, 0.02, 0.08, 0.5, 0.9, t0=0.004, close_to=500.0, close_tau=0.05))
    core = lp(saturate(core, 1.4), 1300.0, 2)
    core = core + tail(rng, n, 0.01, 0.35, 900.0, 180.0, 0.3, 0.35, attack=0.03)
    y = slap(core, [(90, 0.45), (170, 0.36), (260, 0.3), (380, 0.22), (520, 0.16), (700, 0.1)], 1200.0)
    y = room(y, rng, 1.8, 0.45, predelay=0.03, hf=0.9)
    y = lp(y, 1500.0, 2)
    return pk(y)


# =========================================================================== mechanical foley helpers
def _small_room(rng, y, t60=0.22, wet=0.1):
    return room(y, rng, t60, wet, predelay=0.004, hf=0.5)


def _knock(rng, n, t0, lo, hi, tau, amp):
    return blast(rng, n, lo, hi, tau, 0.0, 0.0, amp, t0=t0, attack=0.0002, color=-1.0)


def _slam(rng, n, t0, base, amp=1.0, t60=0.05, low=180.0):
    """Heavy part slamming home: metal clack + low knock + small thump."""
    return (clack(rng, n, t0, base, t60, amp, body=0.6)
            + _knock(rng, n, t0, 250.0, 2200.0, 0.007, 0.55 * amp)
            + thump(n, low * 1.2, low * 0.6, 0.008, 0.016, 0.35 * amp, t0=t0, drive=1.5))


def _bolt_pull(rng, n, t0, scale=1.0):
    return (metal(rng, n, 2800.0, 0.015, 0.3 * scale, t0, click_amp=0.6)
            + scrape(rng, n, t0 + 0.012, 0.08, 1500.0, 7000.0, 0.5 * scale, res=[2600.0, 4100.0], shape=(0.6, 0.9))
            + _slam(rng, n, t0 + 0.09, 2050.0, 0.9 * scale, 0.04))


def _bolt_release(rng, n, t0, scale=1.0):
    return (metal(rng, n, 3500.0, 0.01, 0.35 * scale, t0, click_amp=0.7)
            + scrape(rng, n, t0 + 0.004, 0.032, 2000.0, 8000.0, 0.5 * scale, res=[3300.0], shape=(0.3, 0.9))
            + _slam(rng, n, t0 + 0.036, 1500.0, 1.0 * scale, 0.06, 200.0)
            + metal(rng, n, 900.0, 0.12, 0.12 * scale, t0 + 0.037, click_amp=0.0))


# =========================================================================== foley sounds
@sound("wpn_dryfire", "Empty trigger: small plastic click then crisp striker 'tick'")
def wpn_dryfire(rng):
    n = ns(0.25)
    y = (click(rng, n, 0.0015, 0.45, 0.0003, 2000.0, 9000.0)
         + metal(rng, n, 3200.0, 0.05, 1.0, 0.013, click_amp=0.4)
         + _knock(rng, n, 0.013, 600.0, 2600.0, 0.003, 0.45)
         + metal(rng, n, 5100.0, 0.08, 0.14, 0.0135, click_amp=0.0))
    return _small_room(rng, y, 0.18, 0.08)


@sound("wpn_mag_out", "Magazine release click, slide-out scrape and free clack")
def wpn_mag_out(rng):
    n = ns(0.45)
    y = (metal(rng, n, 3800.0, 0.02, 0.5, 0.002, click_amp=0.6)
         + scrape(rng, n, 0.02, 0.11, 1000.0, 6000.0, 0.45, res=[2300.0, 3700.0], shape=(0.25, 0.7))
         + clack(rng, n, 0.13, 1600.0, 0.05, 0.65, body=0.8)
         + _knock(rng, n, 0.131, 300.0, 1500.0, 0.006, 0.4)
         + cloth(rng, n, 0.12, 0.22, 0.07))
    return _small_room(rng, y)


@sound("wpn_mag_in", "Magazine scrape-in, solid seating 'chunk' and latch click")
def wpn_mag_in(rng):
    n = ns(0.45)
    y = (scrape(rng, n, 0.0, 0.09, 800.0, 5000.0, 0.42, res=[2100.0, 3300.0], shape=(0.3, 0.95))
         + _knock(rng, n, 0.09, 150.0, 1200.0, 0.012, 1.0)
         + thump(n, 190.0, 95.0, 0.01, 0.02, 0.6, t0=0.09, drive=1.5)
         + metal(rng, n, 1100.0, 0.06, 0.7, 0.09, click_amp=0.5)
         + metal(rng, n, 4200.0, 0.02, 0.6, 0.102, click_amp=0.7)
         + metal(rng, n, 2100.0, 0.03, 0.2, 0.135, click_amp=0.3))
    return _small_room(rng, y)


@sound("wpn_bolt_pull", "Rifle charging handle pulled back: grab click, metal slide, rear clack")
def wpn_bolt_pull(rng):
    n = ns(0.35)
    return _small_room(rng, _bolt_pull(rng, n, 0.002))


@sound("wpn_bolt_release", "Bolt released: quick slide then heavy forward slam")
def wpn_bolt_release(rng):
    n = ns(0.35)
    return _small_room(rng, _bolt_release(rng, n, 0.002))


@sound("wpn_slide_rack", "Pistol slide racked: back clack and snappy forward slam")
def wpn_slide_rack(rng):
    n = ns(0.4)
    y = (scrape(rng, n, 0.0, 0.05, 1800.0, 7000.0, 0.42, res=[3000.0], shape=(0.3, 0.95))
         + clack(rng, n, 0.05, 2400.0, 0.03, 0.75, body=0.5)
         + scrape(rng, n, 0.105, 0.03, 2000.0, 8000.0, 0.38, res=[3400.0], shape=(0.2, 0.9))
         + _slam(rng, n, 0.135, 1900.0, 1.0, 0.045, 220.0))
    return _small_room(rng, y)


@sound("wpn_sniper_bolt", "Bolt-action cycle: lift, pull back, push forward, lock down")
def wpn_sniper_bolt(rng):
    n = ns(0.6)
    y = (metal(rng, n, 2600.0, 0.03, 0.55, 0.002, click_amp=0.6)
         + _knock(rng, n, 0.003, 400.0, 2000.0, 0.004, 0.3)
         + scrape(rng, n, 0.07, 0.13, 1200.0, 6000.0, 0.48, res=[2200.0, 3500.0], shape=(0.2, 0.85))
         + clack(rng, n, 0.2, 1700.0, 0.05, 0.9, body=0.7)
         + metal(rng, n, 4300.0, 0.1, 0.12, 0.25, TUBE, click_amp=0.2)
         + scrape(rng, n, 0.3, 0.12, 1200.0, 6000.0, 0.46, res=[2400.0, 3700.0], shape=(0.15, 0.9))
         + _slam(rng, n, 0.42, 1500.0, 0.95, 0.05, 190.0)
         + metal(rng, n, 2300.0, 0.04, 0.75, 0.5, click_amp=0.6)
         + _knock(rng, n, 0.5, 300.0, 1800.0, 0.005, 0.5))
    return _small_room(rng, y)


@sound("wpn_equip_rifle", "Rifle draw: gear rustle, handling rattle, charging-handle cycle")
def wpn_equip_rifle(rng):
    n = ns(0.6)
    y = (cloth(rng, n, 0.0, 0.26, 0.4, 400.0, 5000.0)
         + whoosh(rng, n, 500.0, 1400.0, 0.1, 0.05, 0.06, 0.25, 1.4)
         + metal(rng, n, 3000.0, 0.03, 0.3, 0.07, click_amp=0.4)
         + metal(rng, n, 2200.0, 0.04, 0.25, 0.12, click_amp=0.3)
         + _knock(rng, n, 0.12, 200.0, 1500.0, 0.01, 0.35)
         + 0.8 * _bolt_pull(rng, n, 0.2)
         + 0.8 * _bolt_release(rng, n, 0.36))
    return _small_room(rng, y)


@sound("wpn_equip_pistol", "Pistol draw: holster swish, grip slap, light slide click")
def wpn_equip_pistol(rng):
    n = ns(0.4)
    y = (cloth(rng, n, 0.0, 0.16, 0.35, 500.0, 6000.0)
         + whoosh(rng, n, 700.0, 1800.0, 0.07, 0.04, 0.05, 0.25, 1.4)
         + _knock(rng, n, 0.1, 300.0, 1500.0, 0.005, 0.5)
         + metal(rng, n, 2900.0, 0.025, 0.3, 0.1, click_amp=0.4)
         + clack(rng, n, 0.2, 2500.0, 0.03, 0.55, body=0.4)
         + _slam(rng, n, 0.25, 2000.0, 0.8, 0.04, 240.0))
    return _small_room(rng, y)


@sound("wpn_equip_knife", "Knife draw: bright metallic 'shing' with ringing blade")
def wpn_equip_knife(rng):
    n = ns(0.75)
    t = tvec(n)
    sc = scrape(rng, n, 0.0, 0.17, 1800.0, 10000.0, 0.55, rough=0.35, res=[3100.0, 4700.0, 6900.0], shape=(0.8, 0.95))
    ring = metal(rng, n, 2350.0, 0.7, 0.85, 0.16, np.array([1.0, 1.34, 2.07, 2.74, 3.51, 4.62, 5.9]),
                 jitter=0.0, tilt=0.15, decay_tilt=0.45, click_amp=0.5, click_lo=4000.0)
    zing_f = 4300.0 + 900.0 * (1 - np.exp(-np.maximum(t - 0.15, 0) / 0.08))
    zing = sine(zing_f, n) * env_ad(n, 0.004, 0.18) * (t > 0.15) * 0.18
    air = whoosh(rng, n, 1500.0, 4500.0, 0.14, 0.07, 0.06, 0.25, 1.2)
    y = sc + ring + zing + air
    return room(y, rng, 0.5, 0.12, hf=0.4)


@sound("wpn_scope_in", "Scope in: quick optic 'fwip' with a soft servo whirr and click")
def wpn_scope_in(rng):
    n = ns(0.26)
    t = tvec(n)
    whirr = sine(sweep(650.0, 1250.0, n, curve="exp"), n) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 95 * t)))
    whirr = lp(whirr, 3000.0, 2) * env_pts(n, [(0, 0), (0.02, 1.0), (0.11, 0.7), (0.14, 0.0)], "cos") * 0.22
    y = (whoosh(rng, n, 900.0, 3500.0, 0.07, 0.035, 0.04, 0.8, 1.3)
         + whirr
         + metal(rng, n, 3000.0, 0.02, 0.35, 0.004, click_amp=0.5)
         + metal(rng, n, 4100.0, 0.025, 0.55, 0.14, click_amp=0.6)
         + _knock(rng, n, 0.14, 500.0, 2500.0, 0.003, 0.25))
    return _small_room(rng, y, 0.15, 0.08)


@sound("wpn_scope_out", "Scope out: click and short descending 'fwoop'")
def wpn_scope_out(rng):
    n = ns(0.22)
    y = (metal(rng, n, 3600.0, 0.02, 0.55, 0.003, click_amp=0.6)
         + _knock(rng, n, 0.003, 500.0, 2500.0, 0.003, 0.2)
         + whoosh(rng, n, 3000.0, 800.0, 0.05, 0.02, 0.05, 0.75, 1.3, t0=0.01))
    return _small_room(rng, y, 0.15, 0.08)


@variants("wpn_shell", 3, "Brass casing bouncing and tinkling on concrete")
def wpn_shell(rng, i):
    n = ns(0.75)
    base = [3950.0, 4420.0, 3640.0][i - 1] * rng.uniform(0.985, 1.015)
    gap = [0.105, 0.13, 0.09][i - 1]
    tt, amp = 0.003, 1.0
    y = zeros(n)
    for b in range(9):
        if tt > 0.62:
            break
        y += metal(rng, n, base, 0.2 * amp ** 0.25, amp, tt, TUBE, jitter=0.0, tilt=0.15, decay_tilt=0.5,
                   click_amp=0.45)
        y += click(rng, n, tt, 0.35 * amp, 0.0004, 1200.0, 7000.0)
        tt += gap * rng.uniform(0.85, 1.15)
        gap *= rng.uniform(0.55, 0.7)
        amp *= rng.uniform(0.42, 0.62)
    # short roll: a few faint rapid micro-contacts
    for k in range(5):
        y += click(rng, n, tt + k * rng.uniform(0.012, 0.02), 0.04, 0.0003, 2000.0, 8000.0)
    return room(y, rng, 0.35, 0.1, hf=0.4)


@variants("wpn_knife_swing", 2, "Fast knife slash whoosh with a faint blade whistle")
def wpn_knife_swing(rng, i):
    n = ns(0.3)
    pk_t = [0.11, 0.13][i - 1]
    f0, f1 = [(900.0, 2600.0), (1100.0, 2200.0)][i - 1]
    t = tvec(n)
    w = whoosh(rng, n, f0, f1, pk_t, 0.035, 0.035, 1.0, 1.0, bw1=1.5)
    body = whoosh(rng, n, 300.0, 600.0, pk_t, 0.035, 0.03, 0.25, 1.4)
    env = np.where(t < pk_t, np.exp(-((t - pk_t) / 0.03) ** 2), np.exp(-(t - pk_t) / 0.03))
    whistle = sine(sweep(2300.0 * (1 + 0.1 * i), 1900.0, n, curve="exp"), n) * env * 0.07
    return w + body + whistle


@sound("wpn_knife_hit", "Knife strike on an armored body: meaty thump, fabric hit, short slice")
def wpn_knife_hit(rng):
    n = ns(0.35)
    y = (thump(n, 170.0, 80.0, 0.01, 0.022, 0.8, drive=2.0)
         + blast(rng, n, 250.0, 3000.0, 0.012, 0.035, 0.3, 1.3, attack=0.0005, color=-2.0)
         + scrape(rng, n, 0.004, 0.06, 2000.0, 8000.0, 0.45, rough=0.5, shape=(0.1, 0.4))
         + metal(rng, n, 1900.0, 0.12, 0.14, 0.002, click_amp=0.2))
    return _small_room(rng, y, 0.25, 0.08)


@sound("wpn_pickup", "Weapon pickup: grab, sling rustle, metallic handling rattle")
def wpn_pickup(rng):
    n = ns(0.4)
    y = (cloth(rng, n, 0.0, 0.3, 0.35, 400.0, 5000.0)
         + _knock(rng, n, 0.02, 250.0, 1800.0, 0.008, 0.6)
         + metal(rng, n, 2600.0, 0.035, 0.45, 0.025, click_amp=0.5)
         + metal(rng, n, 1900.0, 0.04, 0.3, 0.09, click_amp=0.4)
         + clack(rng, n, 0.17, 2300.0, 0.04, 0.55, body=0.5))
    return _small_room(rng, y)


@sound("wpn_drop", "Weapon dropped on the floor: heavy clatter with two bounces and a settle")
def wpn_drop(rng):
    n = ns(0.75)
    y = zeros(n)
    for (t0, a) in [(0.002, 1.0), (0.17, 0.5), (0.29, 0.28), (0.36, 0.12)]:
        y += _knock(rng, n, t0, 120.0, 2500.0, 0.015, 0.9 * a)
        y += thump(n, 130.0, 65.0, 0.01, 0.03, 0.6 * a, t0=t0, drive=1.5)
        for b in range(3):
            y += metal(rng, n, rng.uniform(800.0, 2600.0), rng.uniform(0.06, 0.15), a * rng.uniform(0.25, 0.5),
                       t0 + rng.uniform(0.0, 0.012), click_amp=0.4)
    return _small_room(rng, y, 0.35, 0.12)
