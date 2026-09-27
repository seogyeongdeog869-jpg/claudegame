"""Musical instruments, drums and arrangement helpers (used by UI stingers and the music tracks)."""
from __future__ import annotations

from functools import lru_cache

import numpy as np

from dsp import (SR, TAU, bell_gain, bp, colored, convolve, env_ad, env_adsr, fb_delay, hp, lp, make_ir, mix, ns,
                 place, rng_for, saturate, saw, sine, square, stft_filter, sweep, to_st, tvec, tvf, zeros)


# --------------------------------------------------------------------------- shared spaces
@lru_cache(maxsize=None)
def hall(t60: float = 2.2, predelay: float = 0.02, hf: float = 0.55, name: str = "hall") -> np.ndarray:
    """Deterministic stereo reverb IR (cached)."""
    return make_ir(t60, rng_for(f"{name}_{t60}_{predelay}_{hf}"), predelay=predelay, hf=hf, stereo=True,
                   er=[(9, 0.35), (17, 0.3), (23, 0.25), (31, 0.2), (43, 0.15)])


def verb(x, t60=2.0, wet=0.25, predelay=0.02, hf=0.55, hp_hz=180.0) -> np.ndarray:
    """Send-style stereo reverb: returns dry + wet with the tail kept (longer output)."""
    ir = hall(t60, predelay, hf)
    w = convolve(hp(x, hp_hz, 1), ir) * wet
    return mix(to_st(x) if x.ndim == 1 else x, w)


def send(x, t60=2.4, predelay=0.02, hf=0.55, hp_hz=180.0) -> np.ndarray:
    """Reverb return only (wet), stereo, full length (input + tail)."""
    return convolve(hp(x, hp_hz, 1), hall(t60, predelay, hf))


def ppdelay(x, sec, fb=0.35, taps=5, wet=0.3, lp_hz=3500.0) -> np.ndarray:
    """Ping-pong delay send (returns dry + wet, longer)."""
    w = fb_delay(x if x.ndim == 1 else x.mean(axis=1), sec, fb, taps, lp_hz, 250.0, pingpong=True) * wet
    return mix(to_st(x) if x.ndim == 1 else x, w)


def endfade(y, sec: float = 0.008):
    """Raised-cosine fade at the end of a voice buffer so truncated decays never click."""
    k = min(len(y), ns(sec))
    if k > 1:
        w = 0.5 + 0.5 * np.cos(np.pi * np.arange(1, k + 1) / k)
        y = y.copy()
        y[-k:] *= w[:, None] if y.ndim == 2 else w
    return y


# --------------------------------------------------------------------------- oscillator stacks
def supersaw(f, n, rng, voices=7, detune=16.0, spread=0.8, center=1.4) -> np.ndarray:
    """Detuned saw stack (stereo). detune in cents (outer voices), spread = stereo width."""
    offs = np.linspace(-1.0, 1.0, voices)
    offs = np.sign(offs) * np.abs(offs) ** 1.3
    out = zeros(n, True)
    fv = np.asarray(f, dtype=float)
    for k, o in enumerate(offs):
        s = saw(fv * 2 ** (o * detune / 1200.0), n, rng.random())
        g = center if abs(o) < 1e-9 else 1.0
        pan = spread * o
        out += to_st(s * g, pan)
    return out / (voices ** 0.75)


# --------------------------------------------------------------------------- tonal voices
def bell(f, dur, rng, t60=1.2, ratio=3.5, index=2.2, idx_tau=0.08, bright=0.35) -> np.ndarray:
    """FM bell / chime (mono)."""
    n = ns(dur)
    t = tvec(n)
    idx = index * np.exp(-t / idx_tau) + 0.15
    y = np.sin(TAU * f * t + idx * np.sin(TAU * f * ratio * t))
    y += bright * np.sin(TAU * 2.0 * f * t) * np.exp(-t / (t60 * 0.18))
    return endfade(y * env_ad(n, 0.0015, t60 / 6.9))


def glock(f, dur, rng, t60=1.0) -> np.ndarray:
    """Struck bar (glockenspiel/celesta) partials 1 : 2.756 : 5.404 (mono)."""
    n = ns(dur)
    t = tvec(n)
    y = np.zeros(n)
    for r, a, T in [(1.0, 1.0, t60), (2.756, 0.32, t60 * 0.35), (5.404, 0.14, t60 * 0.16), (2.0, 0.12, t60 * 0.5)]:
        if f * r < SR * 0.45:
            y += a * np.sin(TAU * f * r * t + rng.uniform(0, TAU)) * np.exp(-6.9 * t / T)
    return endfade(y * (1 - np.exp(-t / 0.0006)))


def pluck(f, dur, rng, cut0=6000.0, cut1=350.0, fdecay=0.12, adecay=0.35, q=1.2, detune=7.0, sq=0.3,
          attack=0.002) -> np.ndarray:
    """Filtered saw/pulse pluck with a filter envelope (mono)."""
    n = ns(dur)
    t = tvec(n)
    osc = saw(f, n, rng.random()) + saw(f * 2 ** (detune / 1200), n, rng.random())
    if sq > 0:
        osc += sq * square(f * 0.5 if f > 300 else f, n, 0.5, rng.random())
    fc = cut1 + (cut0 - cut1) * np.exp(-t / fdecay)
    y = tvf(osc * 0.5, np.minimum(fc, 18000.0), q)
    return endfade(y * env_ad(n, attack, adecay), 0.02)


def stab(f, gate, rng, rel=0.35, cut0=5500.0, cut1=1600.0, fdecay=0.25, detune=18.0, voices=5, spread=0.9,
         attack=0.004) -> np.ndarray:
    """Supersaw chord-stab voice with a filter envelope (stereo)."""
    n = ns(gate + rel)
    t = tvec(n)
    x = supersaw(f, n, rng, voices, detune, spread)
    fc = cut1 + (cut0 - cut1) * np.exp(-t / fdecay)
    x = tvf(x, np.minimum(fc, 18000.0), 0.8)
    return endfade(x * env_adsr(n, attack, 0.25, 0.65, rel, gate)[:, None])


def brass(f, gate, rng, rel=0.3, attack=0.03, cut=2600.0, detune=9.0) -> np.ndarray:
    """Synth brass: saw stack whose filter opens during the attack (stereo)."""
    n = ns(gate + rel)
    t = tvec(n)
    vib = 1 + 0.004 * np.sin(TAU * 5.2 * t) * np.clip((t - 0.15) / 0.3, 0, 1)
    x = supersaw(f * vib, n, rng, 3, detune, 0.5, 1.2)
    fc = 400.0 + cut * (1 - np.exp(-t / (attack * 1.8))) * (0.8 + 0.2 * np.exp(-t / 0.4))
    x = tvf(x, fc, 0.9)
    return endfade(x * env_adsr(n, attack, 0.4, 0.8, rel, gate)[:, None])


def pad(f, gate, rng, attack=0.5, rel=0.9, cut=2000.0, detune=14.0, voices=5) -> np.ndarray:
    """Warm supersaw pad (stereo)."""
    n = ns(gate + rel)
    x = supersaw(f, n, rng, voices, detune, 1.0, 1.0)
    x = hp(lp(x, cut, 2), 110.0, 1)
    return endfade(x * env_adsr(n, attack, 0.6, 0.85, rel, gate)[:, None])


def keys(f, gate, rng, rel=0.5, t60=2.5, bright=1.6) -> np.ndarray:
    """FM electric-piano-ish key (mono): 1:1 body + high tine at the attack."""
    n = ns(gate + rel)
    t = tvec(n)
    idx = bright * np.exp(-t / 0.3) + 0.25
    body = np.sin(TAU * f * t + idx * np.sin(TAU * f * t))
    tine = 0.25 * np.sin(TAU * f * 4.0 * t) * np.exp(-t / 0.05)
    y = (body + tine) * np.exp(-6.9 * t / t60)
    y *= env_adsr(n, 0.002, 1.0, 1.0, rel, gate)
    return endfade(y)


def lead(freqs, n, rng, gate_env, vib=0.18, vib_rate=5.4, cut=3200.0, detune=10.0) -> np.ndarray:
    """Monophonic saw lead from a per-sample frequency curve (mono)."""
    t = tvec(n)
    f = np.asarray(freqs) * 2 ** (vib * np.sin(TAU * vib_rate * t) / 12.0)  # vib in semitones
    osc = saw(f, n) + 0.8 * saw(f * 2 ** (detune / 1200), n, 0.3) + 0.35 * square(f * 0.5, n, 0.5)
    y = lp(osc, cut, 2)
    return y * gate_env


def bass(f, gate, rng, cut=500.0, env_amt=1600.0, fdecay=0.07, sub=0.8, rel=0.04, q=1.1, drive=1.6) -> np.ndarray:
    """Synth bass: filtered saw + sine sub (mono)."""
    n = ns(gate + rel)
    t = tvec(n)
    fc = cut + env_amt * np.exp(-t / fdecay)
    y = tvf(saw(f, n, 0.0), fc, q) + sub * sine(f, n)
    y = saturate(y * 0.7, drive)
    return endfade(y * env_adsr(n, 0.002, 0.15, 0.85, rel, gate), 0.004)


def sub_boom(dur, f0=90.0, f1=32.0, ptau=0.12, decay=0.6, drive=1.3) -> np.ndarray:
    """Pitch-dropping sub hit; drive follows the envelope so the decay is not flattened."""
    n = ns(dur)
    s = sine(sweep(f0, f1, n, tau=ptau), n)
    e = env_ad(n, 0.003, decay)
    if drive:
        s = np.tanh(drive * e * s) / np.tanh(drive * e + 1e-9)
    return endfade(s * e, min(0.25 * dur, 0.3))


# --------------------------------------------------------------------------- drums (mono)
def kick(rng, f0=150.0, f1=46.0, ptau=0.03, decay=0.28, click=0.35, drive=2.0, dur=0.5) -> np.ndarray:
    n = ns(max(dur, decay * 6.0))
    t = tvec(n)
    body = sine(sweep(f0, f1, n, tau=ptau), n) * env_ad(n, 0.0005, decay)
    cl = hp(rng.standard_normal(n), 2500.0, 2) * np.exp(-t / 0.0025) * click
    y = saturate(body + cl, drive)
    return endfade(y, 0.02)


def snare(rng, tone=185.0, decay=0.16, noise_decay=0.18, snap=0.8, dur=0.45, bright=7000.0) -> np.ndarray:
    n = ns(max(dur, noise_decay * 6.0, decay * 3.0))
    t = tvec(n)
    body = (sine(sweep(tone * 1.4, tone, n, tau=0.01), n) + 0.5 * sine(tone * 1.7, n)) * env_ad(n, 0.0005, decay * 0.45)
    nz = bp(colored(n, rng, -1.0), 1200.0, bright, 2) * env_ad(n, 0.0008, noise_decay)
    sn = hp(rng.standard_normal(n), 3000.0, 2) * np.exp(-t / 0.004) * snap
    return endfade(saturate(body * 0.8 + nz * 0.9 + sn * 0.5, 1.5), 0.02)


def clap(rng, dur=0.4, decay=0.12) -> np.ndarray:
    n = ns(dur)
    t = tvec(n)
    e = np.zeros(n)
    for k, d in enumerate([0.0, 0.009, 0.018, 0.027]):
        e += np.exp(-np.maximum(t - d, 0) / 0.004) * (t >= d) * (0.8 if k < 3 else 1.0)
    e += 0.6 * np.exp(-np.maximum(t - 0.027, 0) / decay) * (t >= 0.027)
    return endfade(bp(colored(n, rng, 0.0), 900.0, 5000.0, 2) * e, 0.02)


def hat(rng, decay=0.045, dur=None, tone=1.0) -> np.ndarray:
    """808-style metallic hat: six detuned squares + noise, band-passed."""
    dur = dur or max(0.08, decay * 6)
    n = ns(dur)
    fr = np.array([205.3, 304.4, 369.6, 522.7, 540.0, 800.0]) * 1.2 * tone
    m = sum(square(f, n, 0.5, rng.random()) for f in fr)
    x = 0.6 * m / 6 + 0.5 * rng.standard_normal(n)
    x = hp(bp(x, 6000.0, 16000.0, 2), 7000.0, 2)
    return endfade(x * env_ad(n, 0.0005, decay), 0.01)


def tom(rng, f=110.0, decay=0.35, dur=0.8, noise=0.25) -> np.ndarray:
    n = ns(max(dur, decay * 6.0))
    body = sine(sweep(f * 1.6, f, n, tau=0.03), n) * env_ad(n, 0.001, decay)
    nz = bp(colored(n, rng, -2.0), 200.0, 2500.0, 2) * env_ad(n, 0.0005, 0.03) * noise
    return endfade(saturate(body + nz, 1.6), 0.03)


def crash(rng, dur=2.5, decay=0.9, bright=1.0) -> np.ndarray:
    n = ns(dur)
    fr = np.array([245.0, 371.0, 459.0, 567.0, 761.0, 873.0, 1033.0, 1269.0]) * 1.9 * bright
    m = sum(square(f, n, 0.5, rng.random()) for f in fr) / 8
    x = 0.45 * m + rng.standard_normal(n)
    x = hp(x, 3500.0, 2)
    x = lp(x, 14000.0, 1)
    t = tvec(n)
    return endfade(x * (np.exp(-t / decay) * 0.8 + 0.2 * np.exp(-t / 0.08)) * (1 - np.exp(-t / 0.001)), min(0.3, dur * 0.25))


def riser(rng, dur, f0=300.0, f1=6000.0, tone=True, curve=2.0) -> np.ndarray:
    """Noise riser (+ optional rising tone), mono, ends at full level."""
    n = ns(dur)
    t = tvec(n)
    u = t / dur
    z = colored(n, rng, -1.0)
    z = stft_filter(z, lambda f, tt: bell_gain(f, f0 * (f1 / f0) ** np.clip(tt / dur, 0, 1), 1.6), 512)
    y = z / (np.max(np.abs(z)) + 1e-9)
    if tone:
        y = y + 0.3 * saw(f0 * 0.5 * (f1 / f0) ** (0.35 * u), n) * u
    return y * u ** curve


def reverse_swell(rng, dur, bright=1.0) -> np.ndarray:
    """Reversed cymbal swell (mono) ending at full level."""
    c = crash(rng, dur * 1.3, dur * 0.45, bright)
    c = c[: ns(dur)][::-1]
    return c * np.linspace(0.2, 1.0, len(c)) ** 0.5


# --------------------------------------------------------------------------- arrangement
def put(buf, x, t0: float, g: float = 1.0, pan: float = 0.0) -> None:
    """Add x (mono -> panned) into a stereo buffer at t0 seconds, truncating at the end."""
    xs = to_st(x, pan) if x.ndim == 1 else x
    place(buf, xs, ns(t0), g)



class Arr:
    """Stereo timeline with named buses; positions in beats. Loop renders fold the tail back to the start."""

    def __init__(self, bpm: float, beats: float, tail: float = 6.0):
        self.bpm = bpm
        self.beat = 60.0 / bpm
        self.L = ns(beats * self.beat)
        self.n = self.L + ns(tail)
        self.bus: dict[str, np.ndarray] = {}

    def b2s(self, beat: float) -> int:
        return int(round(beat * self.beat * SR))

    def add(self, bus: str, x, beat: float, gain: float = 1.0, pan: float = 0.0) -> None:
        if bus not in self.bus:
            self.bus[bus] = zeros(self.n, True)
        xs = to_st(x, pan) if x.ndim == 1 else x
        place(self.bus[bus], xs, self.b2s(beat), gain)

    def get(self, bus: str) -> np.ndarray:
        return self.bus.get(bus, zeros(self.n, True))

