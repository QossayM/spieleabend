"""Baut die gemeinsamen Spielgeräusche (public/sfx/) aus echten Orchesteraufnahmen (VSCO 2 CE, CC0) und CC0-Applaus.
Aufruf: python klang/effekte.py [name …]   braucht numpy, scipy, ffmpeg. Aufnahmen landen in ~/.cache/spieleabend-klang.
Alles steht in C-Dur (passend zur Musik), teilt sich einen Raumhall und wird auf feste Lautheit gebracht."""
import os, re, subprocess, sys, urllib.parse, urllib.request
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, resample_poly

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "sfx")
CACHE = os.path.expanduser("~/.cache/spieleabend-klang")
VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/"
APPLAUS = "https://cdn.freesound.org/previews/637/637159_612689-hq.mp3"
rng = np.random.default_rng(7)

def load(path):
    """Aufnahme holen (Zwischenspeicher), als Stereo-Float, Stille am Anfang weg."""
    url = path if path.startswith("http") else VSCO + urllib.parse.quote(path + ".wav")
    f = os.path.join(CACHE, re.sub(r"[^\w.#-]", "_", path)); os.makedirs(CACHE, exist_ok=True)
    if not os.path.exists(f):
        with urllib.request.urlopen(url) as r: data = r.read()
        with open(f + ".neu", "wb") as o: o.write(data)
        os.rename(f + ".neu", f)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    a = np.abs(x).max(1); start = max(0, int(np.argmax(a > a.max() * 0.04)) - 90)
    return x[start:] / a.max()

NOTE = {"C":0, "D":2, "E":4, "F":5, "G":7, "A":9, "B":11}
def name_midi(n):
    m = re.match(r"([A-G])(#?)(-?\d)", n); return NOTE[m[1]] + (m[2] == "#") + 12 * (int(m[3]) + 1)

def pitch(x, near):
    """Echte Tonhöhe messen: Oktavnamen sind je Instrument verschieden, manche Aufnahme ist leicht verstimmt."""
    m = x.mean(1); s = m[int(.05 * SR):int(.05 * SR) + 32768]; s = s * np.hanning(len(s))
    S = np.abs(np.fft.rfft(s, 1 << 18)); hz = np.fft.rfftfreq(1 << 18, 1 / SR); best = (-1, near)
    for octave in (-1, 0, 1, 2):
        for c in np.arange(-.6, .61, .02):
            f0 = 440 * 2 ** ((near + 12 * octave + c - 69) / 12); sc = 0
            for h in range(1, 9):
                i = int(f0 * h / hz[1])
                if i < len(S) - 3: sc += S[i-2:i+3].max() / h ** .5
            for h in (.5, 1.5, 2.5): sc -= .7 * S[int(f0 * h / hz[1])]      # eine Oktave zu tief erkannt?
            if sc > best[0]: best = (sc, near + 12 * octave + c)
    return best[1]

INSTR = {
    "marimba": ("Percussion/Marimba/Marimba_hit_Outrigger_%s_loud_01", "B2 B4 C2 C4 C6 F1 F3 F5 G2 G4"),
    "glock":   ("Percussion/Glock/glock_medium_%s", "C5 C6 C7 G4 G5 G6"),
    "harfe":   ("Strings/Harp/KSHarp_%s_mf", "A2 A4 A6 B1 B3 B5 C3 C5 D2 D4 D6 E3 E5 F2 F4 F6 G3 G5"),
    "trp":     ("Brass/Trumpet/sus/Sum_SHTrumpet_sus_%s_v3_rr1", "A#3 A2 A4 C3 C5 D#3 D4 F2 F4 G3"),
    "trpk":    ("Brass/Trumpet/stac/Sum_SHTrumpet_stac_%s_v3_rr1", "A#3 A2 A4 C3 C5 D#3 D4 F2 F4 F3 G3"),
    "pos":     ("Brass/Tenor Trombone/sus/tenortbn_sus_%s_v3_1", "A#1 C#3 C3 D#1 D#3 D2 F1 F2 F3"),
    "posk":    ("Brass/Tenor Trombone/stac/tenortbn_stac_%s_v3_rr1", "A#0 A#1 A#2 D3 F1 F2 F3"),
    "posvib":  ("Brass/OldTrombone/Vibrato/Trombone_Vibrato_%s_v1_1", "A#1 A#2 A2 C2 C3 D#2 D#3 D2 D3 F2 F3 G2"),
    "horn":    ("Brass/F Horn/sus/MOHorn_sus_%s_v3_1", "A#1 A2 C1 C3 D#1 D2 F2 G1"),
    "tuba":    ("Brass/Tuba/sus/Tuba3_sus_%s_v2_rr1_Mid", "A#0 A#1 D#1 D2 F1 F2"),
    "cello":   ("Strings/Cello Section/pizzT/pizzT_%s_v2_RR1", "A2 B1 B3 C1 C3 D2 D4 E1 E3 F2 G1 G3"),
    "bass":    ("Strings/Solo Contrabass/Pizz/BKCtbss_Pizz_%s_v1_rr1", "A#0 A1 C#2 C1 D1 E0 E1 F#1 G#1 G0"),
    "geige":   ("Strings/Violin Section/Pizz/VlnEns_Pizz_%s_v2_rr1", "A2 A3 B2 B4 C4 D3 D5 E4 F#3 G2 G4"),
    "streich": ("Strings/Violin Section/susVib/VlnEns_susVib_%s_v2", "A2 A3 B2 B4 C4 D3 D5 E4 F#3 G2 G4"),
}
_tuned = {}
def zones(ins):
    if ins not in _tuned:
        pat, names = INSTR[ins]; z = []
        for n in names.split():
            x = load(pat % n); x = x[:, [int((x ** 2).sum(0).argmax())] * 2]    # ein Mikrofon statt zwei: löscht sich auf Mono-Boxen nicht aus
            z.append((pitch(x, name_midi(n)), x, n))
        shift = np.median([round((p - name_midi(n)) / 12) for p, _, n in z])        # Oktavlage des ganzen Instruments
        _tuned[ins] = [(name_midi(n) + 12 * shift + ((p - name_midi(n) + 6) % 12 - 6), x, n) for p, x, n in z]
    return _tuned[ins]

def varispeed(x, ratio):
    t = np.arange(0, len(x) - 2, ratio); return np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)

def lp(x, hz, order=2): return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x, axis=0)
def hp(x, hz, order=2): return sosfilt(butter(order, hz, "high", fs=SR, output="sos"), x, axis=0)

def note(ins, midi, dur=None, rel=.12):
    p, x, _ = min(zones(ins), key=lambda z: abs(z[0] - midi))
    x = varispeed(x, 2 ** ((midi - p) / 12))
    return cut(x, dur, rel) if dur else x

def cut(x, dur, rel=.12):
    n, r = int(dur * SR), int(rel * SR); x = x[:n + r].copy()
    k = min(r, len(x)); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2; return x

def raum():
    """Kleiner Konzertsaal: frühe Reflexionen, dann Nachhall, der in den Höhen schneller verklingt."""
    n = int(1.7 * SR); t = np.arange(n) / SR; ir = np.zeros((n, 2))
    for lo, hi, rt in ((180, 700, 1.5), (700, 2800, 1.25), (2800, 9000, .75)):
        b = sosfilt(butter(2, (lo, hi), "band", fs=SR, output="sos"), rng.standard_normal((n, 2)), axis=0); ir += b * np.exp(-6.9 * t / rt)[:, None]
    ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
    for ms, g in ((11, .5), (17, .42), (23, .36), (31, .28), (41, .2)):
        ir[int(ms / 1000 * SR), 0] += g; ir[int((ms + 2.7) / 1000 * SR), 1] += g
    return ir / np.sqrt((ir ** 2).sum(0))
IR = raum()

class Mix:
    def __init__(s, dur): s.dry = np.zeros((int(dur * SR), 2)); s.wet = np.zeros_like(s.dry)
    def add(s, x, at=0, vol=1, pan=0, hall=.25):
        i = int(at * SR); n = min(len(x), len(s.dry) - i); w = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
        y = x[:n] * vol * w; s.dry[i:i+n] += y; s.wet[i:i+n] += y * hall; return s
    def n(s, ins, midi, at=0, vol=1, pan=0, hall=.25, dur=None, rel=.12): return s.add(note(ins, midi, dur, rel), at, vol, pan, hall)
    def out(s, fade=.5):
        x = s.dry + fftconvolve(s.wet, IR, axes=0)[:len(s.dry)]; k = int(fade * SR); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
        return hp(x, 35)

def loud(x):
    """Lauteste 400 ms nach K-Bewertung (wie LUFS momentan)."""
    y = hp(x, 60) + .58 * hp(x, 1500); e = np.convolve((y ** 2).sum(1), np.ones(int(.4 * SR)) / (.4 * SR))
    return 10 * np.log10(e.max() + 1e-12) - .7
def limit(x, top=.84):
    """Sanfter Begrenzer mit Vorausschau statt hartem Abschneiden."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = np.minimum(1, top / np.maximum(np.abs(x).max(1), 1e-9)); w = int(.006 * SR); return x * uniform_filter1d(minimum_filter1d(g, 2 * w), w)[:, None]

def pauke(m, vol, at, hart=4, n=3):
    m.add(hit("Percussion/Timpani/Timpani%d_Hit_v%d_rr1_Sum" % (n, hart), PAUKE), at, vol, 0, .3)
PAUKE = 48
def hit(path, midi=None):
    x = load(path)
    if midi is None: return x
    s = x.mean(1)[int(.08 * SR):int(.08 * SR) + 32768]; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), 1 << 18)); hz = np.fft.rfftfreq(1 << 18, 1 / SR)
    b = (hz > 60) & (hz < 260); f = hz[b][S[b].argmax()]; return varispeed(x, 440 * 2 ** ((midi - 69) / 12) / f)

PENTA = [72, 74, 76, 79, 81, 84, 86, 88]
def ab(i):
    m = Mix(1.1); p = PENTA[i]
    return m.n("marimba", p, 0, .8, -.1, .22).n("harfe", p, .004, .35, .15, .3).out(.4)
def treffer(i):
    m = Mix(1.5); p = [72, 74, 76, 79, 81][i]
    return m.n("marimba", p, 0, .7, -.2, .25).n("marimba", p + 7, .085, .8, .1, .25).n("glock", p + 12, .085, .28, .2, .4).n("geige", p, 0, .35, -.3, .3).out(.6)
def dazu(i):
    """Jemand kommt in die Lobby: zwei Zupfer nach oben, wie ein Hallo."""
    m = Mix(1.5); p = [60, 62, 64, 67, 69][i]
    return m.n("geige", p, 0, .6, -.2, .3).n("harfe", p + 7, .11, .6, .1, .35).n("geige", p + 7, .11, .5, .2, .3).n("glock", p + 19, .11, .1, .2, .45).out(.6)
def runde():
    """Neue Runde: kurzer Auftakt G–C, leichter als die Auflösung."""
    m = Mix(1.8)
    for at, p in ((0, 67), (.12, 67), (.24, 72)): m.n("marimba", p, at, .6, -.15, .25).n("geige", p, at, .45, .2, .3)
    for k, p in enumerate((60, 64, 67)): m.n("geige", p, .24, .3, -.3 + .3 * k, .3)
    return m.n("cello", 48, .24, .6, 0, .3).n("glock", 84, .24, .12, .2, .45).out(.7)
def start():
    """Spielstart: Harfenlauf in einen kurzen Orchesterschlag."""
    m = Mix(2.8)
    for k, p in enumerate((55, 60, 64, 67, 72, 76, 79)): m.n("harfe", p, k * .05, .5, -.4 + k * .13, .35)
    for at in (.35, .47): m.n("trpk", 67, at, .3, .1, .3, .08, .05).n("marimba", 67, at, .4, -.2, .25)
    schlag(m, .59, (55, 60, 64, 67), .8); pauke(m, .5, .59)
    return m.n("glock", 84, .6, .2, .2, .5).out(1.1)
def fertig():
    m = Mix(2.2)
    for k, p in enumerate((60, 67, 72, 76, 79, 84)): m.n("harfe", p, k * .045, .6, -.4 + k * .16, .4)
    return m.n("glock", 96, .27, .16, .3, .5).n("cello", 48, 0, .5, 0, .3).out(.8)
def richtig():
    m = Mix(2.2)
    for k, p in enumerate((67, 72, 76, 79)): m.n("marimba", p + 0, k * .075, .7, -.3 + .2 * k, .25).n("harfe", p + 12, k * .075, .4, .3 - .2 * k, .35)
    for p, pan in ((60, -.3), (64, .1), (67, .3)): m.n("geige", p, .3, .4, pan, .3)
    return m.n("glock", 84, .3, .3, .1, .45).n("glock", 88, .3, .22, -.1, .45).n("cello", 48, .3, .6, 0, .3).out(.8)
def falsch():
    m = Mix(1.7)
    for at, p, v in ((0, 55, .75), (.2, 51, .9)):
        m.add(hp(lp(note("posk", p, .2, .1), 2600), 170), at, .75 * v, -.15, .25).n("geige", p + 12, at, .55 * v, .3, .3).n("marimba", p + 12, at, .4 * v, -.3, .25).n("cello", p, at, .3 * v, .2, .3)
    return m.out(.6)
def schlag(m, at, akk, vol=1, bass=None):
    """Orchesterschlag: Blech kurz, gezupfte Streicher, Pauke, große Trommel."""
    for k, p in enumerate(akk):
        m.n("posk" if p < 62 else "trpk", p, at, .34 * vol, -.4 + .8 * k / max(1, len(akk) - 1), .35, .32, .16)
        m.n("horn", p - 0 if p < 70 else p - 12, at, .2 * vol, .3 - .15 * k, .4, .3, .2)
        m.n("geige", p + 12, at, .3 * vol, .4 - .8 * k / max(1, len(akk) - 1), .35)
    b = bass if bass is not None else akk[0] - 12
    m.n("cello", b, at, .4 * vol, .1, .3).n("tuba", b, at, .2 * vol, 0, .3, .3, .2)
    m.add(load("Percussion/BDrumNewhit_v5_rr1_Sum"), at, .3 * vol, 0, .2)
def aufloesung():
    m = Mix(3); schlag(m, 0, (55, 60, 64, 67)); pauke(m, .7, 0)
    m.add(hp(load("VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_mp"), 300), 0, .2, .2, .3)
    for k, p in enumerate((72, 76, 79, 84)): m.n("harfe", p, .03 + k * .04, .4, -.3 + k * .2, .4)
    return m.n("glock", 84, .15, .2, .2, .5).out(1.2)
def volltreffer():
    m = Mix(4.2)
    for k, p in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91)): m.n("harfe", p, k * .035, .45, -.6 + k * .15, .35).n("glock", p + 12, k * .035, .1, .6 - k * .15, .4)
    for at, akk in ((.36, (60, 64, 67)), (.52, (60, 64, 67)), (.68, (64, 67, 72))):
        lang = at > .6
        for k, p in enumerate(akk): m.n("trp" if lang else "trpk", p, at, .36, -.35 + .35 * k, .35, .75 if lang else .1, .5 if lang else .06)
        if not lang: m.n("cello", 48, at, .4)
    schlag(m, .68, (55, 60, 64, 67), .8); pauke(m, .8, .68)
    m.add(hp(load("Percussion/cymbal-crash1_mf_rr1"), 250), .68, .3, .1, .2)
    return m.n("glock", 96, .7, .2, .2, .5).out(1.6)
def posaune():
    """Wah-wah-wah-waaah: Posaune mit Plunger-Dämpfer (Klang öffnet und schließt sich)."""
    m = Mix(3.6)
    for at, p, d in ((0, 58, .3), (.4, 57, .3), (.8, 56, .3), (1.2, 55, 1.35)):
        x = note("posvib", p, d, .14); n = len(x); t = np.arange(n) / SR
        if d > 1:                                                # letzter Ton sackt mit Vibrato ab
            r = 2 ** ((-1.1 * np.clip((t - .55) / .9, 0, 1) ** 2 + .22 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / .5, 0, 1)) / 12)
            pos = np.clip(np.cumsum(r), 0, n - 1); x = np.stack([np.interp(pos, np.arange(n), x[:, c]) for c in (0, 1)], 1)
            auf = .5 - .5 * np.cos(2 * np.pi * 2.6 * t); auf = np.clip(t / .12, 0, 1) * (.35 + .65 * auf)
        else: auf = np.sin(np.pi * np.clip(t / d, 0, 1)) ** .8
        zu, offen = lp(x, 520), lp(x, 2600) ; m.add(zu * .9 + (offen - zu * .4) * auf[:, None] * 1.2, at, .8, 0, .3)
        m.n("bass", p - 24 + (0 if d < 1 else 0), at, .45, .1, .2)
    return m.out(.7)
def zeit():
    m = Mix(3.4); m.add(load("VSCO 1 Percussion/varMetal/Gong/gong_hit_mf"), 0, .8, 0, .15); pauke(m, .45, 0, 3)
    return m.n("cello", 48, 0, .4).n("harfe", 60, .02, .4, -.2, .4).n("harfe", 67, .05, .35, .2, .4).out(1.6)
def puls(i):
    m = Mix(1); PZ = (55, 55, 60)[i]
    m.n("cello", PZ, 0, .7, .1, .2).n("cello", PZ - 12, 0, .35, 0, .2).n("marimba", PZ + 12, 0, .8, -.1, .25).n("geige", PZ + 12, 0, .3, .2, .25); pauke(m, .12 + .05 * i, 0, 3)
    return m.out(.4)
def wirbel():
    d = 1.9; m = Mix(d + .05); t = np.linspace(0, 1, int(d * SR))[:, None]; k = .12 + .88 * t ** 1.8
    for p, v in (("Percussion/Snare2-rollSN_v5_rr1_Sum", .6), ("Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum", .8)):
        x = load(p) if "Snare" in p else hit(p, 43); x = np.pad(x, ((0, max(0, len(t) - len(x))), (0, 0)))[:len(t)]; m.add(x * k, 0, v, 0, .15)
    x = load("VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc"); e = int(np.abs(x).max(1).argmax()); x = x[max(0, e - len(t)):e]
    m.add(x * np.linspace(0, 1, len(x))[:, None] ** 1.5, max(0, d - len(x) / SR), .3, 0, .1)
    return m.out(.05)
def platz3():
    m = Mix(1.8); schlag(m, 0, (53, 57, 60, 65), .8, 41); return m.out(.8)
def platz2():
    m = Mix(1.8); schlag(m, 0, (55, 59, 62, 67), .95, 43); return m.out(.8)
def sieg():
    """Fanfare: auftaktige Triole, dann breiter C-Dur-Akkord mit Beckenschlag, darunter echter Applaus."""
    m = Mix(8); T = .13
    for k in range(3):
        for q, p in enumerate((60, 64, 67)): m.n("trpk", p, k * T, .34, -.35 + .35 * q, .3, .09, .05)
        m.add(load("Percussion/Snare2-HitSN_v5_rr%d_Sum" % (1 + k % 2)), k * T, .22, .1, .2)
    def breit(at, akk, d, v=1):
        for q, p in enumerate(akk):
            pan = -.45 + .9 * q / (len(akk) - 1)
            m.n("trp" if p > 62 else "pos", p, at, .32 * v, pan, .38, d, .35); m.n("horn", p - 12 if p > 66 else p, at, .2 * v, -pan, .4, d, .35); m.n("streich", p + 12, at, .14 * v, -pan, .4, d, .4)
    z = 3 * T; breit(z, (55, 60, 64, 67, 72), .42); schlag(m, z, (55, 60, 64, 67), .6)
    breit(z + .5, (57, 60, 65, 69), .2, .9); breit(z + .76, (59, 62, 67, 71), .2, .95)
    e = z + 1.04; breit(e, (55, 60, 64, 67, 72, 76), 1.7, 1.1); schlag(m, e, (55, 60, 64, 67), .9)
    for at, v in ((z, .7), (z + .76, .5), (e, .9)): pauke(m, v, at)
    m.n("tuba", 36, e, .4, 0, .3, 1.7, .4)
    for at, v in ((z, .3), (e, .42)): m.add(hp(load("Percussion/cymbal-crash1_ff_rr1"), 250), at, v, .1, .15)
    for k, p in enumerate((72, 76, 79, 84, 88, 91, 96)): m.n("glock", p, e + .02 + k * .05, .13, -.5 + k * .16, .45)
    a = load(APPLAUS)[:int(7.4 * SR)]; a = hp(a, 180); a = a / np.sqrt((a ** 2).mean()) * .11
    a *= np.clip(np.arange(len(a)) / (.5 * SR), 0, 1)[:, None]; m.add(a, .55, 1, 0, .05)
    return m.out(2.6)

# Name -> (Funktion, Lautheit). Kleine Klänge liegen deutlich unter den großen Momenten.
ALLE = {**{"ab%d" % (i + 1): (lambda i=i: ab(i), -24) for i in range(8)}, **{"treffer%d" % (i + 1): (lambda i=i: treffer(i), -19) for i in range(5)},
        **{"puls%d" % (i + 1): (lambda i=i: puls(i), -21 + i) for i in range(3)},
        **{"dazu%d" % (i + 1): (lambda i=i: dazu(i), -22) for i in range(5)}, "runde":(runde, -20), "start":(start, -17),
        "fertig":(fertig, -20), "richtig":(richtig, -18), "falsch":(falsch, -19), "aufloesung":(aufloesung, -16), "volltreffer":(volltreffer, -15),
        "posaune":(posaune, -18), "zeit":(zeit, -18), "wirbel":(wirbel, -17), "platz3":(platz3, -17), "platz2":(platz2, -16), "sieg":(sieg, -14)}

if __name__ == "__main__":
    for name in sys.argv[1:] or ALLE:
        fn, ziel = ALLE[name]; x = fn(); x = limit(x * 10 ** ((ziel - loud(x)) / 20))
        f = os.path.join(OUT, name + ".mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", f], input=x.astype(np.float32).tobytes(), check=True)
        print("%-12s %4.1f s  laut %6.1f  Spitze %.2f  %3d KB" % (name, len(x) / SR, loud(x), np.abs(x).max(), os.path.getsize(f) // 1024))
    if os.environ.get("TON"):
        for k in _tuned: print(k, " ".join("%s=%.2f" % (n, p) for p, _, n in _tuned[k]))
