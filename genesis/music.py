# -*- coding: utf-8 -*-
"""Original soundtrack for the film - fully synthesized, no samples.
Outputs track.wav (48k stereo) and timeline.json (per-frame sync data @60fps)."""
import numpy as np, json
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

SR = 48000
BPM = 112.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
TOTAL_BARS = 41
END = TOTAL_BARS * BAR
N = int(END * SR)
FPS = 60
rng = np.random.default_rng(7)

def t_of(n): return np.arange(n) / SR
def f_of(m): return 440.0 * 2 ** ((m - 69) / 12)
def bar_t(b): return b * BAR
def beat_t(b, k): return b * BAR + k * BEAT

class Bus:
    def __init__(self): self.L = np.zeros(N); self.R = np.zeros(N)
    def add(self, start, sig, pan=0.0, gain=1.0):
        i = int(round(start * SR))
        if i >= N or i + len(sig) <= 0: return
        if i < 0: sig = sig[-i:]; i = 0
        n = min(len(sig), N - i)
        gl = gain * np.cos((pan + 1) * np.pi / 4); gr = gain * np.sin((pan + 1) * np.pi / 4)
        self.L[i:i+n] += sig[:n] * gl; self.R[i:i+n] += sig[:n] * gr

def lowpass(x, fc, order=2):
    sos = butter(order, min(fc, SR/2*0.98), 'low', fs=SR, output='sos'); return sosfilt(sos, x)
def highpass(x, fc, order=2):
    sos = butter(order, max(fc, 10), 'high', fs=SR, output='sos'); return sosfilt(sos, x)
def bandpass(x, lo, hi, order=2):
    sos = butter(order, [max(lo,10), min(hi, SR/2*0.98)], 'band', fs=SR, output='sos'); return sosfilt(sos, x)

def adsr(n, a, d, s, r):
    e = np.ones(n)
    ai = int(a*SR); di = int(d*SR); ri = int(r*SR)
    if ai > 0: e[:ai] = np.linspace(0, 1, ai)
    if di > 0:
        m = min(di, max(0, n-ai)); e[ai:ai+m] = np.linspace(1, s, m)
    e[ai+di:] = s
    if 0 < ri < n: e[-ri:] *= np.linspace(1, 0, ri)
    return e

def saw_bl(freq, n, nharm=24, phase=0.0):
    t = t_of(n); out = np.zeros(n)
    kmax = int(min(nharm, (SR/2.2) // freq))
    for k in range(1, kmax+1):
        out += np.sin(2*np.pi*(freq*k*t) + phase*k) / k
    return out * (2/np.pi)

# ---------------- instruments ----------------
def pad_note(midi, dur, detune=0.08, voices=3, cutoff=1800, a=0.6, r=1.2):
    n = int((dur + r) * SR)
    f0 = f_of(midi); out = np.zeros(n)
    for v in range(voices):
        det = (v - (voices-1)/2) * detune
        f = f0 * 2 ** (det/12)
        out += saw_bl(f, n, nharm=20, phase=rng.uniform(0, 6.28)) * (0.6 if v != voices//2 else 1.0)
    out = lowpass(out, cutoff * rng.uniform(0.8, 1.2))
    out *= adsr(n, a, 0.3, 0.85, r)
    return out / voices

def pluck(midi, dur=0.5, bright=1.0):
    n = int(dur*SR); t = t_of(n); f = f_of(midi)
    out = np.zeros(n)
    for k in range(1, 8):
        out += np.sin(2*np.pi*f*k*t*(1 + 0.0008*k)) * np.exp(-t*(4 + 3.0*k/bright)) / k**1.2
    out *= np.exp(-t*3.0)
    out[:48] *= np.linspace(0, 1, 48)
    return out

def bass_note(midi, dur):
    n = int(dur*SR); t = t_of(n); f = f_of(midi)
    sub = np.sin(2*np.pi*f*t)
    s = saw_bl(f, n, nharm=16) + 0.5*saw_bl(f*1.005, n, nharm=12)
    lo = lowpass(s, 250, 2); hi = lowpass(s, 1400, 2)
    k = np.exp(-t*9)
    s = lo*(1-k) + hi*k
    out = 0.65*sub + 0.5*s
    return out * adsr(n, 0.005, 0.1, 0.8, 0.06)

def lead_note(midi, dur, glide_from=None):
    n = int((dur+0.35)*SR); t = t_of(n); f = f_of(midi)
    vib = 1 + 0.004*np.sin(2*np.pi*5.5*t) * np.clip((t-0.15)/0.4, 0, 1)
    if glide_from is not None:
        f0 = f_of(glide_from); fr = f0 + (f - f0)*np.clip(t/0.06, 0, 1)
    else: fr = np.full(n, f)
    ph = 2*np.pi*np.cumsum(fr*vib)/SR
    out = np.zeros(n)
    for det, g in ((-0.12, 0.55), (0.0, 1.0), (0.12, 0.55), (-7, 0.25), (12.0, 0.18)):
        pk = ph * 2**(det/12)
        for k in range(1, 12): out += g*np.sin(pk*k)/k
    out = lowpass(out, 2600) + 0.3*lowpass(out, 900)
    out *= adsr(n, 0.02, 0.2, 0.75, 0.35)
    return out / 3.0

def kick():
    n = int(0.45*SR); t = t_of(n)
    f = 42 + 190*np.exp(-t*28)
    ph = 2*np.pi*np.cumsum(f)/SR
    body = np.sin(ph) * np.exp(-t*5.5)
    click = highpass(rng.normal(0, 1, n), 2500) * np.exp(-t*140) * 0.5
    return np.tanh(1.6*(body + click))

def clap():
    n = int(0.3*SR); t = t_of(n)
    noise = rng.normal(0, 1, n)
    env = np.zeros(n)
    for d in (0, 0.012, 0.024, 0.036): env += np.exp(-(t-d)*60) * (t >= d)
    env += 0.6*np.exp(-t*12)
    return bandpass(noise, 900, 6000) * env * 0.55

def hat(open_=False):
    dur = 0.25 if open_ else 0.07
    n = int(dur*SR); t = t_of(n)
    noise = rng.normal(0, 1, n)
    return highpass(noise, 7000, 4) * np.exp(-t*(14 if open_ else 70)) * 0.35

def riser(dur):
    n = int(dur*SR); t = t_of(n); x = t/dur
    noise = rng.normal(0, 1, n)
    out = np.zeros(n)
    chunks = 24
    for c in range(chunks):
        a = int(n*c/chunks); b = int(n*(c+1)/chunks)
        fc = 200 * (40 ** (c/(chunks-1)))
        out[a:b] = bandpass(noise[a:b], fc*0.6, fc*1.6)
    tone = np.sin(2*np.pi*np.cumsum(f_of(50)*(1+3*x**2))/SR) * 0.3
    return (out*0.8 + tone) * (x**2.2)

def impact():
    n = int(3.0*SR); t = t_of(n)
    f = 38 + 60*np.exp(-t*8)
    boom = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t*1.6)
    wash = lowpass(rng.normal(0, 1, n), 2500) * np.exp(-t*3.2) * 0.5
    return np.tanh(1.3*(boom + wash))

def ping(midi, dur=2.5):
    n = int(dur*SR); t = t_of(n); f = f_of(midi)
    return (np.sin(2*np.pi*f*t) + 0.3*np.sin(2*np.pi*f*2.01*t)) * np.exp(-t*2.2) * 0.4

# ---------------- score ----------------
CHORDS = ['Dm', 'Bb', 'F', 'C']
PAD = {'Dm': [50, 57, 62, 65, 69, 72], 'Bb': [46, 58, 62, 65, 69], 'F': [53, 57, 60, 64, 69], 'C': [48, 55, 60, 62, 64, 67]}
ROOT = {'Dm': 38, 'Bb': 34, 'F': 41, 'C': 36}
ARP = {'Dm': [62, 65, 69, 74, 77, 81, 86, 81], 'Bb': [58, 62, 65, 70, 74, 77, 82, 77], 'F': [60, 64, 69, 72, 76, 81, 84, 81], 'C': [60, 64, 67, 72, 74, 79, 84, 79]}
PHRASE_A = [(74,1),(77,1),(81,2),(82,1.5),(81,.5),(79,2),(77,1),(76,1),(74,2),(72,1),(74,1),(76,2)]
PHRASE_A2 = [(74,1),(77,1),(81,2),(82,1.5),(81,.5),(79,2),(77,1),(79,1),(81,2),(84,1),(82,1),(81,2)]
PHRASE_B = [(81,1),(84,1),(86,2),(82,1.5),(81,.5),(79,1),(81,1),(77,1),(79,1),(81,2),(84,2),(86,1),(84,1)]
PHRASE_B2 = [(86,1),(84,1),(81,2),(82,1.5),(84,.5),(86,2),(84,1),(81,1),(79,2),(77,1),(79,1),(74,2)]

def chord_at(bar): return CHORDS[(bar - 4) % 4]

bus_pad, bus_arp, bus_bass, bus_drum, bus_lead, bus_fx, bus_drone = (Bus() for _ in range(7))
kicks, claps, impacts = [], [], []

# --- S0 (bars 0-4): drone + breath + pings
n0 = int((bar_t(4) + 2.0) * SR); t0 = t_of(n0)
breath = 0.55 + 0.45*np.sin(2*np.pi*t0/4.0 - np.pi/2)
drone = (np.sin(2*np.pi*f_of(26)*t0) + 0.4*np.sin(2*np.pi*f_of(38)*t0) + 0.15*np.sin(2*np.pi*f_of(45)*t0))
drone *= breath * np.clip(t0/1.5, 0, 1)
air = lowpass(highpass(rng.normal(0, 1, n0), 600), 3000) * 0.05 * breath**2
drone_sig = (drone*0.5 + air)
drone_sig[-int(2.0*SR):] *= np.linspace(1, 0, int(2.0*SR))
bus_drone.add(0, drone_sig, 0, 0.9)
for i, (tt, m) in enumerate([(4.0, 86), (6.0, 93), (7.2, 88)]):
    bus_fx.add(tt, ping(m), pan=(-0.4, 0.5, 0.0)[i], gain=0.5)
n1 = int((bar_t(12) - bar_t(4)) * SR)
sub = np.sin(2*np.pi*f_of(38)*t_of(n1)) * adsr(n1, 2.0, 0.1, 1.0, 3.0) * 0.25
bus_drone.add(bar_t(4), sub)

# --- pads bars 4..38
for bar in range(4, 38):
    ch = chord_at(bar)
    gain = 0.42 if bar < 36 else 0.5
    for i, m in enumerate(PAD[ch]):
        pan = (i - 2.5) * 0.28
        cut = 1400 if bar < 12 else (2200 if bar < 28 else 2800)
        if bar >= 36: cut = 1200
        bus_pad.add(bar_t(bar) - 0.03, pad_note(m, BAR, cutoff=cut), pan=pan, gain=gain / len(PAD[ch]) * 2.4)
for i, m in enumerate(PAD['Dm']):
    bus_pad.add(bar_t(38), pad_note(m, 3*BAR, cutoff=900, a=1.5, r=4.0), pan=(i-2.5)*0.28, gain=0.16)

# --- arp bars 8..38 (16ths)
for bar in range(8, 38):
    ch = chord_at(bar); pat = ARP[ch]
    for s in range(16):
        tt = bar_t(bar) + s * BEAT/4
        m = pat[s % 8] + (12 if (bar >= 28 and s % 8 in (4, 6)) else 0)
        vel = 1.0 if s % 4 == 0 else (0.7 if s % 2 == 0 else 0.55)
        if bar < 12: vel *= 0.6 + 0.4*(bar-8)/4
        if bar >= 36: vel *= 0.55
        bright = 1.0 if bar < 20 else 1.6
        bus_arp.add(tt, pluck(m, 0.45, bright), pan=np.sin(s*0.9)*0.7, gain=0.25*vel)

# --- bass bars 12..36 (8ths)
for bar in range(12, 36):
    ch = chord_at(bar); root = ROOT[ch]
    for e in range(8):
        tt = bar_t(bar) + e*BEAT/2
        m = root + (12 if e in (3, 7) and bar >= 20 else 0)
        bus_bass.add(tt, bass_note(m, BEAT/2*0.92), gain=0.55)

# --- drums
for bar in range(12, 36):
    for b in range(4):
        tt = beat_t(bar, b)
        kicks.append(tt)
        bus_drum.add(tt, kick(), gain=0.95)
        if bar >= 16 and b in (1, 3):
            claps.append(tt); bus_drum.add(tt, clap(), gain=0.8)
    for s in range(16):
        tt = bar_t(bar) + s*BEAT/4
        if bar >= 20 or s % 2 == 0:
            op = (s % 4 == 2) and bar >= 20
            bus_drum.add(tt, hat(op), pan=0.3 if s % 2 else -0.2, gain=(0.9 if s % 4 == 0 else 0.5) * (0.6 if bar < 20 else 1.0))
    if bar % 4 == 3 and bar >= 15:
        for s in range(8, 16):
            tt = bar_t(bar) + s*BEAT/4
            if s >= 12 or s % 2 == 0:
                bus_drum.add(tt, clap(), gain=0.35 + 0.5*(s-8)/8)
for bar in (36, 37):
    tt = bar_t(bar); kicks.append(tt); bus_drum.add(tt, kick(), gain=0.7)

# --- lead
def play_phrase(bar0, phrase, gain, octave=0):
    tt = bar_t(bar0); prev = None
    for m, d in phrase:
        m = m + octave
        bus_lead.add(tt, lead_note(m, d*BEAT*0.96, glide_from=prev), gain=gain)
        prev = m; tt += d*BEAT
play_phrase(20, PHRASE_A, 0.36)
play_phrase(24, PHRASE_A2, 0.4)
play_phrase(28, PHRASE_B, 0.45)
play_phrase(32, PHRASE_B2, 0.45)
play_phrase(36, [(74,2),(77,2),(81,4)], 0.22, octave=-12)

# --- risers & impacts
for b, g in ((10, 0.5), (18, 0.5), (26, 0.6), (30, 0.7)):
    bus_fx.add(bar_t(b), riser(2*BAR), gain=g)
for b in (4, 12, 20, 28, 32):
    impacts.append(bar_t(b)); bus_fx.add(bar_t(b), impact(), gain=(0.9 if b in (4, 32) else 0.6))

# ---------------- mix ----------------
def sidechain_env(times, depth=0.55, rate=7.0):
    env = np.ones(N); t = t_of(N)
    for tk in times:
        i = int(tk*SR); n = int(0.5*SR)
        if i >= N: continue
        seg = t[:min(n, N-i)]
        env[i:i+len(seg)] = np.minimum(env[i:i+len(seg)], 1 - depth*np.exp(-seg*rate))
    return env

sc = sidechain_env(kicks)
L = (bus_pad.L*sc + bus_bass.L*sc + bus_arp.L*(0.5+0.5*sc) + bus_drum.L + bus_lead.L + bus_fx.L + bus_drone.L)
R = (bus_pad.R*sc + bus_bass.R*sc + bus_arp.R*(0.5+0.5*sc) + bus_drum.R + bus_lead.R + bus_fx.R + bus_drone.R)

def make_ir(sec, decay, lp):
    n = int(sec*SR); t = t_of(n)
    ir = rng.normal(0, 1, n) * np.exp(-t*decay)
    ir[:int(0.02*SR)] *= np.linspace(0.2, 1, int(0.02*SR))
    ir = lowpass(ir, lp)
    return ir / np.sqrt(np.sum(ir**2))
irL, irR = make_ir(3.0, 2.2, 4500), make_ir(3.0, 2.2, 4500)
send_L = bus_pad.L*0.5 + bus_arp.L*0.6 + bus_lead.L*0.45 + bus_drum.L*0.12 + bus_fx.L*0.5
send_R = bus_pad.R*0.5 + bus_arp.R*0.6 + bus_lead.R*0.45 + bus_drum.R*0.12 + bus_fx.R*0.5
L += fftconvolve(send_L, irL)[:N]*0.28; R += fftconvolve(send_R, irR)[:N]*0.28
d = int(BEAT*0.75*SR)
dl = np.zeros(N); dr = np.zeros(N)
src = (bus_arp.L + bus_arp.R)*0.5 + (bus_lead.L + bus_lead.R)*0.3
for k in range(4):
    g = 0.38 ** (k+1); off = d*(k+1)
    if k % 2 == 0: dl[off:] += src[:N-off]*g
    else: dr[off:] += src[:N-off]*g
L += lowpass(dl, 3500); R += lowpass(dr, 3500)

L = highpass(L, 24); R = highpass(R, 24)
peak = max(np.abs(L).max(), np.abs(R).max())
L = np.tanh(L/peak*1.6)/np.tanh(1.6); R = np.tanh(R/peak*1.6)/np.tanh(1.6)
peak = max(np.abs(L).max(), np.abs(R).max())
L *= 0.95/peak; R *= 0.95/peak
fo = int(2.5*SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)
wavfile.write('track.wav', SR, (np.stack([L, R], axis=1)*32767).astype(np.int16))

# ---------------- timeline ----------------
frames = int(np.ceil(END*FPS))
tf = np.arange(frames)/FPS
def env_from(times, rate):
    out = np.zeros(frames)
    for tk in times:
        m = tf >= tk
        out[m] = np.maximum(out[m], np.exp(-(tf[m]-tk)*rate))
    return out
mono = (L+R)*0.5
rms = np.sqrt(np.convolve(mono**2, np.ones(2400)/2400, mode='same'))
rms_f = np.interp(tf, t_of(N), rms); rms_f /= rms_f.max()
lead_env = np.convolve(np.abs(bus_lead.L + bus_lead.R), np.ones(1200)/1200, mode='same')
lead_f = np.interp(tf, t_of(N), lead_env); lead_f /= max(lead_f.max(), 1e-9)
timeline = {
    'fps': FPS, 'bpm': BPM, 'bar': BAR, 'beat': BEAT, 'end': END, 'frames': frames,
    'kick': np.round(env_from(kicks, 9.0), 4).tolist(),
    'clap': np.round(env_from(claps, 12.0), 4).tolist(),
    'impact': np.round(env_from(impacts, 1.8), 4).tolist(),
    'energy': np.round(rms_f, 4).tolist(),
    'lead': np.round(lead_f, 4).tolist(),
}
json.dump(timeline, open('timeline.json', 'w'))
print('ok', END, frames)
