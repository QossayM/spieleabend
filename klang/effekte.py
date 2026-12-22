"""Baut die gemeinsamen Spielgeräusche (public/sfx/) aus echten Orchesteraufnahmen (VSCO 2 CE, CC0) und CC0-Applaus.
Aufruf: python klang/effekte.py [name …]   braucht numpy, scipy, ffmpeg. Aufnahmen landen in ~/.cache/spieleabend-klang.
Alles steht in C-Dur (passend zur Musik), teilt sich einen Raumhall und wird auf feste Lautheit gebracht."""
import os, re, subprocess, sys, urllib.parse, urllib.request
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, resample_poly

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("ZIEL") or os.path.join(HERE, "..", "public", "sfx")   # ZIEL=Ordner für Hörproben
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
    # Klangfarben einzelner Spiele
    "klar":    ("Woodwinds/Clarinet/stac/DCClar_stac_%s_v2_rr1_sum", "A#2 A#3 A#4 D3 D4 D5 F3 F4 F5"),
    "floete":  ("Woodwinds/Flute/stac/LDFlute_stac_%s_v2_rr1", "A3 A4 A5 C4 C5 C6 E4 E5"),
    "floetel": ("Woodwinds/Flute/expvib/LDFlute_expvib_%s_v1_1", "A3 A4 A5 C4 C5 E4 E5"),
    "fagott":  ("Woodwinds/Bassoon/stac/PSBassoon_%s_v2_rr1", "A1 A2 C2 C3 C4 E2 E3 G2 G3"),
    "oboe":    ("Woodwinds/Oboe/Stacc/Oboe_Stacc_%s_v2_rr1_Main", "A#2 A#3 A#4 D3 D4 F3 F4 F5"),
    "klavier": ("Keys/Upright Nr1/UR1_%s_f_RR1", "C1 C2 C3 C4 C5 C6 G2 G3 G4 G5 G6"),
    "trpd":    ("Brass/Trumpet/harmonM-sus/Sum_SHTrumpet_harmonM-sus_%s_v3_rr1", "A#2 A#3 A4 C3 D#3 D4 F4 G#3"),
    "xylo":    ("Percussion/Xylo/Xylo_Medium_%s_ff_01_far", "C4 C5 C6 G3 G4 G5 G6"),
    "celspic": ("Strings/Cello Section/spic/spic_%s_v2_RR1", "A2 B1 B3 C1 C3 D2 D4 E1 E3 F2 G1 G3"),
    "celtrem": ("Strings/Cello Section/trem/trem_%s_v2_1", "A2 B3 C1 C3 D2 E1 E3 F2 G1 G3"),
    "zupf":    ("Strings/Solo Violin/Pizz/LLVln_Pizz_%s_f_RR1", "A3 A4 A5 C4 C5 E4 E5 G3 G4 G5"),
    "roehre":  ("Percussion/TB_hit_%s_rr1", "C4_v4 C5_v4 G4_v4"),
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

# ---------- Jedes Spiel hat seine Klangfarbe: Startmotiv, kurzer Rundenton (Kopf des Motivs), Abgabetöne ----------
# Spion und Mafia: nur Start (und Runde), nichts für Handlungen. Alles aus den Tönen von C-Dur, damit es zur Musik passt.
def melodie(m, ins, folge, vol=.6, pan=0, hall=.3, dur=None, rel=.1):
    for at, p, *v in folge: m.n(ins, p, at, vol * (v[0] if v else 1), pan, hall, dur, rel)
    return m
def klopf(m, path, zeiten, vol=.3, pan=0, hall=.2):
    x = load(path)
    for at, *v in zeiten: m.add(x, at, vol * (v[0] if v else 1), pan, hall)
    return m
WOOD, VM = "VSCO 1 Percussion/varWood/", "VSCO 1 Percussion/varMetal/"
BONGO = "VSCO 1 Percussion/drums/other/Bongos/"

def start_sch():
    """Schätz-Duell: Klarinette pendelt wie eine Waage hin und her und trifft dann den Ton."""
    m = Mix(3); f = [(0, 67), (.17, 72), (.34, 65), (.51, 74), (.68, 64), (.85, 76), (1.19, 71, .8), (1.36, 72, 1.2)]
    melodie(m, "klar", f, .6, -.15, .3, .16); melodie(m, "marimba", f, .5, .25, .25)
    for at, b in ((0, 48), (.34, 53), (.68, 55), (1.36, 48)): m.n("cello", b, at, .55, 0, .25)
    for q, p in enumerate((60, 64, 67)): m.n("geige", p, 1.36, .4, -.3 + .3 * q, .3)
    return m.n("glock", 84, 1.37, .2, .2, .5).out(1)
def runde_sch():
    m = Mix(1.7); f = [(0, 67), (.13, 74), (.26, 72)]
    melodie(m, "klar", f, .6, -.1, .3, .14); melodie(m, "marimba", f, .5, .2, .25); return m.n("cello", 48, .26, .5).out(.6)
def ab_sch(i):
    p = PENTA[i] - 12; return Mix(1.1).n("klar", p, 0, .5, -.1, .3, .13).n("marimba", p, 0, .6, .1, .25).out(.4)

def start_leo():
    """Leopardy: große Quizshow, Trompetenruf mit Pauke und Becken."""
    m = Mix(3.4)
    for at, akk, lang in ((0, (55, 60, 64), 0), (.15, (55, 60, 64), 0), (.3, (60, 64, 67), 0), (.6, (57, 60, 65), 0), (.9, (59, 62, 67), 0), (1.2, (60, 64, 67, 72), 1)):
        for q, p in enumerate(akk):
            m.n("trp" if lang else "trpk", p, at, .36, -.35 + .25 * q, .35, .8 if lang else .1, .4 if lang else .06)
            if lang: m.n("horn", p - 12, at, .22, .35 - .25 * q, .4, .8, .4)
    for at, v in ((0, .4), (.6, .4), (.9, .45), (1.2, .7)): pauke(m, v, at)
    m.n("tuba", 36, 1.2, .3, 0, .3, .8, .4)
    return m.add(hp(load("Percussion/cymbal-crash1_mf_rr1"), 250), 1.2, .28, .1, .2).out(1.4)
def ab_leo(i):
    p = PENTA[i] - 12; return Mix(1.1).n("trpk", p, 0, .5, 0, .35, .11, .07).n("marimba", p, 0, .35, .15, .25).out(.4)

def start_act():
    """Erklären: Zirkus. Fagott macht Humtata, die Flöte albert darüber, am Ende die Klatsche."""
    m = Mix(3); T = .19
    for k, b in enumerate((48, 0, 43, 0, 48, 0)):
        if b: m.n("fagott", b, k * T, .7, -.25, .25, .16)
        else:
            for p in (55, 60, 64): m.n("geige", p, k * T, .22, .3, .25)
    melodie(m, "floete", [(0, 79), (T * .5, 81), (T, 79), (T * 1.5, 76), (T * 2, 77), (T * 2.5, 79), (T * 3, 77), (T * 3.5, 74), (T * 4, 76), (T * 4.5, 79), (T * 5, 83), (T * 6, 84, 1.3)], .5, .15, .3, .11)
    m.n("fagott", 36 + 12, T * 6, .8, -.2, .25, .2).n("xylo", 84, T * 6, .3, .2, .3)
    for p in (60, 64, 67): m.n("geige", p, T * 6, .35, .2, .3)
    return klopf(m, WOOD + "slapstick1", [(T * 6,)], .25).out(1)
def runde_act():
    m = Mix(1.6); melodie(m, "floete", [(0, 79), (.1, 83), (.2, 84, 1.2)], .55, .1, .3, .11)
    return m.n("fagott", 43, 0, .7, -.2, .25, .1).n("fagott", 48, .2, .8, -.2, .25, .18).n("xylo", 84, .2, .25, .2, .3).out(.6)

def start_slf():
    """Stadt, Land, Fluss: Klavier wie eine Zugfahrt, Shaker als Räder, Triangel als Bahnhofsglocke."""
    m = Mix(3.2); T = .125
    for k, (l, r) in enumerate(((48, 64), (0, 67), (55, 72), (0, 67), (53, 65), (0, 69), (55, 74), (0, 71))):
        if l: m.n("klavier", l, k * T, .55, -.25, .2, .22)
        m.n("klavier", r, k * T, .5, .2, .25, .2)
    for q, p in enumerate((48, 60, 64, 67, 72, 76)): m.n("klavier", p, 8 * T, .42, -.4 + .15 * q, .3)
    klopf(m, "VSCO 1 Percussion/varWood/Camo's Shaker/shake1", [(k * T, 1 if k % 2 == 0 else .55) for k in range(8)], .14, .35)
    return klopf(m, "Percussion/Triangle3-Hit_v2_rr1_Sum", [(8 * T,)], .16, .3, .3).out(1.2)
def runde_slf():
    m = Mix(1.7); melodie(m, "klavier", [(0, 67), (.11, 71), (.22, 72, 1.1), (.22, 64), (.22, 48)], .55, 0, .25)
    return klopf(m, "Percussion/Triangle3-Hit_v2_rr1_Sum", [(.22,)], .12, .3, .3).out(.7)

def start_bluff():
    """Bluff: gedämpfte Trompete schleicht im Swing über gezupften Bass, zum Schluss ein Augenzwinkern."""
    m = Mix(3.2); B = .36; s = B * 2 / 3
    for k, p in enumerate((45, 48, 50, 52)): m.n("bass", p, k * B, .75, -.1, .15)
    for at, p, d in ((0, 69, .2), (s, 72, .12), (B, 74, .3), (B + s, 72, .12), (2 * B, 69, .2), (2 * B + s, 67, .1), (3 * B, 69, .22)):
        m.n("trpd", p, at, .55, .2, .3, d, .07)
    klopf(m, VM + "various/Fing_Cymb", [(B, .6), (3 * B, .6)], .1, .4)
    e = 4 * B + s; m.n("trpd", 76, e, .6, .2, .35, .12, .08).n("bass", 45, e, .7, -.1, .2)
    for p in (60, 64, 67): m.n("geige", p, e, .3, -.2, .3)
    return m.out(.9)
def runde_bluff():
    m = Mix(1.6); m.n("trpd", 69, 0, .55, .15, .3, .1, .06).n("trpd", 72, .12, .5, .15, .3, .08, .06).n("trpd", 74, .24, .6, .15, .35, .22, .1)
    return m.n("bass", 45, 0, .7, -.1, .15).n("bass", 50, .24, .7, -.1, .2).out(.6)
def ab_bluff(i):
    p = PENTA[i] - 12; return Mix(1.1).n("trpd", p, 0, .5, .1, .3, .1, .08).n("bass", 48 + (i % 2) * 7, 0, .35, 0, .15).out(.4)

def start_who():
    """Wer bin ich: Harfe öffnet den Vorhang, die Flöte stellt eine Frage (bleibt offen auf der Quinte)."""
    m = Mix(3.6)
    for k, p in enumerate((57, 60, 64, 67, 71, 72, 76)): m.n("harfe", p, k * .07, .5, -.4 + k * .13, .4)
    for at, p, d in ((.55, 76, .22), (.8, 74, .22), (1.05, 72, .22), (1.3, 79, .85)): m.n("floetel", p, at, .5, .15, .45, d, .2)
    for q, p in enumerate((55, 60, 62, 67)): m.n("harfe", p, 1.3 + q * .03, .45, -.3 + q * .2, .4)
    return m.n("glock", 91, 1.55, .13, .3, .55).n("glock", 86, 1.8, .1, -.2, .55).out(1.4)
def runde_who():
    m = Mix(1.9); m.n("harfe", 67, 0, .55, -.2, .4).n("harfe", 72, .09, .55, .1, .4).n("floetel", 79, .2, .5, .1, .45, .32, .2)
    return m.n("harfe", 79, .2, .45, .2, .4).out(.8)

def start_spy():
    """Spion: Kontrabass auf Zehenspitzen, Bongos, tiefe Klarinette. Klingt für alle gleich, verrät nichts."""
    m = Mix(3.3); T = .2
    melodie(m, "bass", [(0, 45), (2 * T, 45, .7), (3 * T, 48), (4 * T, 47), (6 * T, 43, .8), (7 * T, 45, 1.1)], .85, -.05, .2)
    klopf(m, BONGO + "HighBongo1", [(T, .7), (3 * T, .5), (5 * T, .8), (5.5 * T, .5)], .22, .35)
    klopf(m, BONGO + "LowBongo1", [(2 * T, .7), (6 * T, .8)], .24, .2)
    melodie(m, "klar", [(4 * T, 57), (5 * T, 60), (6 * T, 59), (7 * T, 57, 1.1)], .45, -.3, .4, .15)
    return klopf(m, VM + "various/Fing_Cymb", [(7 * T,)], .1, .3, .5).out(1.2)
def runde_spy():
    m = Mix(1.6); melodie(m, "bass", [(0, 45), (.16, 48), (.32, 45, 1.1)], .85, 0, .2)
    return klopf(m, BONGO + "HighBongo1", [(.08, .6), (.24, .8)], .22, .3).out(.6)

def start_stn():
    """Stirnraten: Xylofon hüpft, Geige zupft, zwei Tipper an die Stirn als Schluss."""
    m = Mix(2.8); T = .13; f = [(0, 72), (T, 76), (2 * T, 79), (3 * T, 76), (4 * T, 81), (5 * T, 79), (6 * T, 76), (8 * T, 79), (9 * T, 84, 1.1)]
    melodie(m, "xylo", f, .5, .2, .25); melodie(m, "zupf", [(a, p - 12, *v) for a, p, *v in f], .5, -.25, .25)
    for at, b in ((0, 48), (2 * T, 55), (4 * T, 53), (6 * T, 55), (9 * T, 48)): m.n("cello", b, at, .5, 0, .2)
    return klopf(m, WOOD + "wood_click_f", [(11 * T, .8), (12 * T,)], .3, .1).out(.8)
def ab_stn(i):
    p = PENTA[i]; return Mix(1.1).n("xylo", p, 0, .45, .1, .25).n("zupf", p - 12, 0, .5, -.1, .25).out(.4)

def start_wb():
    """Wortbombe: Holz tickt immer schneller, Celli drängen nach oben, abrupter Stopp. Kein Knall, der gehört der Bombe."""
    m = Mix(2.8); at, gap, k = 0, .23, 0
    while k < 13:
        klopf(m, "Percussion/LogDrum%s_MedM_v3_rr1_Sum" % ("Hi" if k % 2 else "Lo"), [(at, .6 + k * .035)], .4, .3 if k % 2 else -.3)
        m.n("celspic", (45, 45, 48, 45, 50, 45, 52, 52, 53, 53, 55, 55, 56)[k], at, .3 + k * .03, 0, .2)
        at += gap; gap = max(.075, gap * .89); k += 1
    schlag(m, at + .03, (57, 60, 64, 69), .6, 45); pauke(m, .5, at + .03)
    return klopf(m, WOOD + "claves_mf", [(at + .45,)], .22).out(.9)

def start_mafia():
    """Mafia: Totenglocke über zitternden Celli, tiefes Horn. Läuft vor dem ersten Satz des Erzählers."""
    m = Mix(4)
    for p, pan in ((45, -.3), (52, .3)):
        x = note("celtrem", p, 2.9, .6); m.add(x * np.clip(np.arange(len(x)) / (.7 * SR), .15, 1)[:, None], 0, .35, pan, .35)
    m.n("roehre", 69, 0, .5, .1, .5).n("roehre", 69, 1.5, .45, .1, .5)
    for at, p, d in ((.45, 57, .28), (.8, 60, .28), (1.15, 59, .28), (1.5, 57, 1.1)): m.n("horn", p, at, .42, -.2, .45, d, .25)
    pauke(m, .35, 0, 3); pauke(m, .45, 1.5, 3); return m.out(1.3)

# Name -> (Funktion, Lautheit). Kleine Klänge liegen deutlich unter den großen Momenten.
ALLE = {**{"ab%d" % (i + 1): (lambda i=i: ab(i), -24) for i in range(8)}, **{"treffer%d" % (i + 1): (lambda i=i: treffer(i), -19) for i in range(5)},
        **{"puls%d" % (i + 1): (lambda i=i: puls(i), -21 + i) for i in range(3)},
        **{"dazu%d" % (i + 1): (lambda i=i: dazu(i), -22) for i in range(5)}, "runde":(runde, -20), "start":(start, -17),
        "fertig":(fertig, -20), "richtig":(richtig, -18), "falsch":(falsch, -19), "aufloesung":(aufloesung, -16), "volltreffer":(volltreffer, -15),
        "posaune":(posaune, -18), "zeit":(zeit, -18), "wirbel":(wirbel, -17), "platz3":(platz3, -17), "platz2":(platz2, -16), "sieg":(sieg, -14),
        **{"start-" + g: (globals()["start_" + g], -17) for g in ("sch", "leo", "act", "slf", "bluff", "who", "spy", "stn", "wb", "mafia")},
        **{"runde-" + g: (globals()["runde_" + g], -20) for g in ("sch", "act", "slf", "bluff", "who", "spy")},
        **{"ab%d-%s" % (i + 1, g): (lambda i=i, g=g: globals()["ab_" + g](i), -24) for g, n in (("sch", 8), ("leo", 5), ("bluff", 8), ("stn", 8)) for i in range(n)}}

# ---------- Mehrere Fassungen für „Richtig“ und „Falsch“ (klang.js wechselt ab). Richtig geht immer nach oben, Falsch immer nach unten. ----------
def richtig2():
    """Kurzes Ta-daa der Trompeten."""
    m = Mix(2)
    for q, p in enumerate((60, 64, 67)): m.n("trpk", p, 0, .3, -.3 + .3 * q, .3, .09, .06)
    for q, p in enumerate((64, 67, 72)): m.n("trp", p, .15, .34, -.35 + .35 * q, .35, .34, .22).n("geige", p + 12, .15, .3, .3 - .3 * q, .3)
    return m.n("cello", 55, 0, .5).n("cello", 48, .15, .6).n("glock", 84, .15, .22, .2, .45).out(.8)
def richtig3():
    """Harfe perlt nach oben, oben klingen Glöckchen nach."""
    m = Mix(2.2)
    for k, p in enumerate((60, 64, 67, 72, 74, 76, 79, 84)): m.n("harfe", p, k * .038, .5, -.5 + k * .13, .35)
    for k, p in enumerate((84, 88, 91)): m.n("glock", p, .3 + k * .06, .26, -.2 + .2 * k, .45)
    return m.n("cello", 48, .3, .6).n("geige", 67, .3, .35, -.2).n("geige", 72, .3, .35, .2).out(.9)
def richtig4():
    """Gezupfte Streicher hüpfen in den Grundton."""
    m = Mix(1.9)
    for at, p, v in ((0, 67, .8), (.09, 71, .7), (.18, 74, .8), (.3, 72, 1)): m.n("geige", p, at, .65 * v, -.2, .25).n("marimba", p + 12, at, .4 * v, .25, .25)
    for p in (60, 64, 67): m.n("geige", p, .3, .35, .3, .3)
    return m.n("cello", 55, 0, .5).n("cello", 48, .3, .7).n("glock", 88, .3, .2, .1, .45).out(.7)
def falsch2():
    """Stolpert die Treppe runter: gezupfte Halbtöne, unten ein dumpfer Bums."""
    m = Mix(1.7)
    for at, p, v in ((0, 63, .7), (.09, 62, .7), (.18, 61, .75), (.27, 60, .8), (.42, 54, 1)): m.n("geige", p, at, .6 * v, -.2, .25).n("cello", p - 12, at, .5 * v, .2, .25).n("marimba", p, at, .35 * v, .1, .25)
    return m.add(load("Percussion/LogDrumLo_MedM_v3_rr1_Sum"), .42, .3, 0, .25).out(.6)
def falsch3():
    """Zwei plumpe Tuba-Töne, eine Oktave höher mitgezupft, damit auch kleine Boxen sie zeigen."""
    m = Mix(1.8)
    for at, p, d, v in ((0, 48, .13, .8), (.22, 42, .34, 1)): m.n("tuba", p, at, .6 * v, 0, .25, d, .12).n("fagott", p, at, .6 * v, -.2, .25, d, .1).n("geige", p + 12, at, .5 * v, .25, .3)
    return m.out(.7)
def falsch4():
    """Hölzernes Klonk-klonk mit schiefem Halbton."""
    m = Mix(1.5)
    for at, p, v in ((0, 58, .8), (.16, 53, 1)):
        m.n("marimba", p, at, .7 * v, -.2, .2).n("marimba", p + 1, at, .6 * v, .2, .2).n("cello", p - 12, at, .45 * v, 0, .2)
        m.add(load("Percussion/LogDrumLo_MedM_v2_rr%d_Sum" % (1 if at else 2)), at, .35 * v, 0, .2)
    return m.out(.5)

# ---------- Wortbombe: echter Wecker, echte Explosion (alles CC0, siehe public/sfx/QUELLEN.md) ----------
FS = "https://cdn.freesound.org/previews/"
WECKER, UHR, SLAVA = FS + "408/408741_7707368-hq.mp3", FS + "412/412751_4451798-hq.mp3", FS + "171/171043_2449563-hq.mp3"
KANONE, SPRENG = FS + "187/187767_71257-hq.mp3", FS + "182/182429_71257-hq.mp3"
_schlag = {}
def uhrschlag(path, k, abstand, dur=.16):
    """Den k-ten Schlag aus einer Uhrenaufnahme schneiden, Mitte, auf gleiche Höhe gebracht."""
    if path not in _schlag:
        from scipy.signal import find_peaks
        x = load(path)[:20 * SR]; x = np.repeat(hp(x.mean(1, keepdims=True), 120), 2, 1); e = np.abs(x[:, 0]); w = 88
        h = e[:len(e) // w * w].reshape(-1, w).max(1); p, _ = find_peaks(h, height=h.max() * .3, distance=int(abstand * SR / w)); _schlag[path] = x, p * w
    x, p = _schlag[path]; i = p[1 + k]; a = max(0, i - 220); y = cut(x[a:], dur, .05); y[:60] *= np.linspace(0, 1, 60)[:, None]
    return y / np.abs(y).max()
def wbtick(i, heiss=False):
    """Warmer Wecker als Körper, zweite Uhr als Klick. Heiß (nach 30 s): höher, härter, mit Blechwecker obendrauf."""
    m = Mix(.34); st = (0, -3, .4, -2.6)[i] + (5 if heiss else 0); r = 2 ** (st / 12)
    m.add(varispeed(uhrschlag(WECKER, i * 2, .6), r), 0, 1, 0, .1).add(varispeed(uhrschlag(UHR, i, .18, .1), r), 0, .9 if heiss else .55, 0, .12)
    if heiss: m.add(uhrschlag(SLAVA, i, .12, .08), 0, .5, 0, .1)
    x = m.out(.1); return np.tanh(x / np.abs(x).max() * (4.5 if heiss else 3))      # Spitze stauchen, damit der Körper trägt: zu kurze Klicks gehen über Bluetooth verloren
def wbknall():
    """Explosion mit Druck unten, darüber der Kanonenschlag mit seinem Nachrollen."""
    m = Mix(4); m.add(load(SPRENG), 0, .8, 0, .08); m.add(load(KANONE)[:int(3.9 * SR)], 0, .9, 0, .05)
    m.add(load("Percussion/BDrumNewhit_v7_rr1_Sum"), 0, .5, 0, .1)
    x = m.out(1.6); return np.tanh(x / np.abs(x).max() * 2.2)      # etwas anzerren: gibt kleinen Boxen Obertöne statt nur Tiefbass
ALLE.update({"richtig2":(richtig2, -18), "richtig3":(richtig3, -18), "richtig4":(richtig4, -18), "falsch2":(falsch2, -19), "falsch3":(falsch3, -19), "falsch4":(falsch4, -19),
             **{"wbtick%d" % (i + 1): (lambda i=i: wbtick(i), -19) for i in range(4)}, **{"wbheiss%d" % (i + 1): (lambda i=i: wbtick(i, True), -17) for i in range(4)}, "wbknall":(wbknall, -13)})

# ---------- Stumme Momente: Weitergeben, neuer Hinweis, Feldwahl, Antworten durchgehen, „Du bist dran“ am Handy ----------
def wbgeb(i):
    """Bombe weitergeben: kurzer Wurf durch die Luft, dann fängt sie jemand. Tief, rund und mit Tonhöhe, das Ticken ist hell und trocken."""
    m = Mix(.95); d = .15; n = int(d * SR); t = np.linspace(0, 1, n)[:, None]; r = np.random.default_rng(40 + i).standard_normal((n, 1)); s = 1 if i % 2 else -1
    luft = lp(hp(r, 350), 1100) * (1 - t) + hp(lp(r, 3200), 900) * t; luft = luft / np.abs(luft).max() * np.sin(np.pi * t ** 1.4) ** 1.5
    m.add(luft * np.hstack([1 - s * (2 * t - 1) * .6, 1 + s * (2 * t - 1) * .6]), 0, .5, 0, .15)
    p = (60, 64, 67, 62)[i]
    m.n("geige", p - 5, .02, .3, -.35 * s, .2, .1, .05)
    m.n("cello", p - 12, .13, .85, .3 * s, .2).n("geige", p, .13, .6, .35 * s, .25).n("marimba", p, .13, .6, .3 * s, .2).n("marimba", p + 12, .13, .55, .2 * s, .25)
    return m.out(.4)
def hinweis(i):
    """Wer bin ich, Hinweis 2 bis 5: Harfe zupft den Vorhang ein Stück weiter auf, die Flöte fragt nach. Jeder Hinweis liegt höher."""
    m = Mix(1.9); a, b, c = ((60, 64, 74), (62, 67, 76), (64, 69, 79), (67, 72, 83))[i]
    return m.n("harfe", a, 0, .6, -.25, .4).n("harfe", b, .09, .6, 0, .4).n("harfe", c, .2, .5, .25, .4).n("floetel", c, .2, .42, .1, .45, .3, .22).n("glock", c + 12, .21, .1, .3, .55).out(.8)
def feld(i):
    """Leopardy, Feld gewählt: Karte dreht sich um (Xylofon läuft hoch), Blech setzt den Punkt. Drei Größen, je nach Punktwert."""
    m = Mix((1.5, 1.8, 2.2)[i]); lauf = ((67, 72, 76), (64, 67, 72, 76), (60, 64, 67, 72, 76, 79))[i]; T = .055
    for k, p in enumerate(lauf): m.n("xylo", p + 12, k * T, .32, -.4 + .8 * k / len(lauf), .25).n("zupf", p, k * T, .4, .3 - .6 * k / len(lauf), .25)
    e = len(lauf) * T + .02
    for q, p in enumerate(((60, 64, 67), (60, 64, 67), (60, 64, 67, 72))[i]): m.n("trpk", p, e, (.26, .34, .38)[i], -.35 + .25 * q, .35, .16, .1)
    m.n("cello", 48, e, .6, 0, .25)
    if i: pauke(m, (0, .4, .7)[i], e)
    if i == 2: m.add(hp(load("Percussion/cymbal-crash1_mf_rr1"), 250), e, .18, .1, .2)
    return m.out(.7)
def zeile(i):
    """Stadt-Land-Fluss: Kategorie für Kategorie erscheint. Klavier wie im Startmotiv, bei der letzten ein Schlussakkord mit Triangel."""
    m = Mix(1.6 if i == 4 else 1.1); p = (64, 67, 69, 71, 72)[i]
    m.n("klavier", p, 0, .55, .1, .25, None if i == 4 else .35, .3).n("klavier", (48, 52, 53, 55, 48)[i], 0, .4, -.25, .2, None if i == 4 else .3, .3)
    x = load("VSCO 1 Percussion/varWood/Camo's Shaker/shake1"); m.add(x, 0, .12, .35, .15)
    if i == 4:
        for q in (60, 64, 67): m.n("klavier", q, .012, .35, 0, .3)
        klopf(m, "Percussion/Triangle3-Hit_v2_rr1_Sum", [(0,)], .13, .3, .3)
    return m.out(.5)
def strich():
    """Antwort gestrichen: Stift ratscht, Klavier rutscht einen Halbton ab."""
    m = Mix(.9); n = int(.13 * SR); t = np.linspace(0, 1, n)[:, None]; r = np.random.default_rng(5).standard_normal((n, 1))
    m.add(np.repeat(hp(lp(r, 5200), 1800) * np.sin(np.pi * t) ** .7 * (.7 + .3 * np.sin(2 * np.pi * 9 * t)), 2, 1), 0, .09, .1, .1)
    return m.n("klavier", 64, .06, .5, 0, .2, .1, .06).n("klavier", 63, .17, .55, 0, .2, .2, .2).out(.35)
def gilt():
    """Antwort gilt doch: dieselbe Geste nach oben."""
    m = Mix(1); return m.n("klavier", 67, 0, .5, 0, .2, .1, .06).n("klavier", 72, .1, .55, 0, .25, .3, .2).n("glock", 84, .1, .08, .2, .4).out(.4)
def dran():
    """Handy, „Du bist dran“: zwei weiche Töne. Hoch genug für kleine Lautsprecher, ohne harte Spitze."""
    m = Mix(1.1); return m.n("harfe", 79, 0, .5, 0, .2).n("marimba", 79, 0, .25, 0, .2).n("harfe", 84, .13, .6, 0, .25).n("marimba", 84, .13, .3, 0, .25).out(.5)
ALLE.update({**{"wbgeb%d" % (i + 1): (lambda i=i: wbgeb(i), -17) for i in range(4)}, **{"hinweis%d" % (i + 1): (lambda i=i: hinweis(i), -21) for i in range(4)},
             **{"feld%d" % (i + 1): (lambda i=i: feld(i), -20 + i) for i in range(3)}, **{"zeile%d" % (i + 1): (lambda i=i: zeile(i), -22 + (i == 4)) for i in range(5)},
             "strich":(strich, -22), "gilt":(gilt, -22), "dran":(dran, -22)})

# ---------- Mafia: Schluss je Sieger. Kommt nach dem Satz des Erzählers, vorher würde er den Sieger verraten ----------
def ende_stadt():
    """Die Stadt gewinnt: das Mafia-Motiv, nach Dur gedreht, Glocken läuten den Morgen ein."""
    m = Mix(6)
    for at, akk, d in ((0, (57, 60, 65), .4), (.45, (59, 62, 67), .4), (.9, (60, 64, 67, 72), 2.6)):
        for q, p in enumerate(akk):
            pan = -.4 + .8 * q / (len(akk) - 1); m.n("horn", p, at, .3, pan, .45, d, .5); m.n("trp" if p > 62 else "pos", p, at, .24, -pan, .45, d, .5); m.n("streich", p + 12, at, .13, pan, .5, d, .6)
    pauke(m, .5, 0); pauke(m, .9, .9); m.add(hp(load("Percussion/cymbal-crash1_ff_rr1"), 250), .9, .3, .1, .2); m.n("tuba", 36, .9, .35, 0, .3, 2.4, .5)
    for k, p in enumerate((84, 79, 76, 72, 84, 79)): m.n("roehre", p, .9 + k * .42, .34, -.5 + .2 * k, .6)
    return m.out(2)
def ende_mafia():
    """Die Mafia gewinnt: das Motiv in tiefem Blech, breitbeinig, dann ein gestopftes Trompetenlächeln und der letzte Klavierton."""
    m = Mix(6.5)
    for at, p, d in ((0, 45, .34), (.42, 48, .34), (.84, 47, .34), (1.26, 45, 1.7)):
        m.n("pos", p, at, .42, -.25, .35, d, .2); m.n("horn", p + 12, at, .3, .25, .4, d, .2); m.n("tuba", p - 12, at, .34, 0, .25, d, .2); pauke(m, .5 if d < 1 else .9, at, 3 if d < 1 else 4)
    for p, pan in ((45, -.3), (52, .3)): m.n("celtrem", p, 1.26, .3, pan, .4, 1.7, .5)
    m.add(load("Percussion/BDrumNewhit_v7_rr1_Sum"), 1.26, .4, 0, .2)
    melodie(m, "trpd", [(2.75, 76), (3.0, 75, .8), (3.25, 74), (3.5, 72, 1.1)], .3, .35, .5, .22, .1)
    for p in (33, 45, 57): m.n("klavier", p, 4, .5, 0, .4)
    return m.out(1.6)
def ende_allein():
    """Narr, Henker, Serienmörder, Liebespaar: eine schiefe Spieluhr. Klingt für alle vier gleich, passt zu „keiner hat es kommen sehen“."""
    m = Mix(6); T = .19
    for k, p in enumerate((81, 84, 83, 81, 76, 77, 76, 72)): at = k * T + max(0, k - 4) ** 2 * .035; m.n("glock", p, at, .3, .25, .5); m.n("zupf", p, at, .3, -.25, .35)
    melodie(m, "fagott", [(0, 45), (2 * T, 52), (4 * T, 45), (6 * T + .14, 52)], .4, -.1, .3)
    e = 8 * T + .8
    for p, pan in ((45, -.3), (51, .3)): m.n("celtrem", p, e, .32, pan, .45, 1.3, .5)
    m.n("roehre", 69, e, .4, .1, .7); pauke(m, .6, e, 3); m.n("glock", 93, e + 1.5, .16, .4, .8)
    return m.out(1.8)
ALLE.update({"ende-stadt":(ende_stadt, -15), "ende-mafia":(ende_mafia, -15), "ende-allein":(ende_allein, -17)})

# ---------- Punkte und Auflösungen ----------
ZAEHL = [67, 69, 72, 74, 76, 79, 81, 84]
def zaehl(i):
    """Zählton: kurz, trocken, steigt. Wer n Schritte zählt, nimmt die letzten n, damit es immer auf dem Grundton C ankommt."""
    m = Mix(.8); p = ZAEHL[i]; m.n("xylo", p, 0, .3, .1, .18, .16, .1).n("marimba", p, 0, .6, -.1, .18, .3, .15)
    if i == 7: m.n("glock", 84, 0, .22, .2, .4).n("harfe", 72, 0, .3, -.2, .3)
    return m.out(.35)
def fuehrung():
    """Führungswechsel: Trompeten springen nach oben, Becken blitzt auf. Kürzer und heller als jede Auflösung."""
    m = Mix(2.2)
    for at, p, d in ((0, 67, .08), (.125, 72, .08), (.25, 79, .42)):
        m.n("trpk" if d < .1 else "trp", p, at, .4, .2, .35, d, .06 if d < .1 else .25); m.n("trpk" if d < .1 else "trp", p - 5 if p < 79 else 76, at, .28, -.25, .35, d, .06 if d < .1 else .25)
        m.n("marimba", p, at, .35, -.1, .25)
    for k, p in enumerate((48, 60, 64, 67)): m.n("geige" if k else "cello", p, .25, .4, -.3 + .2 * k, .3)
    m.add(hp(load("VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_mp"), 400), .25, .2, .2, .3); pauke(m, .35, .25, 3)
    return m.n("glock", 84, .27, .16, .3, .45).n("glock", 91, .33, .13, .4, .45).out(.9)
def erwischt():
    """Spion geschnappt: zwei Schritte auf Zehenspitzen, die Falle schnappt zu, dann Dur."""
    m = Mix(3.2)
    melodie(m, "bass", [(0, 45), (.17, 48)], .9, -.1, .15); melodie(m, "klar", [(0, 57), (.17, 60)], .4, -.3, .3, .1)
    klopf(m, WOOD + "wood_click_f", [(.38,), (.45, .8)], .45, .1, .25); m.add(load("Percussion/Snare2-HitSN_v5_rr1_Sum"), .38, .25, .1, .2)
    schlag(m, .62, (55, 60, 64, 67), 1); pauke(m, .8, .62)
    for p, pan in ((60, -.3), (64, .1), (67, .35)): m.n("trp", p, .62, .26, pan, .4, .6, .4)
    for k, p in enumerate((72, 76, 79, 84)): m.n("harfe", p, .66 + k * .04, .35, -.3 + k * .2, .4)
    return m.out(1.2)
def entkommen():
    """Spion entwischt: der Bass rennt auf Zehenspitzen davon (wandert zur Seite, wird leiser), die Klarinette dreht eine Nase."""
    m = Mix(3.6); T = .125; lauf = (45, 47, 48, 50, 52, 50, 52, 55, 57)
    m.n("celtrem", 45, 0, .28, -.2, .35, .3, .3); pauke(m, .5, 0, 3)
    for k, p in enumerate(lauf): v = 1 - .06 * k; m.n("bass", p, k * T, .85 * v, -.6 + .15 * k, .15 + .03 * k); m.n("fagott", p, k * T, .28 * v, -.5 + .13 * k, .2 + .03 * k, .08, .05)
    klopf(m, BONGO + "HighBongo1", [(k * T, .9 - .06 * k) for k in range(1, 9, 2)], .2, .4)
    melodie(m, "klar", [(10 * T, 69), (11 * T, 72, .9), (12 * T, 71), (13 * T, 68, .9), (14 * T, 69, 1.2)], .5, .35, .45, .11, .06)
    return klopf(m, VM + "various/Fing_Cymb", [(14 * T + .25,)], .12, .5, .6).out(1.3)
def reingefallen():
    """Bluff, niemand lag richtig: die gestopfte Trompete lacht die Runde aus, unten plumpst das Fagott."""
    m = Mix(3)
    for k, (p, v) in enumerate(((76, 1), (76, .85), (74, .95), (72, .85), (69, .95), (67, .85))):
        m.n("trpd", p, k * .125, .62 * v, .2, .28, .07, .05); m.n("xylo", p, k * .125, .16 * v, -.2, .25)
    for p, pan in ((60, -.3), (63, 0), (66, .3)): m.n("geige", p, .87, .35, pan, .3)
    m.n("trpd", 63, .87, .6, .2, .35, .3, .2)
    m.n("fagott", 48, .87, .6, -.2, .25).n("fagott", 43, 1.12, .6, -.2, .25).n("fagott", 36, 1.37, .8, -.1, .3)
    m.n("bass", 36, 1.37, .8, 0, .2); pauke(m, .45, 1.37, 3)
    return m.out(1)
def durchschaut():
    """Bluff, viele lagen richtig: der Kopf des Bluff-Motivs, diesmal ohne Dämpfer und nach Dur aufgelöst."""
    m = Mix(3); melodie(m, "trpd", [(0, 69), (.125, 72, .9)], .5, .2, .25, .08, .05); melodie(m, "bass", [(0, 45), (.125, 43)], .7, -.1, .15)
    schlag(m, .25, (55, 60, 64, 67), .85); pauke(m, .65, .25)
    for at, p, d in ((.25, 76, .1), (.5, 74, .08), (.625, 76, .08), (.75, 79, .6)): m.n("trp" if d > .5 else "trpk", p, at, .42, .25, .35, d, .3 if d > .5 else .06); m.n("marimba", p, at, .4, -.25, .25)
    for k, p in enumerate((60, 64, 67)): m.n("geige", p, .75, .4, -.3 + .3 * k, .3)
    for k, p in enumerate((72, 76, 79, 84, 88)): m.n("harfe", p, .75 + k * .035, .35, -.4 + k * .2, .4)
    return m.n("cello", 48, .75, .6, 0, .3).n("glock", 84, .77, .2, .3, .45).out(1.1)
ALLE.update({**{"zaehl%d" % (i + 1): (lambda i=i: zaehl(i), -25) for i in range(8)}, "fuehrung":(fuehrung, -18), "erwischt":(erwischt, -16), "entkommen":(entkommen, -17), "reingefallen":(reingefallen, -17), "durchschaut":(durchschaut, -16)})

# ---------- Letzte Runde: ein Motiv für alle Spiele, ersetzt dort den Rundenton ----------
def finale():
    """Letzte Runde: der Rundenton G–G–C, groß im Blech, steigt in drei Anläufen bis zum hohen G. Trommelwirbel schiebt, Röhrenglocke obendrauf."""
    m = Mix(4.2); T = .125
    for at, akk, bass in ((0, (55, 59, 62), 43), (2 * T, (55, 60, 64), 48), (6 * T, (57, 60, 65), 41), (8 * T, (57, 64, 69), 45), (12 * T, (59, 65, 71), 43), (14 * T, (60, 64, 67, 72, 79), 36)):
        ziel = at == 14 * T; auf = at in (0, 6 * T, 12 * T); d = 1.3 if ziel else .1 if auf else .36
        for q, p in enumerate(akk):
            pan = -.4 + .8 * q / (len(akk) - 1)
            for k in ((0, 1) if auf else (0,)):                      # zwei kurze Auftakte, dann der lange Ton
                m.n("trpk" if auf else "trp", p, at + k * T, .3, pan, .35, d, .06 if auf else .3)
                if p < 73: m.n("horn", p - 12 if p > 64 else p, at + k * T, .24, -pan, .4, d, .1 if auf else .3)
            if ziel: m.n("streich", p + 12 if p < 73 else p, at, .14, pan, .5, d, .6)
        m.n("cello", bass if bass > 40 else 48, at, .5, .1, .25); m.n("tuba", bass, at, .3, 0, .3, d, .2)
        pauke(m, .8 if ziel else .5, at, 4 if ziel else 3)
    x = load("Percussion/Snare2-rollSN_v1_rr1_Sum")[:int(14 * T * SR)].copy(); m.add(hp(x, 200) * np.linspace(.1, 1, len(x))[:, None] ** 2, 0, .3, 0, .15)
    m.add(hp(load("Percussion/cymbal-crash1_ff_rr1"), 250), 14 * T, .3, .1, .2); m.add(load("Percussion/BDrumNewhit_v7_rr1_Sum"), 14 * T, .4, 0, .2)
    return m.n("roehre", 72, 14 * T, .4, -.2, .6).n("glock", 91, 14 * T, .12, .3, .5).out(1.4)
ALLE.update({"finale":(finale, -16)})

# ---------- Reaktionen vom Handy: kurz und leise, damit drei gleichzeitig nicht nerven ----------
def r_klatsch():
    """👏 Ein kurzer Schwall echter Applaus (gleiche CC0-Aufnahme wie die Siegerehrung), schwillt an und ab."""
    m = Mix(1.4); a = hp(load(APPLAUS)[int(2.5 * SR):int(3.6 * SR)], 250).copy(); a = a / np.sqrt((a ** 2).mean()) * .2
    a *= np.sin(np.linspace(0, np.pi, len(a)))[:, None] ** .7
    return m.add(a, 0, 1, 0, .1).out(.3)
def r_lach():
    """😂 Gestopfte Trompete kichert „hi-hi-hi-ha“ abwärts, Xylophon tupft mit."""
    m = Mix(1.3)
    for k, (p, v) in enumerate(((79, .8), (79, .7), (76, .8), (72, 1))):
        at = k * .095; m.n("trpd", p, at, .5 * v, .2, .28, .06 if k < 3 else .2, .05); m.n("xylo", p + 12, at, .14 * v, -.2, .25)
    return m.out(.4)
def r_schreck():
    """😱 Kurzer Schreck in a-Moll: Streicher-Tremolo rutscht hoch, tiefes Blech und Pauke darunter."""
    m = Mix(1.6)
    for p, pan in ((57, -.3), (60, 0), (64, .3)): m.n("celtrem", p, 0, .3, pan, .35, .5, .3)
    m.n("pos", 45, 0, .35, -.1, .3, .35, .2).n("horn", 57, 0, .25, .2, .35, .35, .2); pauke(m, .5, 0, 3)
    for k, p in enumerate((81, 84, 88)): m.n("streich", p, .03 + k * .04, .12, .3, .45, .3, .3)
    return m.out(.5)
def r_tusch():
    """🥁 Ba-dum-tss: zwei Schläge auf der kleinen Trommel und Bassdrum, dann das Becken."""
    m = Mix(1.5); T = .125
    m.add(load("Percussion/Snare2-HitSN_v5_rr1_Sum"), 0, .35, .1, .15).add(load("Percussion/BDrumNewhit_v7_rr1_Sum"), T, .45, 0, .15)
    m.add(load("Percussion/Snare2-HitSN_v5_rr2_Sum"), T, .3, .1, .15)
    return m.add(hp(load("Percussion/cymbal-crash1_mf_rr1"), 300), 3 * T, .35, .25, .2).out(.6)
ALLE.update({"r-klatsch":(r_klatsch, -24), "r-lach":(r_lach, -24), "r-schreck":(r_schreck, -24), "r-tusch":(r_tusch, -24)})

# ---------- Erkennungston pro Spieler: jede Vorlage (Avatar 0–29) hat ihr eigenes Motiv aus drei Tönen ----------
# Töne aus C-Dur (G4–E6), der letzte ist ein Ton des C-Dur-Akkords, damit es immer „ankommt“. Ausgewählt werden die 30 Folgen,
# die sich am stärksten voneinander unterscheiden (Tonhöhe und Richtung). Dazu drei Rhythmen mit je eigener Klangfarbe.
SIG_N = 30
def sig_folgen():
    skala, akk = [67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88], {72, 76, 79, 84, 88}
    alle = [(a, b, c) for a in skala for b in skala for c in akk if a != b and b != c and abs(b - a) <= 9 and abs(c - b) <= 9 and 3 <= max(a, b, c) - min(a, b, c) <= 12]
    sgn = lambda x: (x > 0) - (x < 0)
    def abst(x, y):
        return sum(abs(p - q) for p, q in zip(x, y)) + 4 * sum(sgn(x[k + 1] - x[k]) != sgn(y[k + 1] - y[k]) for k in range(2)) + 2 * (x[2] != y[2])
    wahl = [(72, 76, 79)]
    while len(wahl) < SIG_N: wahl.append(max((f for f in alle if f not in wahl), key=lambda f: min(abst(f, w) for w in wahl)))
    return wahl
SIG_RHYTHMUS = [(0, .125, .25), (0, .25, .5), (0, .125, .375)]   # Sechzehntel zur Musik (120 BPM)
SIG_FARBE = [("marimba", "glock"), ("harfe", "geige"), ("zupf", "xylo")]
def sig(i):
    """Erkennungston: drei Töne, der letzte klingt aus, darunter leise der C-Dur-Grund."""
    m = Mix(1.6); f = sig_folgen()[i]; r = SIG_RHYTHMUS[i % 3]; haupt, glanz = SIG_FARBE[i % 3]
    for k, (at, p) in enumerate(zip(r, f)):
        letzt = k == 2; m.n(haupt, p, at, .7 if letzt else .55, -.2 + .2 * k, .28)
        if letzt: m.n(glanz, p + 12 if glanz == "glock" else p, at, .2, .25, .4)
    return m.n("cello", 48, r[2], .3, 0, .3).out(.6)
ALLE.update({"sig%d" % (i + 1): (lambda i=i: sig(i), -21) for i in range(30)})   # 30 = SIG_N (pegel.py liest diese Zeile ohne den Rest)

if __name__ == "__main__":
    for name in sys.argv[1:] or ALLE:
        fn, ziel = ALLE[name]; x = fn(); x = limit(x * 10 ** ((ziel - loud(x)) / 20))
        f = os.path.join(OUT, name + ".mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", f], input=x.astype(np.float32).tobytes(), check=True)
        print("%-12s %4.1f s  laut %6.1f  Spitze %.2f  %3d KB" % (name, len(x) / SR, loud(x), np.abs(x).max(), os.path.getsize(f) // 1024))
    if os.environ.get("TON"):
        for k in _tuned: print(k, " ".join("%s=%.2f" % (n, p) for p, _, n in _tuned[k]))
