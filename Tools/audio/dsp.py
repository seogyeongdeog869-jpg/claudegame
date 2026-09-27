"""RIFTLINE procedural audio -- core DSP toolkit (numpy + scipy only).

Conventions: float64 everywhere, mono = 1-D array, stereo = (n, 2) array,
sample rate SR = 44100.  All randomness goes through numpy Generators that the
caller seeds, so every render is deterministic.
"""
from __future__ import annotations

import zlib

import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d

SR = 44100
TAU = 2.0 * np.pi
LN1000 = 6.907755278982137  # ln(1000): exp(-LN1000 * t / T60) reaches -60 dB at T60


# --------------------------------------------------------------------------- basics
def ns(sec: float) -> int:
    """Seconds -> sample count."""
    return max(0, int(round(sec * SR)))


def tvec(n: int) -> np.ndarray:
    return np.arange(n) / SR


def rng_for(name: str, salt: int = 0) -> np.random.Generator:
    """Deterministic generator derived from a name (stable across runs/platforms)."""
    return np.random.default_rng((zlib.crc32(name.encode("utf-8")) * 2654435761 + salt * 97) % (2**63))


def db2a(d):
    return 10.0 ** (np.asarray(d, dtype=float) / 20.0)


def a2db(a):
    return 20.0 * np.log10(np.maximum(np.abs(a), 1e-12))


def semi(s):
    """Semitones -> frequency ratio."""
    return 2.0 ** (np.asarray(s, dtype=float) / 12.0)


def mtof(m):
    return 440.0 * 2.0 ** ((np.asarray(m, dtype=float) - 69.0) / 12.0)


_NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def nm(name: str) -> int:
    """Note name ('C#4', 'Bb2', 'A4') -> MIDI number."""
    base = _NOTE[name[0].upper()]
    i = 1
    while i < len(name) and name[i] in "#b":
        base += 1 if name[i] == "#" else -1
        i += 1
    octave = int(name[i:])
    return 12 * (octave + 1) + base


def nf(name: str) -> float:
    return float(mtof(nm(name)))


def is_st(x) -> bool:
    return x.ndim == 2


def length(x) -> int:
    return x.shape[0]


def zeros(n: int, stereo: bool = False) -> np.ndarray:
    return np.zeros((n, 2)) if stereo else np.zeros(n)


def fit(x, n: int) -> np.ndarray:
    """Pad with zeros / truncate to exactly n samples."""
    if length(x) >= n:
        return x[:n].copy()
    pad = [(0, n - length(x))] + ([(0, 0)] if is_st(x) else [])
    return np.pad(x, pad)


def to_st(x, pan: float = 0.0) -> np.ndarray:
    """Mono -> stereo with an equal-power pan (-1 = left, +1 = right); center = unity per side."""
    if is_st(x):
        return x
    ang = (pan + 1.0) * np.pi / 4.0
    gl, gr = np.cos(ang) * np.sqrt(2.0), np.sin(ang) * np.sqrt(2.0)
    return np.stack([x * gl, x * gr], axis=1)


def to_mono(x) -> np.ndarray:
    return x.mean(axis=1) if is_st(x) else x


def width(x, w: float) -> np.ndarray:
    """Mid/side width control on a stereo signal (1 = unchanged)."""
    m = 0.5 * (x[:, 0] + x[:, 1])
    s = 0.5 * (x[:, 0] - x[:, 1]) * w
    return np.stack([m + s, m - s], axis=1)


def mix(*layers) -> np.ndarray:
    """Sum layers of possibly different length / channel count (mono is promoted if needed)."""
    layers = [l for l in layers if l is not None]
    n = max(length(l) for l in layers)
    stereo = any(is_st(l) for l in layers)
    out = zeros(n, stereo)
    for l in layers:
        if stereo and not is_st(l):
            l = to_st(l)
        out[: length(l)] += l
    return out


def place(buf, x, start, gain: float = 1.0, wrap: bool = False) -> None:
    """Add x into buf at sample 'start' (in place). wrap=True adds circularly (for loops)."""
    n = length(buf)
    s = int(round(start))
    if is_st(buf) and not is_st(x):
        x = to_st(x)
    if not wrap:
        if s >= n:
            return
        if s < 0:
            x = x[-s:]
            s = 0
        e = min(n, s + length(x))
        if e > s:
            buf[s:e] += gain * x[: e - s]
        return
    s %= n
    pos = 0
    while pos < length(x):
        seg = min(n - s, length(x) - pos)
        buf[s : s + seg] += gain * x[pos : pos + seg]
        pos += seg
        s = 0


def delay(x, sec: float) -> np.ndarray:
    d = ns(sec)
    pad = [(d, 0)] + ([(0, 0)] if is_st(x) else [])
    return np.pad(x, pad)


# --------------------------------------------------------------------------- envelopes
def env_exp(n: int, tau: float, start: float = 0.0) -> np.ndarray:
    """1 until 'start', then exp(-(t-start)/tau)."""
    t = tvec(n) - start
    return np.exp(-np.maximum(t, 0.0) / max(tau, 1e-6))


def env_pts(n: int, pts, curve: str = "lin") -> np.ndarray:
    """Piecewise envelope from [(time_sec, value), ...]. curve='exp' interpolates in dB."""
    t = tvec(n)
    tt = np.array([p[0] for p in pts], dtype=float)
    vv = np.array([p[1] for p in pts], dtype=float)
    if curve == "exp":
        return db2a(np.interp(t, tt, a2db(np.maximum(vv, 1e-5)))) * (np.interp(t, tt, vv) > 0)
    if curve == "cos":
        idx = np.clip(np.searchsorted(tt, t, side="right") - 1, 0, len(tt) - 2)
        t0, t1 = tt[idx], tt[idx + 1]
        v0, v1 = vv[idx], vv[idx + 1]
        u = np.clip((t - t0) / np.maximum(t1 - t0, 1e-9), 0.0, 1.0)
        u = 0.5 - 0.5 * np.cos(np.pi * u)
        return v0 + (v1 - v0) * u
    return np.interp(t, tt, vv)


def env_ad(n: int, attack: float, decay_tau: float, hold: float = 0.0, shape: float = 1.0) -> np.ndarray:
    """Attack (raised-cosine) -> optional hold -> exponential decay."""
    t = tvec(n)
    a = np.ones(n)
    if attack > 0:
        m = t < attack
        a[m] = (0.5 - 0.5 * np.cos(np.pi * t[m] / attack)) ** shape
    dstart = attack + hold
    a *= np.exp(-np.maximum(t - dstart, 0.0) / max(decay_tau, 1e-6))
    return a


def env_adsr(n: int, a: float, d: float, s: float, r: float, gate: float) -> np.ndarray:
    """Classic ADSR. gate = note-on duration (s). Exponential-ish decay/release."""
    t = tvec(n)
    e = np.zeros(n)
    a = max(a, 1e-4)
    m = t < a
    e[m] = 0.5 - 0.5 * np.cos(np.pi * t[m] / a)
    m = (t >= a) & (t < gate)
    e[m] = s + (1.0 - s) * np.exp(-(t[m] - a) / max(d, 1e-4))
    # level at release start
    if gate < a:
        lg = 0.5 - 0.5 * np.cos(np.pi * gate / a)
    else:
        lg = s + (1.0 - s) * np.exp(-(gate - a) / max(d, 1e-4))
    # release: exponential-shaped curve that reaches exactly zero at gate + r (no truncation clicks)
    m = t >= gate
    u = np.clip((t[m] - gate) / max(r, 1e-4), 0.0, 1.0)
    e[m] = lg * (np.exp(-4.0 * u) - np.exp(-4.0)) / (1.0 - np.exp(-4.0))
    return e


def fade(x, fin: float = 0.002, fout: float = 0.005) -> np.ndarray:
    """Raised-cosine fade-in/out (seconds)."""
    x = x.copy()
    n = length(x)
    a, b = min(ns(fin), n // 2), min(ns(fout), n // 2)
    if a > 0:
        w = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
        x[:a] *= w[:, None] if is_st(x) else w
    if b > 0:
        w = 0.5 + 0.5 * np.cos(np.pi * (np.arange(b) + 1) / b)
        x[n - b :] *= w[:, None] if is_st(x) else w
    return x


# --------------------------------------------------------------------------- noise
def shaped_noise(n: int, rng, mag_fn) -> np.ndarray:
    """Circular (perfectly loopable) noise with magnitude response mag_fn(freqs)."""
    k = n // 2 + 1
    spec = rng.standard_normal(k) + 1j * rng.standard_normal(k)
    f = np.fft.rfftfreq(n, 1.0 / SR)
    g = np.asarray(mag_fn(f), dtype=float)
    g[0] = 0.0
    y = np.fft.irfft(spec * g, n)
    return y / (np.std(y) + 1e-12)


def colored(n: int, rng, slope_db_oct: float = -3.0, lo: float = 20.0, hi: float = 20000.0) -> np.ndarray:
    """Power slope in dB/oct (-3 pink, -6 brown), band-limited to [lo, hi]; circular."""
    def mag(f):
        ff = np.maximum(f, 1.0)
        g = (ff / 1000.0) ** (slope_db_oct / 6.0206)
        g *= 1.0 / np.sqrt(1.0 + (lo / ff) ** 4)       # 2nd-order-ish high-pass skirt
        g *= 1.0 / np.sqrt(1.0 + (ff / hi) ** 4)       # 2nd-order-ish low-pass skirt
        return g
    return shaped_noise(n, rng, mag)


def pink(n, rng, lo=20.0, hi=20000.0):
    return colored(n, rng, -3.0, lo, hi)


def brown(n, rng, lo=20.0, hi=20000.0):
    return colored(n, rng, -6.0, lo, hi)


def dust(n: int, rng, rate: float, amp_sigma: float = 0.5) -> np.ndarray:
    """Sparse random impulses (Poisson, 'rate' per second) with log-normal amplitudes and random sign."""
    k = rng.poisson(rate * n / SR)
    y = np.zeros(n)
    if k == 0:
        return y
    pos = rng.integers(0, n, k)
    amp = np.exp(rng.normal(0.0, amp_sigma, k)) * rng.choice([-1.0, 1.0], k)
    np.add.at(y, pos, amp)
    return y


# --------------------------------------------------------------------------- filters
def _clampf(f):
    return float(np.clip(f, 5.0, SR * 0.49))


def _sos(kind: str, f, order: int):
    nyq = SR / 2.0
    if kind in ("lowpass", "highpass"):
        wn = _clampf(f) / nyq
    else:
        lo, hi = _clampf(f[0]), _clampf(f[1])
        if hi <= lo * 1.01:
            hi = lo * 1.01
        wn = [lo / nyq, hi / nyq]
    return signal.butter(order, wn, btype=kind, output="sos")


def lp(x, f, order: int = 2):
    return signal.sosfilt(_sos("lowpass", f, order), x, axis=0)


def hp(x, f, order: int = 2):
    return signal.sosfilt(_sos("highpass", f, order), x, axis=0)


def bp(x, lo, hi, order: int = 2):
    return signal.sosfilt(_sos("bandpass", (lo, hi), order), x, axis=0)


def biquad(kind: str, f0, q=0.707, gain_db=0.0):
    """RBJ cookbook biquad. f0 may be an array (vectorized). Returns (b, a) normalized, shape (...,3)."""
    f0 = np.clip(np.asarray(f0, dtype=float), 5.0, SR * 0.49)
    q = np.asarray(q, dtype=float)
    A = 10.0 ** (np.asarray(gain_db, dtype=float) / 40.0)
    w0 = TAU * f0 / SR
    cw, sw = np.cos(w0), np.sin(w0)
    alpha = sw / (2.0 * q)
    one = np.ones_like(w0)
    if kind == "lp":
        b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    elif kind == "hp":
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    elif kind == "bp":  # 0 dB peak
        b = [alpha, 0 * one, -alpha]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    elif kind == "notch":
        b = [one, -2 * cw, one]
        a = [1 + alpha, -2 * cw, 1 - alpha]
    elif kind == "peak":
        b = [1 + alpha * A, -2 * cw, 1 - alpha * A]
        a = [1 + alpha / A, -2 * cw, 1 - alpha / A]
    elif kind == "lowshelf":
        sa = 2 * np.sqrt(A) * alpha
        b = [A * ((A + 1) - (A - 1) * cw + sa), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sa)]
        a = [(A + 1) + (A - 1) * cw + sa, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sa]
    elif kind == "highshelf":
        sa = 2 * np.sqrt(A) * alpha
        b = [A * ((A + 1) + (A - 1) * cw + sa), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sa)]
        a = [(A + 1) - (A - 1) * cw + sa, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sa]
    else:
        raise ValueError(kind)
    b = np.stack([np.broadcast_to(v, w0.shape) for v in b], axis=-1)
    a = np.stack([np.broadcast_to(v, w0.shape) for v in a], axis=-1)
    return b / a[..., :1], a / a[..., :1]


def eq(x, kind: str, f0: float, gain_db: float = 0.0, q: float = 0.707):
    b, a = biquad(kind, f0, q, gain_db)
    return signal.lfilter(b, a, x, axis=0)


def peak(x, f0, gain_db, q=1.0):
    return eq(x, "peak", f0, gain_db, q)


def tvf(x, fc, q=0.707, kind: str = "lp", block: int = 32):
    """Time-varying RBJ biquad (block-wise coefficient update, DF2T state carried over).
    fc: scalar or per-sample array.  Works for mono; stereo is processed per channel."""
    if is_st(x):
        return np.stack([tvf(x[:, c], fc, q, kind, block) for c in range(2)], axis=1)
    n = len(x)
    fc = np.broadcast_to(np.asarray(fc, dtype=float), (n,)) if np.ndim(fc) == 0 else np.asarray(fc, dtype=float)
    qv = np.broadcast_to(np.asarray(q, dtype=float), (n,)) if np.ndim(q) == 0 else np.asarray(q, dtype=float)
    nb = (n + block - 1) // block
    mid = np.minimum(np.arange(nb) * block + block // 2, n - 1)
    b, a = biquad(kind, fc[mid], qv[mid])
    y = np.empty(n)
    zi = np.zeros(2)
    lfilter = signal.lfilter
    for i in range(nb):
        s = i * block
        y[s : s + block], zi = lfilter(b[i], a[i], x[s : s + block], zi=zi)
    return y


def stft_filter(x, gain_fn, nper: int = 1024):
    """Zero-phase time-varying spectral shaping: gain_fn(freqs[:,None], times[None,:]) -> gain matrix.
    Ideal for noise sweeps (whooshes, wind, risers)."""
    if is_st(x):
        return np.stack([stft_filter(x[:, c], gain_fn, nper) for c in range(2)], axis=1)
    n = len(x)
    f, t, Z = signal.stft(x, SR, nperseg=nper, noverlap=nper * 3 // 4)
    G = gain_fn(f[:, None], t[None, :])
    _, y = signal.istft(Z * G, SR, nperseg=nper, noverlap=nper * 3 // 4)
    return fit(y, n)


def bell_gain(f, fc, bw_oct):
    """Gaussian-in-log-frequency bandpass gain (for stft_filter)."""
    return np.exp(-0.5 * (np.log2(np.maximum(f, 1.0) / fc) / (bw_oct / 2.355)) ** 2)


def lp_gain(f, fc, order=2):
    return 1.0 / np.sqrt(1.0 + (np.maximum(f, 0.0) / fc) ** (2 * order))


def hp_gain(f, fc, order=2):
    ff = np.maximum(f, 1e-3)
    return 1.0 / np.sqrt(1.0 + (fc / ff) ** (2 * order))


def onepole(x, fc):
    a = np.exp(-TAU * fc / SR)
    return signal.lfilter([1 - a], [1, -a], x, axis=0)


# --------------------------------------------------------------------------- oscillators
def _phase(f, n: int, ph0: float = 0.0):
    if np.ndim(f) == 0:
        inc = np.full(n, float(f) / SR)
    else:
        inc = np.asarray(f, dtype=float)[:n] / SR
        if len(inc) < n:
            inc = np.pad(inc, (0, n - len(inc)), mode="edge")
    ph = ph0 + np.concatenate(([0.0], np.cumsum(inc[:-1])))
    return ph, inc


def _blep(t, dt):
    y = np.zeros_like(t)
    m = t < dt
    x = t[m] / dt[m]
    y[m] = x + x - x * x - 1.0
    m = t > 1.0 - dt
    x = (t[m] - 1.0) / dt[m]
    y[m] = x * x + x + x + 1.0
    return y


def sine(f, n: int, ph0: float = 0.0) -> np.ndarray:
    ph, _ = _phase(f, n, ph0)
    return np.sin(TAU * ph)


def saw(f, n: int, ph0: float = 0.0) -> np.ndarray:
    """Band-limited (polyBLEP) sawtooth."""
    ph, inc = _phase(f, n, ph0)
    t = ph % 1.0
    dt = np.clip(np.abs(inc), 1e-7, 0.5)
    return (2.0 * t - 1.0) - _blep(t, dt)


def square(f, n: int, pw: float = 0.5, ph0: float = 0.0) -> np.ndarray:
    """Band-limited (polyBLEP) pulse, DC-free."""
    ph, inc = _phase(f, n, ph0)
    t = ph % 1.0
    dt = np.clip(np.abs(inc), 1e-7, 0.5)
    y = np.where(t < pw, 1.0, -1.0)
    y += _blep(t, dt)
    y -= _blep((t - pw) % 1.0, dt)
    return y - (2.0 * pw - 1.0)


def tri(f, n: int, ph0: float = 0.0) -> np.ndarray:
    ph, _ = _phase(f, n, ph0)
    t = (ph + 0.25) % 1.0
    return 4.0 * np.abs(t - 0.5) - 1.0


def fm(fc, n: int, ratio: float, index, fb: float = 0.0, ph0: float = 0.0) -> np.ndarray:
    """Two-operator phase modulation: sin(2pi fc t + index * sin(2pi ratio fc t))."""
    fcv = fc if np.ndim(fc) else np.full(n, float(fc))
    phm, _ = _phase(np.asarray(fcv) * ratio, n)
    phc, _ = _phase(fcv, n, ph0)
    return np.sin(TAU * phc + np.asarray(index) * np.sin(TAU * phm))


def sweep(f0: float, f1: float, n: int, tau: float | None = None, curve: str = "exp") -> np.ndarray:
    """Frequency trajectory. tau given -> exponential approach f1 + (f0-f1)exp(-t/tau);
    else geometric (curve='exp') or linear glide over the whole length."""
    t = tvec(n)
    if tau is not None:
        return f1 + (f0 - f1) * np.exp(-t / tau)
    u = t / max(t[-1], 1e-9)
    if curve == "exp":
        return f0 * (f1 / f0) ** u
    return f0 + (f1 - f0) * u


# --------------------------------------------------------------------------- resonant / metallic
def modal(n: int, freqs, t60s, amps, rng=None, phase=None) -> np.ndarray:
    """Sum of exponentially decaying sinusoids (modal synthesis)."""
    t = tvec(n)
    y = np.zeros(n)
    for i, (f, T, a) in enumerate(zip(freqs, t60s, amps)):
        if f <= 0 or f >= SR * 0.47 or a == 0:
            continue
        if phase is not None:
            p = phase
        elif rng is not None:
            p = rng.uniform(0, TAU)
        else:
            p = 0.0
        y += a * np.exp(-LN1000 * t / T) * np.sin(TAU * f * t + p)
    return y


def resonate(x, freqs, t60s, gains) -> np.ndarray:
    """Excite a bank of 2-pole resonators with signal x (mono)."""
    y = np.zeros(len(x))
    for f, T, g in zip(freqs, t60s, gains):
        if f <= 0 or f >= SR * 0.47 or g == 0:
            continue
        r = np.exp(-LN1000 / (T * SR))
        w = TAU * f / SR
        b = [g * np.sin(w)]  # impulse response peak ~= g
        a = [1.0, -2.0 * r * np.cos(w), r * r]
        y += signal.lfilter(b, a, x)
    return y


# --------------------------------------------------------------------------- nonlinear / dynamics
_OS_SOS: dict = {}


def _os_filter(os: int):
    """Causal elliptic half-band-ish low-pass for oversampling (no pre-ringing before transients)."""
    if os not in _OS_SOS:
        _OS_SOS[os] = signal.ellip(10, 0.05, 90.0, 0.92 / os, output="sos")
    return _OS_SOS[os]


def saturate(x, drive: float = 2.0, asym: float = 0.0, os: int = 4) -> np.ndarray:
    """Oversampled tanh saturation, normalized so that full-scale in ~= full-scale out.
    Oversampling uses causal IIR interpolation/decimation filters, so sharp transients get no
    linear-phase pre-ringing."""
    x = np.asarray(x, dtype=float)
    if os > 1:
        sos = _os_filter(os)
        up = np.zeros((length(x) * os,) + x.shape[1:])
        up[::os] = x * os
        y = signal.sosfilt(sos, up, axis=0)
    else:
        y = x.copy()
    y = (np.tanh(drive * (y + asym)) - np.tanh(drive * asym)) / np.tanh(drive)
    if os > 1:
        y = signal.sosfilt(sos, y, axis=0)[::os]
    return fit(y, length(x))


def _env_follow(det, attack, release, hop=16):
    """Peak envelope with separate attack/release, computed on a decimated grid."""
    n = len(det)
    nb = (n + hop - 1) // hop
    padded = np.pad(det, (0, nb * hop - n))
    lvl = padded.reshape(nb, hop).max(axis=1)
    aa = np.exp(-hop / (max(attack, 1e-5) * SR))
    ar = np.exp(-hop / (max(release, 1e-5) * SR))
    env = np.empty(nb)
    e = 0.0
    for i in range(nb):
        v = lvl[i]
        e = aa * e + (1 - aa) * v if v > e else ar * e + (1 - ar) * v
        env[i] = e
    return np.interp(np.arange(n), np.arange(nb) * hop + hop / 2, env)


def compress(x, thresh_db=-18.0, ratio=4.0, attack=0.003, release=0.08, knee_db=6.0,
             makeup_db=0.0, sidechain=None) -> np.ndarray:
    src = sidechain if sidechain is not None else x
    det = np.abs(src).max(axis=1) if is_st(src) else np.abs(src)
    env = _env_follow(det, attack, release)
    lvl = a2db(env)
    over = lvl - thresh_db
    k = knee_db / 2.0
    gr = np.where(over <= -k, 0.0,
                  np.where(over >= k, over * (1 - 1 / ratio),
                           (1 - 1 / ratio) * (over + k) ** 2 / (4 * k + 1e-9)))
    g = db2a(-gr + makeup_db)
    return x * (g[:, None] if is_st(x) else g)


def limiter(x, ceiling_db=-1.0, win: float = 0.004, smooth: float = 0.010) -> np.ndarray:
    """Look-ahead brickwall limiter (zero-phase gain smoothing, offline)."""
    ceil = db2a(ceiling_db)
    a = np.abs(x).max(axis=1) if is_st(x) else np.abs(x)
    need = np.minimum(1.0, ceil / np.maximum(a, 1e-12))
    w = max(3, ns(win))
    g = minimum_filter1d(need, size=2 * w + 1, mode="nearest")
    g = uniform_filter1d(g, size=w, mode="nearest")
    if smooth > 0:
        s = max(3, ns(smooth))
        g = uniform_filter1d(minimum_filter1d(g, size=2 * s + 1, mode="nearest"), size=s, mode="nearest")
    g = np.minimum(g, need)  # guarantee
    y = x * (g[:, None] if is_st(x) else g)
    return np.clip(y, -ceil, ceil)


def transient(x, attack_db: float = 6.0, sustain_db: float = 0.0, fast=0.0008, slow=0.02) -> np.ndarray:
    """Simple transient designer (difference of fast/slow envelopes)."""
    a = np.abs(to_mono(x))
    ef = onepole(a, 1.0 / (TAU * fast))
    es = onepole(a, 1.0 / (TAU * slow))
    att = np.clip((ef - es) / (ef + 1e-9), 0.0, 1.0)
    sus = np.clip((es - ef) / (es + 1e-9), 0.0, 1.0)
    g = db2a(attack_db * att + sustain_db * sus)
    return x * (g[:, None] if is_st(x) else g)


def bitcrush(x, bits: float = 8, hold: int = 1) -> np.ndarray:
    y = x
    if hold > 1:
        idx = (np.arange(length(x)) // hold) * hold
        y = x[idx]
    q = 2.0 ** (bits - 1)
    return np.round(y * q) / q


# --------------------------------------------------------------------------- space
def make_ir(t60: float, rng, dur: float | None = None, predelay: float = 0.0, hf: float = 0.5,
            lf: float = 1.1, stereo: bool = False, er: list | None = None, buildup: float = 0.008,
            bright: float = 12000.0) -> np.ndarray:
    """Synthetic reverb IR: STFT-domain noise with frequency-dependent T60, optional early reflections.
    hf in [0,1]: how much faster highs decay. Energy-normalized (sum of squares = 1 per channel)."""
    dur = dur if dur is not None else min(t60 * 1.15, 8.0)
    n = ns(dur)
    nper = 512
    hop = nper // 4
    frames = n // hop + 5
    f = np.fft.rfftfreq(nper, 1.0 / SR)
    ft = np.array([20.0, 250.0, 1000.0, 3000.0, 6000.0, 12000.0, 22050.0])
    mult = np.array([lf, lf, 1.0, 1.0 - 0.35 * hf, 1.0 - 0.6 * hf, 1.0 - 0.8 * hf, 1.0 - 0.9 * hf])
    T = t60 * np.interp(np.log(np.maximum(f, 20.0)), np.log(ft), mult)
    tt = np.arange(frames) * hop / SR
    mag = np.exp(-LN1000 * tt[None, :] / np.maximum(T[:, None], 1e-3))
    mag *= lp_gain(f, bright, 2)[:, None]
    chans = []
    for _ in range(2 if stereo else 1):
        Z = (rng.standard_normal(mag.shape) + 1j * rng.standard_normal(mag.shape)) * mag
        _, y = signal.istft(Z, SR, nperseg=nper, noverlap=nper - hop)
        y = fit(y, n)
        if buildup > 0:
            y *= 1.0 - np.exp(-tvec(n) / buildup)
        if er:
            e = np.zeros(n)
            for (ms, g) in er:
                i = ns(ms / 1000.0)
                if i < n:
                    e[i] += g * rng.choice([-1.0, 1.0]) * (0.8 + 0.4 * rng.random())
            e = lp(e, 6000.0, 1)
            y = y / (np.sqrt(np.sum(y ** 2)) + 1e-12) + e * 1.0
        y = y / (np.sqrt(np.sum(y ** 2)) + 1e-12)
        if predelay > 0:
            y = np.concatenate([np.zeros(ns(predelay)), y])
        chans.append(y)
    return np.stack(chans, axis=1) if stereo else chans[0]


def _conv1(a, b):
    # long signals: single precision FFT convolution (2x faster, ample precision for reverbs)
    if len(a) > 400_000:
        return signal.oaconvolve(a.astype(np.float32), b.astype(np.float32)).astype(np.float64)
    return signal.oaconvolve(a, b)


def convolve(x, ir) -> np.ndarray:
    """Full-length convolution; mono x with stereo ir -> stereo."""
    if is_st(ir):
        xs = to_st(x) if not is_st(x) else x
        return np.stack([_conv1(xs[:, c], ir[:, c]) for c in range(2)], axis=1)
    if is_st(x):
        return np.stack([_conv1(x[:, c], ir) for c in range(2)], axis=1)
    return _conv1(x, ir)


def reverb(x, ir, wet: float = 0.3, dry: float = 1.0, keep_len: bool = False) -> np.ndarray:
    w = convolve(x, ir) * wet
    out = mix(x * dry if (is_st(w) == is_st(x)) else to_st(x) * dry, w)
    return fit(out, length(x)) if keep_len else out


def reflections(x, taps, lp_hz: float = 5000.0) -> np.ndarray:
    """Discrete early reflections: taps = [(delay_ms, gain), ...], progressively darker."""
    n = length(x) + ns(max(t[0] for t in taps) / 1000.0) + 1
    out = fit(x, n)
    for i, (ms, g) in enumerate(taps):
        d = ns(ms / 1000.0)
        src = lp(x, lp_hz / (1.0 + 0.35 * i), 1)
        out[d : d + length(x)] += g * src
    return out


def fb_delay(x, sec: float, fb: float = 0.4, taps: int = 6, lp_hz: float = 4000.0, hp_hz: float = 200.0,
             pingpong: bool = False) -> np.ndarray:
    """Feedback delay built as a finite tap series (each repeat darker). Returns wet only.
    Mono in + pingpong -> stereo out."""
    d = ns(sec)
    src = hp(x, hp_hz, 1)
    stereo = pingpong or is_st(x)
    n = length(x) + d * taps
    out = zeros(n, stereo)
    cur = src
    for k in range(1, taps + 1):
        cur = lp(cur, lp_hz, 1)
        g = fb ** (k - 1)
        if pingpong and not is_st(x):
            seg = np.zeros((length(cur), 2))
            seg[:, (k - 1) % 2] = cur * g * np.sqrt(2)
            out[k * d : k * d + length(cur)] += seg
        else:
            out[k * d : k * d + length(cur)] += (to_st(cur) if stereo and not is_st(cur) else cur) * g
    return out


def chorus(x, rng, depth_ms=3.0, rate=0.35, base_ms=12.0, voices=2) -> np.ndarray:
    """Stereo chorus via modulated fractional delays (linear interpolation). Returns stereo."""
    xm = to_mono(x)
    n = len(xm)
    idx = np.arange(n, dtype=float)
    out = np.zeros((n, 2))
    for c in range(2):
        acc = np.zeros(n)
        for v in range(voices):
            ph = rng.uniform(0, TAU)
            r = rate * (0.8 + 0.4 * rng.random())
            d = (base_ms + depth_ms * np.sin(TAU * r * idx / SR + ph)) * SR / 1000.0
            acc += np.interp(idx - d, idx, xm, left=0.0)
        out[:, c] = acc / voices
    return out


def stereoize(x, rng, amount: float = 0.5, t60: float = 0.08) -> np.ndarray:
    """Mono -> stereo by adding decorrelated short diffusion (keeps mono compatibility)."""
    ir = make_ir(t60, rng, dur=t60 * 1.2, stereo=True, buildup=0.001, hf=0.2)
    wet = convolve(x, ir)
    wet = fit(wet, length(x) + ns(t60))
    return mix(to_st(fit(x, length(wet))), wet * amount)


# --------------------------------------------------------------------------- loops
def fold(x, L: int) -> np.ndarray:
    """Circularly fold a rendered buffer (with spill-over tail) into a length-L loop."""
    out = x[:L].copy()
    k = L
    while k < length(x):
        seg = x[k : k + L]
        out[: length(seg)] += seg
        k += L
    return out


def circular(x, fn, reps: int = 3, pad: float | None = None) -> np.ndarray:
    """Apply a (possibly nonlinear/stateful) process to a loop so the result is seamless.
    Default: process [x x x] and keep the middle copy.  pad=seconds: process
    [tail(x), x, head(x)] with 'pad' seconds of wrap-around context on each side (cheaper for long
    loops; enough whenever the process 'forgets' within that time, e.g. compressors/limiters)."""
    L = length(x)
    if pad is not None:
        k = min(L, ns(pad))
        ext = np.concatenate([x[L - k :], x, x[:k]], axis=0)
        return fn(ext)[k : k + L]
    tiled = np.concatenate([x] * reps, axis=0)
    y = fn(tiled)
    mid = reps // 2
    return y[mid * L : (mid + 1) * L]


def loop_seam(x) -> dict:
    """Seam diagnostics: jump across the wrap vs. typical sample-to-sample motion."""
    xm = to_mono(x) if is_st(x) else x
    chans = [x[:, 0], x[:, 1]] if is_st(x) else [x]
    ratio = 0.0
    for c in chans:
        d = np.abs(np.diff(c))
        ref = np.percentile(d, 99.0) + 1e-12
        jump = abs(c[0] - c[-1])
        ratio = max(ratio, jump / ref)
    # second-derivative smoothness at the seam
    ext = np.concatenate([xm[-3:], xm[:3]])
    return {"jump_ratio": float(ratio), "seam_samples": ext.round(5).tolist()}


# --------------------------------------------------------------------------- mastering / analysis
def demean(x) -> np.ndarray:
    """Remove the mean with a sin^2-shaped correction that is exactly zero at both ends."""
    n = length(x)
    w = np.sin(np.pi * np.arange(n) / max(n - 1, 1)) ** 2
    m = x.mean(axis=0) / w.mean()
    return x - (np.outer(w, m) if is_st(x) else w * m)


def remove_dc(x, loop: bool = False, hz: float = 16.0) -> np.ndarray:
    if loop:
        y = circular(x, lambda z: hp(z, hz, 2))
        return y - y.mean(axis=0)
    return demean(hp(x, hz, 2))


def normalize(x, peak_db: float) -> np.ndarray:
    p = np.max(np.abs(x))
    return x * (db2a(peak_db) / p) if p > 0 else x


def k_weight(x):
    """Approximate ITU-R BS.1770 K-weighting (shelf + RLB high-pass)."""
    y = eq(x, "highshelf", 1681.0, 4.0, 0.707)
    return eq(y, "hp", 38.0, 0.0, 0.5)


def analyze(x) -> dict:
    n = length(x)
    st = is_st(x)
    chans = [x[:, 0], x[:, 1]] if st else [x]
    peak = float(np.max(np.abs(x)))
    rms = float(np.sqrt(np.mean(np.square(x))))
    # momentary loudness (400 ms K-weighted), sum of channel powers (BS.1770 style)
    w = min(n, ns(0.4))
    kp = sum(uniform_filter1d(np.square(k_weight(c)), size=w, mode="constant") for c in chans)
    lufs_m = float(-0.691 + 10 * np.log10(np.max(kp) + 1e-12))
    # 100 ms K-weighted max: closer to perceived loudness of short one-shots (temporal integration ~100 ms)
    w1 = min(n, ns(0.1))
    kp1 = sum(uniform_filter1d(np.square(k_weight(c)), size=w1, mode="constant") for c in chans)
    lk100 = float(-0.691 + 10 * np.log10(np.max(kp1) + 1e-12))
    # short-term RMS (50 ms) for punch
    w2 = min(n, ns(0.05))
    p50 = uniform_filter1d(np.square(to_mono(x)), size=w2, mode="constant")
    st50 = float(10 * np.log10(np.max(p50) + 1e-12))
    mono = to_mono(x)
    spec = np.abs(np.fft.rfft(mono * np.hanning(n))) ** 2
    f = np.fft.rfftfreq(n, 1.0 / SR)
    centroid = float(np.sum(f * spec) / (np.sum(spec) + 1e-20))
    return {
        "dur": n / SR,
        "ch": 2 if st else 1,
        "peak_db": float(a2db(peak)),
        "rms_db": float(a2db(rms)),
        "st50_db": st50,
        "lufs_m": lufs_m,
        "lk100": lk100,
        "centroid": centroid,
        "dc": float(np.max(np.abs(x.mean(axis=0)))),
        "first": float(np.max(np.abs(x[0]))),
        "last": float(np.max(np.abs(x[-1]))),
    }
