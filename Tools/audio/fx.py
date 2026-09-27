"""Reusable SFX layers (transients, bodies, mechanics, tails, whooshes, debris).

Every layer returns a mono array of exactly n samples, peak-normalized to 'amp' unless stated,
so the gain numbers in the sound recipes are directly comparable.
"""
from __future__ import annotations

import numpy as np

from dsp import (SR, bell_gain, bp, colored, dust, env_ad, env_exp, fit, hp, lp, make_ir, ns, place, resonate,
                 reverb, sine, stft_filter, sweep, tvec, tvf, zeros)

PRE = 0.0004  # s of digital silence before instant transients (file starts exactly at 0)

METAL = np.array([1.0, 1.52, 2.07, 2.61, 3.39, 4.23, 5.11, 6.30])
PLATE = np.array([1.0, 1.59, 2.14, 2.30, 2.65, 2.92, 3.16, 3.50, 4.06, 4.62])
BAR = np.array([1.0, 2.756, 5.404, 8.933])
TUBE = np.array([1.0, 1.46, 2.20, 2.94, 3.71, 4.63])


def pk(x, amp=1.0):
    m = np.max(np.abs(x))
    return x * (amp / m) if m > 0 else x


def at(n, y, t0=0.0, amp=None):
    """Place y (normalized to amp if given) into a length-n buffer starting at t0 seconds."""
    out = zeros(n)
    place(out, pk(y, amp) if amp is not None else y, ns(t0))
    return out


# --------------------------------------------------------------------------- transients
def nwave(n, dur=0.0006, amp=1.0, t0=PRE):
    """Muzzle / supersonic 'N-wave': near-instant rise, linear fall through zero, snap back."""
    k = max(4, ns(dur))
    shape = np.r_[0.0, 0.0, np.linspace(1.0, -1.0, k), 0.0, 0.0]
    shape = np.convolve(shape, [0.25, 0.5, 0.25], "same")
    return at(n, shape, t0, amp)


def sizzle(rng, n, tau=0.002, hp_hz=2000.0, amp=1.0, t0=PRE, lp_hz=None):
    """Very short bright noise burst (the 'crack')."""
    k = ns(tau * 9) + 8
    b = rng.standard_normal(k) * np.exp(-np.arange(k) / (tau * SR))
    b[:3] *= [0.2, 0.5, 0.8]
    b = hp(b, hp_hz, 2)
    if lp_hz:
        b = lp(b, lp_hz, 2)
    return at(n, b, t0, amp)


def click(rng, n, t0=0.0, amp=1.0, tau=0.0004, lo=2500.0, hi=12000.0):
    k = ns(tau * 10) + 8
    b = rng.standard_normal(k) * np.exp(-np.arange(k) / (tau * SR))
    return at(n, bp(b, lo, hi, 2), t0, amp)


# --------------------------------------------------------------------------- bodies
def thump(n, f0, f1, ptau, atau, amp=1.0, t0=PRE, attack=0.0006, drive=2.0, hold=0.0):
    """Pitch-dropping sine 'kick' (the chest punch), saturated for audibility on small speakers."""
    k = n - ns(t0)
    f = sweep(f0, f1, k, tau=ptau)
    s = sine(f, k)
    e = env_ad(k, attack, atau, hold)
    if drive:
        # drive follows the envelope: gritty harmonics on the hit, clean sine as it decays,
        # and the output envelope stays exactly e (decay is not flattened)
        de = drive * e
        s = np.tanh(de * s) / np.tanh(de + 1e-9)
    return at(n, s * e, t0, amp)


def blast(rng, n, lo, hi, tau1, tau2=0.0, mix2=0.3, amp=1.0, t0=PRE, attack=0.0004,
          close_to=None, close_tau=0.03, color=-3.0, q=0.707):
    """Explosive gas noise burst: band-limited noise, two-stage decay, optional closing low-pass."""
    k = n - ns(t0)
    z = bp(colored(k, rng, color), lo, hi, 2)
    if close_to:
        z = tvf(z, sweep(hi, close_to, k, tau=close_tau), q=q, kind="lp")
    e = env_ad(k, attack, tau1)
    if tau2 > 0:
        e = e + mix2 * env_ad(k, attack * 2, tau2)
    return at(n, z * e, t0, amp)


def tail(rng, n, t0, tau, lp0, lp1, lp_tau, amp, attack=0.008, color=-4.5, hp_hz=40.0):
    """Decaying, darkening noise tail (environment rumble)."""
    k = n - ns(t0)
    z = colored(k, rng, color, lo=hp_hz)
    z = tvf(z, sweep(lp0, lp1, k, tau=lp_tau), kind="lp")
    return at(n, z * env_ad(k, attack, tau), t0, amp)


# --------------------------------------------------------------------------- mechanics / metal
def metal(rng, n, base, t60, amp=1.0, t0=0.0, ratios=METAL, nmodes=None, jitter=0.025,
          exc=0.0006, tilt=0.35, decay_tilt=0.6, click_amp=0.35, click_lo=3000.0):
    """Struck metal part via a resonator bank excited by a short noise burst (+ contact click)."""
    k = n - ns(t0)
    r = np.asarray(ratios[:nmodes] if nmodes else ratios, dtype=float)
    freqs = base * r * (1.0 + jitter * rng.standard_normal(len(r)))
    t60s = t60 * (freqs / base) ** (-decay_tilt)
    gains = (0.45 + 0.55 * rng.random(len(r))) * (freqs / base) ** (-tilt)
    ke = max(4, ns(exc))
    e = rng.standard_normal(ke) * np.hanning(ke + 2)[1:-1]
    x = np.zeros(k)
    x[:ke] = e
    y = resonate(x, freqs, t60s, gains)
    y = pk(y)
    if click_amp > 0:
        y = y + click(rng, k, 0.0, click_amp, 0.0003, click_lo, 14000.0)
    return at(n, y, t0, amp)


def clack(rng, n, t0, base, t60=0.04, amp=0.3, body=0.5, jitter=0.04):
    """Gun-mechanism clack: bright metal ring + short low-mid knock."""
    m = metal(rng, n, base, t60, 1.0, t0, METAL, jitter=jitter, click_amp=0.5)
    if body > 0:
        m = m + blast(rng, n, 400.0, 2500.0, 0.004, 0.0, 0.0, body, t0 + 0.0002, attack=0.0002)
    return pk(m, amp)


def scrape(rng, n, t0, dur, lo, hi, amp, rough=0.6, res=None, shape=(0.3, 0.7), color=0.0):
    """Metal-on-metal slide: band noise with grainy roughness and resonant peaks."""
    k = ns(dur)
    z = bp(colored(k, rng, color), lo, hi, 2)
    g = dust(k, rng, 900.0, 0.7)
    g = np.abs(lp(g, 180.0, 1))
    g = g / (g.max() + 1e-9)
    z = z * ((1 - rough) + rough * g)
    if res:
        z = z + sum(bp(z, f * 0.97, f * 1.03, 2) * 3.0 for f in res)
    u = np.linspace(0, 1, k)
    a, b = shape
    env = np.where(u < a, (u / a) ** 1.5, 1.0) * np.where(u > b, np.clip((1 - u) / (1 - b), 0, 1) ** 1.2, 1.0)
    return at(n, z * env, t0, amp)


def cloth(rng, n, t0, dur, amp, lo=500.0, hi=6000.0, bursts=4):
    """Fabric / gear rustle: short crinkly bursts (granular noise with micro-crackle)."""
    k = ns(dur)
    y = np.zeros(k)
    for i in range(bursts):
        s = int(rng.uniform(0, 0.6) * k)
        L = int(rng.uniform(0.18, 0.4) * k)
        L = min(L, k - s)
        if L < 32:
            continue
        z = bp(colored(L, rng, -1.0), lo * rng.uniform(0.8, 1.3), hi * rng.uniform(0.7, 1.1), 2)
        g = np.abs(lp(dust(L, rng, 2500.0, 1.0), 1200.0, 1))
        z *= 0.15 + g / (g.max() + 1e-9)
        cr = hp(dust(L, rng, 400.0, 0.8), 2500.0, 2)
        z = z / (np.abs(z).max() + 1e-9) + 0.6 * cr / (np.abs(cr).max() + 1e-9)
        z *= np.hanning(L) ** 1.2 * rng.uniform(0.5, 1.0)
        y[s : s + L] += z
    return at(n, y, t0, amp)


# --------------------------------------------------------------------------- space
def room(x, rng, t60, wet, predelay=0.008, hf=0.6, er=None, keep=True):
    ir = make_ir(t60, rng, predelay=predelay, hf=hf, er=er)
    y = reverb(x, ir, wet)
    return fit(y, len(x)) if keep else y


def slap(x, taps, lp_hz=3000.0, hp_hz=0.0):
    """Outdoor slap-back echoes (discrete, progressively darker); keeps length."""
    y = x.copy()
    base = hp(x, hp_hz, 2) if hp_hz > 0 else x
    for i, (ms, g) in enumerate(taps):
        d = ns(ms / 1000.0)
        if d >= len(x):
            continue
        src = lp(base[: len(x) - d], lp_hz / (1.0 + 0.3 * i), 2)
        y[d:] += g * src
    return y


# --------------------------------------------------------------------------- air
def whoosh(rng, n, f0, f1, peak_t, rise, fall, amp=1.0, bw=1.2, t0=0.0, color=-2.0, bw1=None):
    """Band-noise whoosh whose center glides f0->f1 (geometric) with an asymmetric swell."""
    k = n - ns(t0)
    z = colored(k, rng, color)
    dur = k / SR
    bw1 = bw if bw1 is None else bw1

    def g(f, t):
        u = np.clip(t / dur, 0, 1)
        fc = f0 * (f1 / f0) ** u
        b = bw + (bw1 - bw) * u
        return bell_gain(f, fc, b)
    y = stft_filter(z, g, 512)
    t = tvec(k)
    env = np.where(t < peak_t, np.exp(-((t - peak_t) / rise) ** 2), np.exp(-(t - peak_t) / fall))
    return at(n, y * env, t0, amp)


def grit(rng, n, t0, dur, rate, lo, hi, amp, tau=None, sigma=0.8):
    """Granular debris / crumble: sparse filtered impulses."""
    k = ns(dur)
    d = dust(k, rng, rate, sigma)
    if tau:
        d *= env_exp(k, tau)
    y = bp(d, lo, hi, 2)
    y = y + 0.5 * bp(d, lo * 0.5, lo * 1.2, 1)
    return at(n, y, t0, amp)
