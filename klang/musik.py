"""Baut die Hintergrundmusik (public/sfx/musik-*.mp3) aus denselben CC0-Orchesteraufnahmen wie die Effekte.
Aufruf: ~/.spieleabend-stimme/bin/python klang/musik.py [lobby denken druck]   (braucht numpy, scipy, ffmpeg)
Alle Stücke: 120 Schläge pro Minute (1 Takt = 2 s, jeder zweite Schlag trifft das Sekundenticken), C-Dur.
lobby und denken sind nahtlose Schleifen von 64 s, druck steigert sich 16 s lang bis zum Gong. Vor jedem Stück liegen VOR Sekunden
Vorlauf (MUSIK_VOR in klang.js), damit MP3-Ränder die Schleife nicht stören."""
import functools, os, subprocess, sys
import numpy as np
import effekte as e
from effekte import INSTR, SR, Mix, hp, lp, limit, load, pauke

VOR = .1
INSTR.update({
    "klar":   ("Woodwinds/Clarinet/stac/DCClar_stac_%s_v2_rr1_sum", "A#2 A#3 A#4 D2 D3 D4 D5 F2 F3 F4"),
    "floete": ("Woodwinds/Flute/stac/LDFlute_stac_%s_v2_rr1", "A3 A4 A5 C4 C5 C6 E4 E5"),
    "fagott": ("Woodwinds/Bassoon/stac/PSBassoon_%s_v2_rr1", "A1 A2 C2 C3 E2 E3 F1 G2 G3"),
    "spic":   ("Strings/Cello Section/spic/spic_%s_v1_RR1", "A2 B1 B3 C1 C3 D2 D4 E1 E3 F2 F4 G1 G3"),
    "gspic":  ("Strings/Violin Section/Spic/VlnEns_Spic_%s_v1_rr1", "A2 A3 B2 B4 C4 D3 D5 E4 F#3 G2 G4"),
    "bratsche": ("Strings/Viola Section/susvib/ViolaEns_susvib_%s_v1_1", "A3 B2 B4 C2 C4 D2 D3 D5 E2 E4 F3 G2 G4"),
})
load = functools.lru_cache(None)(load); e.load = load
ton = functools.lru_cache(None)(e.note)
rng = np.random.default_rng(11)
SHAKER = "VSCO 1 Percussion/varWood/Camo's Shaker/shake%d"
KLEIN = {"C":(48, (60, 64, 67)), "Dm":(50, (62, 65, 69)), "Em":(52, (59, 64, 67)), "F":(53, (60, 65, 69)), "G":(43, (59, 62, 67)), "Am":(45, (60, 64, 69))}

class Stueck(Mix):
    """Mix mit Taktangabe: s(Instrument, Ton, Takt, Achtel). swing schiebt die zweiten Achtel nach hinten; leicht menschlich ungenau."""
    def __init__(s, takte, swing=.5, nach=4): super().__init__(takte * 2 + nach); s.takte, s.swing = takte, swing
    def zeit(s, t, a): return t * 2 + (int(a) // 2) * .5 + (s.swing * .5 if int(a) % 2 else 0) + (a - int(a)) * .25
    def __call__(s, ins, p, t, a=0, vol=.5, pan=0, hall=.25, dur=None, rel=.12):
        return s.add(ton(ins, p, dur, rel), max(0, s.zeit(t, a) + rng.normal(0, .004)), vol * rng.uniform(.9, 1.08), pan, hall)
    def schlag(s, x, t, a, vol, pan=0, hall=.15): return s.add(x, max(0, s.zeit(t, a) + rng.normal(0, .003)), vol * rng.uniform(.85, 1.1), pan, hall)
    def flaeche(s, toene, t, takte, vol, von=.7):   # Bratschen, weich ein- und ausgeblendet
        for k, p in enumerate(toene):
            x = ton("bratsche", p, takte * 2 - .3, .9).copy(); n = int(von * SR); x[:n] *= np.linspace(0, 1, n)[:, None] ** 1.5
            s.add(lp(x, 2600), t * 2, vol, -.5 + k / max(1, len(toene) - 1), .45)
    def schleife(s):
        """Ausklang hinten vorn wieder einmischen, dann passt Ende auf Anfang."""
        x = s.out(.5); n = int(s.takte * 2 * SR); y = x[:n].copy(); y[:len(x) - n] += x[n:]; return y

def lobby():
    """Gute Laune, federnd: gezupfter Bass, Nachschlag der Geigen, Klarinette mit Ohrwurm. Aufbau A – Luft – B – A mit Flöte."""
    m = Stueck(32, swing=.64)
    A = "C Am Dm G C F G C".split(); B = "F Em Dm C F Em Dm G".split()
    MA = [[(0,79),(2,76),(3,79),(4,72),(6,74)], [(0,76),(3,72),(4,69)], [(0,77),(2,74),(3,77),(4,81),(6,77)], [(0,74),(3,71),(4,67)],
          [(0,79),(2,76),(3,79),(4,84),(6,83)], [(0,81),(3,77),(4,72)], [(0,77),(2,74),(3,71),(4,67),(6,71)], [(0,72),(3,67),(4,72)]]
    MB = [[(0,69),(2,72),(4,77)], [(0,76),(3,71),(4,67)], [(0,69),(2,74),(4,77)], [(0,76),(3,72),(4,67)],
          [(0,81),(1,79),(2,77),(4,72)], [(0,79),(1,77),(2,76),(4,71)], [(0,77),(1,76),(2,74),(4,69),(6,71)], [(0,74),(2,79),(4,71),(6,74)]]
    for t, (akk, teil) in enumerate([(c, k) for k, r in enumerate((A, A, B, A)) for c in r]):
        g, d = KLEIN[akk]; i = t % 8
        m("bass", g, t, 0, .6, 0, .15); m("cello", g, t, 0, .3, .1, .2); m("bass", g + 7 if g < 48 else g - 5, t, 4, .5, 0, .15)
        if i == 7: m("bass", 43, t, 6, .4, 0, .15)
        for a in (2, 6):
            for k, p in enumerate(d): m("geige", p, t, a, .26, -.45 + .3 * k, .25)
            m.schlag(hp(load("Percussion/Snare2-taps_v2_rr%d_Sum" % (1 + (a > 3))), 200), t, a, .1 if teil != 1 else .06, .2)
        for a in range(8): m.schlag(hp(load(SHAKER % (1 + (a + t) % 8)), 900), t, a, (.1 if a % 2 else .06), -.35, .1)
        if teil == 0:
            for a, p in MA[i]: m("klar", p, t, a, .4, .15, .3)
        elif teil == 1:                                             # Luft holen: nur kleine Antworten der Harfe
            if i % 2: [m("harfe", p + 12, t, 2 + k, .32, -.3 + .2 * k, .4) for k, p in enumerate((*d, d[0] + 12))]
            if i % 4 == 0: m("fagott", g, t, 0, .3, -.2, .25); m("fagott", g + 12, t, 3, .25, -.2, .25)
        elif teil == 2:
            for a, p in MB[i]: m("marimba", p, t, a, .5, -.2, .25); m("geige", p, t, a, .3, .25, .3)
            m("fagott", g, t, 0, .22, -.3, .25)
        else:
            for a, p in MA[i]: m("floete", p + 0, t, a, .34, .25, .35); m("klar", p - 12, t, a, .22, -.15, .3)
            if i % 2 == 0: m("glock", MA[i][0][1] + 12, t, 0, .09, .4, .45)
    return m.schleife()

def denken():
    """Ruhig und offen, damit man reden und rechnen kann: Harfe in Achteln, leise Bratschen, einzelne Marimbatöne, keine Melodie."""
    m = Stueck(32)
    folge = [("Am", 45, (57, 64, 71, 72)), ("F", 41, (57, 60, 67, 69)), ("C", 48, (55, 64, 67, 74)), ("G", 43, (59, 62, 69, 74)),
             ("Am", 45, (57, 64, 71, 76)), ("F", 41, (57, 64, 69, 72)), ("Dm", 50, (57, 65, 69, 76)), ("G", 43, (55, 62, 67, 72)),
             ("F", 41, (57, 60, 67, 76)), ("Em", 40, (55, 59, 67, 74)), ("Dm", 50, (57, 60, 65, 74)), ("Am", 45, (57, 60, 64, 71)),
             ("F", 41, (57, 60, 69, 76)), ("G", 43, (59, 62, 67, 74)), ("C", 48, (55, 60, 67, 74)), ("G", 43, (55, 60, 62, 74))]
    lauf = ((0, 1, 2, 3, 2, 1, 2, 1), (0, 2, 1, 3, 1, 2, 3, None))
    for n, (_, g, d) in enumerate(folge):
        t = n * 2
        m("cello", g, t, 0, .42, 0, .3); m("bass", g, t, 0, .3, 0, .2); m("cello", g + 7, t + 1, 4, .2, .1, .3)
        m.flaeche((d[0], d[1], d[2]), t, 2, .13)
        for k in (0, 1):
            for a, i in enumerate(lauf[(n + k) % 2]):
                if i is None or (n % 4 == 3 and k and a > 3): continue      # am Ende jeder Viererreihe atmen
                m("harfe", d[i], t + k, a, .3 if a % 4 == 0 else .2, -.35 + .22 * i, .4)
        if n % 2: m("marimba", d[3], t, 3, .22, .35, .35); m("marimba", d[2], t, 6, .18, .2, .35)
        if n % 4 == 2: m("glock", d[3] + 12, t + 1, 2, .05, .45, .5)
        for a in (2, 6): m.schlag(hp(load("Percussion/Claves1_Hit_v1_rr1_Sum"), 300), t + 1, a, .025, -.4, .4)
    return m.schleife()

def druck():
    """Die letzten 16 Sekunden: pulsierende Celli, steigende Muster, immer dichter; endet offen auf G7, der Gong löst auf."""
    m = Stueck(8, nach=1.5)
    folge = [(45, (57, 60, 64)), (45, (60, 64, 69)), (41, (57, 60, 65)), (41, (60, 65, 69)), (38, (62, 65, 69)), (38, (65, 69, 74)), (43, (62, 67, 71)), (43, (65, 71, 74))]
    for t, (g, d) in enumerate(folge):
        k = .55 + .45 * t / 7                                       # wächst über die ganze Strecke
        for a in range(8):
            m("spic", g + 12 if a % 4 != 3 else g + 19, t, a, .42 * k * (1.15 if a % 4 == 0 else .8), -.2, .2)
            m("marimba", d[(0, 1, 2, 1, 0, 1, 2, 1)[a]] + 12, t, a, .3 * k * (1.1 if a % 4 == 0 else .8), .25, .25)
            m.schlag(hp(load(SHAKER % (1 + a)), 900), t, a, .09 * k, .35, .1)
            if t >= 4: m("gspic", d[a % 3] + 12, t, a, .26 * k, .4, .25)
            if t >= 6: m("gspic", d[(a + 1) % 3] + 12, t, a + .5, .2 * k, -.4, .25); m("spic", g + 12, t, a + .5, .22 * k, -.1, .2)
        for a in (0, 4): m("bass", g if g > 40 else g + 12, t, a, .5 * k, 0, .15)
        if t >= 2: pauke_leise(m, t, 0, .2 * k)
        if t >= 4: pauke_leise(m, t, 4, .18 * k)
        m.flaeche(d, t, 1, .1 * k, .25)
    x = load("Percussion/Snare2-rollSN_v1_rr1_Sum")[:int(3.9 * SR)]; m.add(hp(x, 200) * np.linspace(0, 1, len(x))[:, None] ** 2, 12, .22, 0, .15)
    return m.out(.6)
@functools.lru_cache(None)
def _pauke(p): return e.hit("Percussion/Timpani/Timpani3_Hit_v3_rr1_Sum", p)
def pauke_leise(m, t, a, vol): m.schlag(_pauke(43), t, a, vol, 0, .3)

def lufs(x):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(r.rsplit("I:", 1)[1].split()[0])

# Name -> (Funktion, Lautheit in LUFS, Schleife?)
ALLE = {"lobby":(lobby, -16, True), "denken":(denken, -19, True), "druck":(druck, -16, False)}
if __name__ == "__main__":
    for name in sys.argv[1:] or ALLE:
        fn, ziel, rund = ALLE[name]; x = fn(); x = x * 10 ** ((ziel - lufs(x)) / 20); v = int(VOR * SR)
        x = limit(np.concatenate([x[-v:], x, x[:3 * v]]) if rund else np.concatenate([np.zeros((v, 2)), x]))
        f = os.path.join(e.OUT, "musik-%s.mp3" % name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", f], input=x.astype(np.float32).tobytes(), check=True)
        print("%-7s %5.1f s  %6.1f LUFS  Spitze %.2f  %4d KB" % (name, len(x) / SR, lufs(x), np.abs(x).max(), os.path.getsize(f) // 1024))
        if os.environ.get("TON"):
            for k in e._tuned: print(k, " ".join("%s=%.2f" % (n, p) for p, _, n in e._tuned[k]))
