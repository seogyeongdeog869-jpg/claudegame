#!/usr/bin/env python3
"""
Procedural music + SFX generator for ETHERGARD.
Synthesizes multi-track songs (melody / harmony / bass / pad / drums) with
ADSR envelopes, several oscillator timbres, and a feedback-delay reverb.
Outputs 16-bit stereo WAV files into assets/audio/.
"""
import os, struct, math, wave
import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "audio")
os.makedirs(OUT, exist_ok=True)

# ----------------------------------------------------------------------------
# music theory helpers
# ----------------------------------------------------------------------------
NOTE_BASE = {'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,
             'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}

def note_freq(name):
    """'A4' -> 440.0 ; midi standard, A4 = 440Hz."""
    if name is None:
        return 0.0
    # split pitch class and octave
    i = 1
    if len(name) > 1 and name[1] in ('#', 'b'):
        i = 2
    pc = name[:i]
    octave = int(name[i:])
    midi = 12 * (octave + 1) + NOTE_BASE[pc]
    return 440.0 * (2 ** ((midi - 69) / 12.0))

# ----------------------------------------------------------------------------
# oscillators
# ----------------------------------------------------------------------------
def _phase(freq, n):
    return 2 * np.pi * freq * np.arange(n) / SR

def osc_sine(freq, n):
    return np.sin(_phase(freq, n))

def osc_triangle(freq, n):
    p = (np.arange(n) * freq / SR) % 1.0
    return 2 * np.abs(2 * p - 1) - 1

def osc_square(freq, n, duty=0.5):
    p = (np.arange(n) * freq / SR) % 1.0
    return np.where(p < duty, 1.0, -1.0)

def osc_saw(freq, n):
    p = (np.arange(n) * freq / SR) % 1.0
    return 2 * p - 1

def osc_fm(freq, n, ratio=2.0, index=3.0):
    t = np.arange(n) / SR
    mod = np.sin(2 * np.pi * freq * ratio * t) * index
    return np.sin(2 * np.pi * freq * t + mod)

def osc_pulse_soft(freq, n):
    # band-limited-ish soft square via summed harmonics
    out = np.zeros(n)
    for k in (1, 3, 5, 7, 9):
        out += np.sin(_phase(freq * k, n)) / k
    return out * 0.8

OSC = {
    'sine': lambda f, n: osc_sine(f, n),
    'tri':  lambda f, n: osc_triangle(f, n),
    'sqr':  lambda f, n: osc_square(f, n, 0.5),
    'pls':  lambda f, n: osc_square(f, n, 0.30),
    'saw':  lambda f, n: osc_saw(f, n),
    'fm':   lambda f, n: osc_fm(f, n, 2.0, 4.0),
    'fmbell': lambda f, n: osc_fm(f, n, 3.5, 6.0),
    'soft': lambda f, n: osc_pulse_soft(f, n),
}

# ----------------------------------------------------------------------------
# envelope
# ----------------------------------------------------------------------------
def adsr(n, a=0.01, d=0.08, s=0.7, r=0.10):
    a_n = max(1, int(a * SR)); d_n = max(1, int(d * SR)); r_n = max(1, int(r * SR))
    s_n = max(0, n - a_n - d_n - r_n)
    env = np.zeros(n)
    idx = 0
    env[idx:idx+a_n] = np.linspace(0, 1, a_n); idx += a_n
    if idx < n:
        seg = min(d_n, n - idx)
        env[idx:idx+seg] = np.linspace(1, s, seg); idx += seg
    if idx < n:
        seg = min(s_n, n - idx)
        env[idx:idx+seg] = s; idx += seg
    if idx < n:
        seg = n - idx
        env[idx:idx+seg] = np.linspace(env[idx-1] if idx > 0 else s, 0, seg)
    return env

def note(freq, dur, timbre='tri', vol=0.5, a=0.01, d=0.10, s=0.65, r=0.12, detune=0.0):
    n = max(1, int(dur * SR))
    if freq <= 0:
        return np.zeros(n)
    wave_ = OSC[timbre](freq, n)
    if detune:
        wave_ = 0.6 * wave_ + 0.4 * OSC[timbre](freq * (1 + detune), n)
    env = adsr(n, a, d, s, r)
    return wave_ * env * vol

# ----------------------------------------------------------------------------
# drums
# ----------------------------------------------------------------------------
def kick(dur=0.22, vol=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 120 * np.exp(-t * 22) + 45
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 9)
    click = (np.random.rand(n) * 2 - 1) * np.exp(-t * 120) * 0.3
    return (body + click) * vol

def snare(dur=0.18, vol=0.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = (np.random.rand(n) * 2 - 1) * np.exp(-t * 26)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.5
    return (noise + tone) * vol

def hihat(dur=0.06, vol=0.28):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = (np.random.rand(n) * 2 - 1) * np.exp(-t * 90)
    return noise * vol

def crash(dur=0.9, vol=0.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = (np.random.rand(n) * 2 - 1) * np.exp(-t * 4.5)
    return noise * vol

# ----------------------------------------------------------------------------
# effects
# ----------------------------------------------------------------------------
def reverb(sig, mix=0.25, decay=0.4, delays=(0.031, 0.047, 0.071, 0.093)):
    out = sig.copy()
    for dl in delays:
        d = int(dl * SR)
        if d <= 0 or d >= len(sig):
            continue
        echo = np.zeros_like(sig)
        echo[d:] = sig[:-d] * decay
        out += echo * mix
    return out

def soft_clip(x):
    return np.tanh(x * 1.3) / np.tanh(1.3)

# ----------------------------------------------------------------------------
# sequencer
# ----------------------------------------------------------------------------
class Track:
    def __init__(self, total_sec):
        self.buf = np.zeros(int(total_sec * SR) + SR)
    def add(self, at_sec, samples, pan=0.5):
        i = int(at_sec * SR)
        j = min(len(self.buf), i + len(samples))
        self.buf[i:j] += samples[:j - i]
    def get(self):
        return self.buf

def render_stereo(tracks_pan, total_sec, master=0.9, rev=0.22):
    L = np.zeros(int(total_sec * SR) + SR)
    R = np.zeros_like(L)
    for buf, pan in tracks_pan:
        b = buf[:len(L)]
        L[:len(b)] += b * (1 - pan)
        R[:len(b)] += b * pan
    L = reverb(L, mix=rev); R = reverb(R, mix=rev)
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-6)
    g = master / peak
    L = soft_clip(L * g); R = soft_clip(R * g)
    return L, R

def save_wav(path, L, R):
    data = np.zeros((len(L), 2))
    data[:, 0] = L; data[:, 1] = R
    data = np.clip(data, -1, 1)
    ints = (data * 32767).astype('<i2')
    with wave.open(path, 'w') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(ints.tobytes())
    print(f"  wrote {os.path.basename(path)}  {os.path.getsize(path)/1e6:.2f} MB")

# ----------------------------------------------------------------------------
# song construction helpers
# ----------------------------------------------------------------------------
def chord_notes(root, quality, octave):
    """return list of note names for a triad/7th."""
    base = NOTE_BASE[root]
    intervals = {
        'maj':  [0, 4, 7],
        'min':  [0, 3, 7],
        'maj7': [0, 4, 7, 11],
        'min7': [0, 3, 7, 10],
        'dom7': [0, 4, 7, 10],
        'sus':  [0, 5, 7],
        'dim':  [0, 3, 6],
        'add9': [0, 4, 7, 14],
    }[quality]
    names = []
    keys = list(NOTE_BASE.keys())
    for iv in intervals:
        semi = base + iv
        oc = octave + semi // 12
        pc = semi % 12
        # pick a canonical name
        name = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][pc]
        names.append(f"{name}{oc}")
    return names

def build_song(name, bpm, bars, prog, scale_notes, cfg):
    """
    prog: list of (root, quality) per bar (cycled)
    scale_notes: list of note names (one octave, e.g. C major) for melody
    cfg: dict of feature toggles/volumes
    """
    beat = 60.0 / bpm
    bar_len = beat * 4
    total = bars * bar_len + 2.0
    rng = np.random.default_rng(cfg.get('seed', 7))

    t_mel = Track(total); t_harm = Track(total); t_bass = Track(total)
    t_pad = Track(total); t_drum = Track(total); t_arp = Track(total)

    mel_timbre = cfg.get('mel', 'tri')
    bass_timbre = cfg.get('bass', 'saw')
    pad_timbre = cfg.get('pad', 'soft')
    arp_timbre = cfg.get('arp', 'sine')

    # melody scale across two octaves
    mel_pool = []
    for nm in scale_notes:
        mel_pool.append(nm)
    for nm in scale_notes:
        i = 1
        if len(nm) > 1 and nm[1] == '#':
            i = 2
        mel_pool.append(f"{nm[:i]}{int(nm[i:])+1}")

    prev = len(mel_pool) // 2
    for b in range(bars):
        bar_t = b * bar_len
        root, qual = prog[b % len(prog)]
        cn = chord_notes(root, qual, cfg.get('chord_oct', 3))

        # --- pad: sustained chord ---
        if cfg.get('pad_on', True):
            for cnm in cn:
                t_pad.add(bar_t, note(note_freq(cnm), bar_len * 0.98, pad_timbre,
                          vol=cfg.get('pad_vol', 0.12), a=0.25, d=0.3, s=0.8, r=0.6,
                          detune=0.006), pan=0.5)

        # --- bass: root on beats ---
        if cfg.get('bass_on', True):
            bpat = cfg.get('bass_pat', [0, 2])
            broot = f"{root}{cfg.get('bass_oct', 2)}"
            fifth = chord_notes(root, qual, cfg.get('bass_oct', 2))[2]
            for k in bpat:
                nm = broot if k % 2 == 0 else fifth
                t_bass.add(bar_t + k * beat, note(note_freq(nm), beat * 0.9,
                           bass_timbre, vol=cfg.get('bass_vol', 0.30),
                           a=0.005, d=0.08, s=0.7, r=0.1), pan=0.5)

        # --- harmony stabs ---
        if cfg.get('harm_on', True):
            for k in cfg.get('harm_pat', [1, 3]):
                for cnm in cn[:3]:
                    t_harm.add(bar_t + k * beat, note(note_freq(cnm), beat * 0.4,
                               cfg.get('harm', 'pls'), vol=cfg.get('harm_vol', 0.08),
                               a=0.005, d=0.05, s=0.5, r=0.1), pan=0.42)

        # --- arpeggio ---
        if cfg.get('arp_on', False):
            steps = 8
            for st in range(steps):
                cnm = cn[st % len(cn)]
                oc = 0 if st < 4 else 1
                f = note_freq(cnm) * (2 ** oc)
                t_arp.add(bar_t + st * (beat / 2), note(f, beat / 2 * 0.9, arp_timbre,
                          vol=cfg.get('arp_vol', 0.10), a=0.005, d=0.05, s=0.4, r=0.05),
                          pan=0.6)

        # --- melody ---
        if cfg.get('mel_on', True):
            # rhythm pattern of note durations in beats
            rhythms = cfg.get('rhythms', [[1, 1, 0.5, 0.5, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 1, 1]])
            rh = rhythms[b % len(rhythms)]
            tt = 0.0
            for dur in rh:
                if tt >= 4:
                    break
                # step melodically, prefer chord tones on strong beats
                if rng.random() < 0.55:
                    step = rng.choice([-2, -1, 1, 2])
                    prev = int(np.clip(prev + step, 0, len(mel_pool) - 1))
                else:
                    prev = int(np.clip(prev + rng.choice([-1, 0, 1]), 0, len(mel_pool) - 1))
                nm = mel_pool[prev]
                if rng.random() < cfg.get('rest_prob', 0.12):
                    tt += dur; continue
                t_mel.add(bar_t + tt * beat, note(note_freq(nm), dur * beat * 0.92,
                          mel_timbre, vol=cfg.get('mel_vol', 0.22), a=0.008, d=0.10,
                          s=0.6, r=0.12, detune=cfg.get('mel_detune', 0.0)), pan=0.5)
                tt += dur

        # --- drums ---
        if cfg.get('drum_on', False):
            style = cfg.get('drum_style', 'rock')
            if style == 'rock':
                t_drum.add(bar_t + 0 * beat, kick(vol=0.9))
                t_drum.add(bar_t + 2 * beat, kick(vol=0.9))
                t_drum.add(bar_t + 1 * beat, snare(vol=0.6))
                t_drum.add(bar_t + 3 * beat, snare(vol=0.6))
                for k in range(8):
                    t_drum.add(bar_t + k * (beat / 2), hihat(vol=0.22))
            elif style == 'epic':
                t_drum.add(bar_t + 0 * beat, kick(vol=1.0))
                t_drum.add(bar_t + 1.5 * beat, kick(vol=0.7))
                t_drum.add(bar_t + 2 * beat, kick(vol=1.0))
                t_drum.add(bar_t + 3 * beat, snare(vol=0.7))
                if b % 4 == 3:
                    t_drum.add(bar_t + 3.5 * beat, snare(vol=0.5))
                    t_drum.add(bar_t + 3.75 * beat, snare(vol=0.6))
                if b % 8 == 0:
                    t_drum.add(bar_t, crash(vol=0.35))
            elif style == 'light':
                t_drum.add(bar_t + 0 * beat, kick(vol=0.6))
                t_drum.add(bar_t + 2 * beat, snare(vol=0.35))
                for k in range(4):
                    t_drum.add(bar_t + k * beat + beat/2, hihat(vol=0.15))

    stereo_tracks = [
        (t_bass.get(), 0.5), (t_pad.get(), 0.5), (t_harm.get(), 0.40),
        (t_arp.get(), 0.62), (t_mel.get(), 0.52), (t_drum.get(), 0.5),
    ]
    L, R = render_stereo(stereo_tracks, total, master=cfg.get('master', 0.92),
                         rev=cfg.get('rev', 0.22))
    save_wav(os.path.join(OUT, name + ".wav"), L, R)

# ----------------------------------------------------------------------------
# SONGS
# ----------------------------------------------------------------------------
def C_major(): return ['C4','D4','E4','F4','G4','A4','B4']
def A_minor(): return ['A3','B3','C4','D4','E4','F4','G4']
def D_minor(): return ['D4','E4','F4','G4','A4','A#4','C5']
def E_minor(): return ['E4','F#4','G4','A4','B4','C5','D5']
def G_major(): return ['G3','A3','B3','C4','D4','E4','F#4']

def make_all():
    print("Generating music...")

    # 1) Title theme - majestic, slow, emotional
    build_song("title", bpm=76, bars=16,
        prog=[('C','maj7'),('A','min7'),('F','maj7'),('G','dom7'),
              ('C','maj7'),('A','min7'),('D','min7'),('G','dom7')],
        scale_notes=C_major(),
        cfg=dict(seed=11, mel='fmbell', bass='sine', pad='soft', mel_vol=0.24,
                 pad_vol=0.16, bass_vol=0.26, harm_vol=0.06, chord_oct=3,
                 drum_on=True, drum_style='light', arp_on=True, arp='sine',
                 arp_vol=0.07, rest_prob=0.18, rev=0.32, master=0.9,
                 rhythms=[[2, 1, 1], [1, 1, 2], [2, 2], [1.5, 0.5, 2]]))

    # 2) Town - warm, cozy, folk
    build_song("town", bpm=104, bars=16,
        prog=[('G','maj'),('C','maj'),('D','maj'),('G','maj'),
              ('E','min'),('C','maj'),('D','maj'),('G','maj')],
        scale_notes=G_major(),
        cfg=dict(seed=23, mel='tri', bass='saw', pad='soft', mel_vol=0.22,
                 pad_vol=0.10, bass_vol=0.28, harm_vol=0.08, chord_oct=3,
                 drum_on=True, drum_style='light', arp_on=True, arp='sine',
                 arp_vol=0.09, rest_prob=0.14, rev=0.22,
                 rhythms=[[1,1,0.5,0.5,1],[0.5,0.5,1,1,1],[1,0.5,0.5,1,1]]))

    # 3) Overworld / field - adventurous
    build_song("field", bpm=120, bars=16,
        prog=[('C','maj'),('G','maj'),('A','min'),('F','maj'),
              ('C','maj'),('G','maj'),('F','maj'),('G','dom7')],
        scale_notes=C_major(),
        cfg=dict(seed=31, mel='pls', bass='saw', pad='soft', mel_vol=0.22,
                 pad_vol=0.09, bass_vol=0.30, harm_vol=0.08, chord_oct=3,
                 drum_on=True, drum_style='rock', arp_on=True, arp='sine',
                 arp_vol=0.08, rest_prob=0.10, rev=0.20,
                 rhythms=[[1,0.5,0.5,1,1],[0.5,0.5,0.5,0.5,1,1],[1,1,0.5,0.5,1]]))

    # 4) Forest / mystic - eerie, minor
    build_song("forest", bpm=88, bars=16,
        prog=[('E','min'),('C','maj7'),('A','min7'),('B','min'),
              ('E','min'),('G','maj'),('A','min'),('B','dom7')],
        scale_notes=E_minor(),
        cfg=dict(seed=42, mel='fmbell', bass='sine', pad='soft', mel_vol=0.20,
                 pad_vol=0.15, bass_vol=0.24, harm_vol=0.05, chord_oct=3,
                 drum_on=True, drum_style='light', arp_on=True, arp='tri',
                 arp_vol=0.08, rest_prob=0.22, rev=0.36,
                 rhythms=[[2,1,1],[1,1,1,1],[2,2],[1.5,0.5,1,1]]))

    # 5) Dungeon - tense, dark
    build_song("dungeon", bpm=100, bars=16,
        prog=[('A','min'),('F','maj'),('G','maj'),('E','dom7'),
              ('A','min'),('D','min'),('E','dom7'),('A','min')],
        scale_notes=A_minor(),
        cfg=dict(seed=53, mel='saw', bass='saw', pad='soft', mel_vol=0.18,
                 pad_vol=0.13, bass_vol=0.32, harm_vol=0.07, chord_oct=2,
                 drum_on=True, drum_style='rock', arp_on=True, arp='sqr',
                 arp_vol=0.07, rest_prob=0.16, rev=0.30, mel_detune=0.004,
                 rhythms=[[1,1,1,1],[0.5,0.5,1,1,1],[1,0.5,0.5,1,1]]))

    # 6) Boss - epic, driving, heroic-dark
    build_song("boss", bpm=148, bars=16,
        prog=[('D','min'),('A#','maj'),('C','maj'),('A','dom7'),
              ('D','min'),('F','maj'),('G','min'),('A','dom7')],
        scale_notes=D_minor(),
        cfg=dict(seed=67, mel='saw', bass='saw', pad='soft', mel_vol=0.22,
                 pad_vol=0.14, bass_vol=0.34, harm_vol=0.10, chord_oct=3,
                 drum_on=True, drum_style='epic', arp_on=True, arp='sqr',
                 arp_vol=0.10, rest_prob=0.06, rev=0.26, mel_detune=0.005,
                 master=0.95,
                 rhythms=[[0.5,0.5,0.5,0.5,1,1],[1,0.5,0.5,1,1],[0.5,0.5,1,0.5,0.5,1]]))

    # 7) Victory fanfare - short
    build_song("victory", bpm=120, bars=8,
        prog=[('C','maj'),('G','maj'),('A','min'),('F','maj'),
              ('C','maj'),('F','maj'),('G','dom7'),('C','maj')],
        scale_notes=C_major(),
        cfg=dict(seed=88, mel='fmbell', bass='sine', pad='soft', mel_vol=0.26,
                 pad_vol=0.16, bass_vol=0.28, harm_vol=0.10, chord_oct=3,
                 drum_on=True, drum_style='epic', arp_on=True, arp_vol=0.10,
                 rest_prob=0.05, rev=0.30, master=0.94))

# ----------------------------------------------------------------------------
# SFX
# ----------------------------------------------------------------------------
def sfx_save(name, mono, vol=0.9):
    mono = mono / max(np.max(np.abs(mono)), 1e-6) * vol
    mono = soft_clip(mono)
    save_wav(os.path.join(OUT, name + ".wav"), mono, mono.copy())

def make_sfx():
    print("Generating SFX...")
    rng = np.random.default_rng(1)

    # sword swing - whoosh
    n = int(0.18 * SR); t = np.arange(n) / SR
    noise = (rng.random(n) * 2 - 1)
    # bandpass-ish sweep via amplitude
    sweep = np.sin(2 * np.pi * (400 + 1800 * t) * t) * 0.2
    body = noise * np.exp(-t * 22) * (0.5 + 0.5 * np.sin(np.pi * t / 0.18))
    sfx_save("swing", body + sweep * np.exp(-t*18), 0.7)

    # hit - impact
    n = int(0.14 * SR); t = np.arange(n) / SR
    imp = np.sin(2*np.pi*160*t) * np.exp(-t*30) + (rng.random(n)*2-1)*np.exp(-t*55)*0.6
    sfx_save("hit", imp, 0.8)

    # enemy hit (softer, higher)
    n = int(0.12 * SR); t = np.arange(n)/SR
    eh = np.sin(2*np.pi*260*t)*np.exp(-t*34) + (rng.random(n)*2-1)*np.exp(-t*60)*0.4
    sfx_save("ehit", eh, 0.6)

    # enemy death - descending
    n = int(0.35*SR); t = np.arange(n)/SR
    f = 500*np.exp(-t*6)+60
    ph = 2*np.pi*np.cumsum(f)/SR
    death = (osc_square(1,n) * 0)  # placeholder
    death = np.sin(ph)*np.exp(-t*7) + (rng.random(n)*2-1)*np.exp(-t*20)*0.3
    sfx_save("death", death, 0.6)

    # player hurt
    n = int(0.30*SR); t = np.arange(n)/SR
    f = 300*np.exp(-t*5)+90
    ph = 2*np.pi*np.cumsum(f)/SR
    hurt = osc_saw_arr(ph)*np.exp(-t*9)*0.8 + (rng.random(n)*2-1)*np.exp(-t*16)*0.3
    sfx_save("hurt", hurt, 0.7)

    # coin / pickup
    def blip(freqs, durs, timbre='sqr'):
        parts=[]
        for f,d in zip(freqs,durs):
            parts.append(note(f,d,timbre,vol=0.8,a=0.005,d=0.02,s=0.6,r=0.03))
        return np.concatenate(parts)
    sfx_save("coin", blip([note_freq('E6'),note_freq('B6')],[0.06,0.12]), 0.5)
    sfx_save("pickup", blip([note_freq('C6'),note_freq('E6'),note_freq('G6')],[0.05,0.05,0.12]), 0.5)
    sfx_save("potion", blip([note_freq('G5'),note_freq('C6'),note_freq('E6'),note_freq('G6')],[0.05,0.05,0.05,0.14],'tri'), 0.5)

    # level up - ascending fanfare
    seq=[note_freq('C5'),note_freq('E5'),note_freq('G5'),note_freq('C6'),note_freq('E6'),note_freq('G6'),note_freq('C7')]
    parts=[note(f,0.09,'fmbell',vol=0.8,a=0.005,d=0.04,s=0.6,r=0.06) for f in seq]
    parts.append(note(note_freq('C7'),0.4,'fmbell',vol=0.9,a=0.005,d=0.1,s=0.7,r=0.3))
    sfx_save("levelup", np.concatenate(parts), 0.6)

    # magic cast - shimmer
    n=int(0.4*SR); t=np.arange(n)/SR
    cast = np.zeros(n)
    for f in [440,660,880,1100]:
        cast += np.sin(2*np.pi*f*(1+0.5*t)*t)*np.exp(-t*4)
    cast += (rng.random(n)*2-1)*np.exp(-t*8)*0.15
    sfx_save("cast", cast, 0.5)

    # fireball impact
    n=int(0.4*SR); t=np.arange(n)/SR
    fb = (rng.random(n)*2-1)*np.exp(-t*10) + np.sin(2*np.pi*90*t)*np.exp(-t*8)
    sfx_save("explode", fb, 0.7)

    # heal - warm chord swell
    n=int(0.6*SR); t=np.arange(n)/SR
    heal=np.zeros(n)
    for f in [note_freq('C5'),note_freq('E5'),note_freq('G5'),note_freq('C6')]:
        heal += np.sin(2*np.pi*f*t)
    heal *= (1-np.exp(-t*6))*np.exp(-t*2.5)
    sfx_save("heal", heal, 0.5)

    # menu move / select
    sfx_save("menu", note(note_freq('A5'),0.05,'sqr',vol=0.7,a=0.002,d=0.02,s=0.5,r=0.02), 0.35)
    sfx_save("select", blip([note_freq('C6'),note_freq('G6')],[0.04,0.08]), 0.4)

    # footstep
    n=int(0.08*SR); t=np.arange(n)/SR
    fs=(rng.random(n)*2-1)*np.exp(-t*60)*0.5 + np.sin(2*np.pi*80*t)*np.exp(-t*40)*0.3
    sfx_save("step", fs, 0.3)

    # door / stairs
    n=int(0.5*SR); t=np.arange(n)/SR
    door=np.sin(2*np.pi*(200-100*t)*t)*np.exp(-t*3)+(rng.random(n)*2-1)*np.exp(-t*6)*0.3
    sfx_save("door", door, 0.5)

    # dialogue blip
    sfx_save("talk", note(note_freq('E5'),0.04,'sqr',vol=0.5,a=0.002,d=0.02,s=0.4,r=0.02), 0.25)

    # boss roar
    n=int(0.9*SR); t=np.arange(n)/SR
    f=70+30*np.sin(2*np.pi*3*t)
    ph=2*np.pi*np.cumsum(f)/SR
    roar=osc_saw_arr(ph)*np.exp(-t*1.5)*(1-np.exp(-t*8))
    roar+=(rng.random(n)*2-1)*np.exp(-t*3)*0.2
    sfx_save("roar", roar, 0.8)

    # quest complete
    seq=[note_freq('G5'),note_freq('C6'),note_freq('E6'),note_freq('G6')]
    parts=[note(f,0.12,'fmbell',vol=0.8,a=0.005,d=0.05,s=0.6,r=0.08) for f in seq]
    sfx_save("quest", np.concatenate(parts), 0.5)

    # game over
    seq=[note_freq('C5'),note_freq('B4'),note_freq('A4'),note_freq('G4'),note_freq('F4')]
    parts=[note(f,0.22,'tri',vol=0.7,a=0.01,d=0.1,s=0.6,r=0.15) for f in seq]
    parts.append(note(note_freq('D4'),0.8,'tri',vol=0.7,a=0.01,d=0.2,s=0.6,r=0.5))
    sfx_save("gameover", np.concatenate(parts), 0.5)

    # dash
    n=int(0.16*SR); t=np.arange(n)/SR
    dash=(rng.random(n)*2-1)*np.exp(-t*24)*np.sin(np.pi*t/0.16)
    sfx_save("dash", dash, 0.4)

    # block / parry
    n=int(0.14*SR); t=np.arange(n)/SR
    blk=np.sin(2*np.pi*900*t)*np.exp(-t*30)+ (rng.random(n)*2-1)*np.exp(-t*45)*0.5
    sfx_save("block", blk, 0.5)

def osc_saw_arr(ph):
    # sawtooth from a precomputed phase array
    return 2 * ((ph / (2*np.pi)) % 1.0) - 1

if __name__ == "__main__":
    make_all()
    make_sfx()
    total = sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT))
    print(f"\nTotal audio: {total/1e6:.2f} MB across {len(os.listdir(OUT))} files")
