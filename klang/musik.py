"""Baut die Hintergrundmusik (public/sfx/musik-*.mp3) aus denselben CC0-Orchesteraufnahmen wie die Effekte, für die Mafia-Nacht dazu CC0-Naturaufnahmen.
Aufruf: ~/.spieleabend-stimme/bin/python klang/musik.py [lobby lobby2 lobby3 denken denken2 denken3 finale nacht urteil | wachsen | hoerprobe-wachsen]   (braucht numpy, scipy, ffmpeg)
Alle Stücke: 120 Schläge pro Minute (1 Takt = 2 s, jeder zweite Schlag trifft das Sekundenticken), C-Dur.
lobby und denken (samt Varianten 2 und 3) sind nahtlose Schleifen von 64 s, wachsen baut vier Spuren (musik-w-*.mp3, je 16 s), die musik.js bei laufender Uhr nach Restzeit einblendet. nacht (Schleife, 64 s) und urteil (Abstimmung, 60 s) gehören zu Mafia. finale ist denken für die letzte Runde, treibend (Schleife, 64 s). Vor jedem Stück liegen VOR Sekunden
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

def finale():
    """Letzte Runde: denken mit Motor. Celli pulsieren, Bass und Pauke schieben, das Rundenmotiv blitzt kurz auf. Läuft nur ohne Uhr; mit Uhr wachsen die Spuren."""
    m = Stueck(32)
    folge = [(45, (57, 64, 69, 72)), (41, (57, 60, 65, 72)), (48, (55, 64, 67, 72)), (43, (55, 62, 67, 74)),
             (45, (57, 64, 69, 76)), (41, (57, 65, 69, 72)), (50, (57, 65, 69, 74)), (43, (59, 62, 67, 74))]
    for n in range(16):
        g, d = folge[n % 8]; teil = n // 4; k = (.72, .88, .8, 1)[teil]               # vier Teile zu 16 s, in Wellen
        for t in (n * 2, n * 2 + 1):
            for a, v in ((0, 1), (3, .7), (6, .8)): m("bass", g, t, a, .5 * k * v, 0, .15); m("cello", g + 12 if a == 6 else g, t, a, .3 * k * v, .1, .2)
            for a in range(8):
                if n % 4 == 3 and t % 2 and a > 5: continue                         # kurz Luft holen vor dem nächsten Teil
                m("spic", g + 12 if a % 4 != 3 else g + 19, t, a, .3 * k * (1.2 if a % 4 == 0 else .75), -.25, .2)
                m("harfe", d[(0, 1, 2, 3, 2, 1, 2, 1)[a]], t, a, .22 if a % 4 == 0 else .15, -.35 + .22 * (a % 4), .35)
                m.schlag(hp(load(SHAKER % (1 + (a + t) % 8)), 900), t, a, (.07 if a % 2 == 0 else .04) * k, .4, .1)
                if teil in (1, 3) and a % 2 == 0: m("marimba", d[(1, 2, 3, 2)[a // 2]], t, a, .24 * k, .3, .25)
                if teil == 3: m("gspic", d[(1, 2, 3, 2)[a % 4]], t, a, .17, .45, .25)
            m.schlag(_pauke(g), t, 0, .2 * k, 0, .3)
            if teil: m.schlag(_pauke(g), t, 6, .1 * k, 0, .3)
            for a in (2, 6): m.schlag(hp(load("Percussion/Snare2-taps_v2_rr%d_Sum" % (1 + (a > 3))), 200), t, a, .07 * k, .15)
        m.flaeche(d[:3], n * 2, 2, .11 * k)
        if n % 4 == 2:                                                              # G–G–C aus dem Finale-Motiv, weit hinten
            for a, p in ((4, 55), (5, 55), (6, 60)): m("horn", p, n * 2 + 1, a, .13, -.4, .7, .5 if a == 6 else .1, .2)
    return m.schleife()
@functools.lru_cache(None)
def _pauke(p): return e.hit("Percussion/Timpani/Timpani3_Hit_v3_rr1_Sum", p)
def pauke_leise(m, t, a, vol): m.schlag(_pauke(43), t, a, vol, 0, .3)

# ---------- Mafia ----------
GRILLEN, WIND, EULE = e.FS + "479/479041_1661766-hq.mp3", e.FS + "864/864385_5287430-hq.mp3", e.FS + "465/465697_9159316-hq.mp3"
def natur(m, x, vol, rand=4):
    """Geräuschteppich über die ganze Schleife: auf feste Stärke gebracht, der Rand blendet beim Falten (schleife) ineinander."""
    n = len(m.dry); x = x[:n] / np.sqrt((x[:n] ** 2).mean()) * vol; r = int(rand * SR); k = np.linspace(0, np.pi / 2, r)[:, None]
    assert len(x) == n, "Aufnahme zu kurz"
    x[:r] *= np.sin(k); x[-r:] *= np.cos(k); m.add(x, 0, 1, 0, 0)
def zittern(m, p, t, takte, vol, pan=0, von=1.2, hz=1400):
    """Tiefe Celli im Tremolo, weich ein und aus. Kurze Aufnahmen werden überlappend aneinandergehängt."""
    x = ton("celtrem", p); st = min(len(x) / SR, 3.2); ende = takte * 2; at = 0
    while at < ende - .1:
        d = min(st, ende - at + .8); y = lp(e.cut(x, d - .8, .8), hz); n = int(min(von, d * .45) * SR)
        y[:n] *= np.sin(np.linspace(0, np.pi / 2, n))[:, None]; m.add(y, t * 2 + at, vol, pan, .5); at += st - .8
def nacht():
    """Augen zu: Grillen, Wind, ferne Glocke, zwei Eulenrufe. Darunter kaum Musik, die Mitte bleibt frei für den Erzähler."""
    m = Stueck(32); n = len(m.dry)
    natur(m, hp(load(GRILLEN)[20 * SR:20 * SR + n], 2200), .022); w = load(WIND)[30 * SR:30 * SR + n + SR]
    natur(m, lp(hp(np.stack([w[:n, 0], w[SR // 2:SR // 2 + n, 0]], 1), 90), 900), .05)
    for i, (g, q) in enumerate(((45, 52), (41, 48), (50, 57), (45, 52), (45, 52), (41, 48), (40, 47), (45, 52))):
        zittern(m, g, i * 4, 4, .13, -.35); zittern(m, q, i * 4, 4, .09, .35)
        for t in (0, 2): m("bass", g, i * 4 + t, 0, .4, 0, .3); m("bass", g, i * 4 + t, 1.5, .22, 0, .3)        # langsamer Herzschlag
    for t in (4, 20):                                                                                          # das Mafia-Motiv, ganz weit weg
        for k, p in enumerate((69, 72, 71, 69)): m("harfe", p, t + k // 2, k % 2 * 4, .26, .3, .9)
    m("harfe", 76, 13, 0, .16, -.4, .9); m("harfe", 74, 13, 6, .14, -.3, .9); m("harfe", 71, 28, 2, .16, -.4, .9)
    for t in (0, 16): m.add(lp(ton("roehre", 69), 1800), t * 2, .16, .4, 1.6)
    x = lp(hp(e.varispeed(load(EULE), .85), 420, 4), 950, 4); r = int(.15 * SR); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-r:] *= np.linspace(1, 0, r)[:, None]   # nur der Ruf, ohne Rauschen
    m.add(x, 18.3, .09, -.7, .8); m.add(x, 53.2, .06, .75, 1)
    return m.schleife()

def urteil():
    """Abstimmung, 60 s: erst nur ein Herzschlag, dann zupfende, hetzende, zitternde Streicher. Reißt offen ab, dann kommt der Trommelwirbel."""
    m = Stueck(30, nach=1.5)
    folge = [(45, (57, 60, 64)), (45, (57, 62, 64)), (41, (57, 60, 65)), (40, (55, 59, 64))]
    for t in range(30):
        g, d = folge[t // 2 % 4] if t < 28 else (40, (59, 62, 65)); k = .4 + .6 * (t / 29) ** 1.3
        for a, v in ((0, 1), (1.4, .6)): m.schlag(_pauke(45 if g != 40 else 40), t, a, .3 * k * v, 0, .3)
        if t >= 16:
            for a, v in ((4, 1), (5.4, .6)): m.schlag(_pauke(45 if g != 40 else 40), t, a, .26 * k * v, 0, .3)
        m("bass", g, t, 0, .55 * k, 0, .2)
        if t >= 4:
            for a in (0, 3, 6): m("cello", g + 12 if a else g, t, a, .34 * k, -.25, .25)
        if t % 4 == 3 and t < 26: m("harfe", d[2] + 12, t, 4, .2, .4, .6); m("harfe", d[1] + 12, t, 6, .18, .3, .6)
        if t >= 10:
            for a in range(8): m("spic", g + 12 if a % 4 != 3 else g + 19, t, a, .36 * k * (1.15 if a % 4 == 0 else .75), -.15, .2)
        if t >= 18:
            for a in range(8): m("gspic", d[(0, 1, 2, 1)[a % 4]] + 12, t, a, .24 * k, .4, .25)
        if t >= 25:
            for a in range(8): m("gspic", d[(1, 2, 0, 2)[a % 4]] + 12, t, a + .5, .2 * k, -.45, .25)
        if t >= 6 and t % 2 == 0: zittern(m, g + 12, t, 2, .16 * k, .2, .5, 1200 + 90 * t)
    x = load("Percussion/Snare2-rollSN_v1_rr1_Sum")[:int(3.9 * SR)]; m.add(hp(x, 200) * np.linspace(0, 1, len(x))[:, None] ** 2, 56, .22, 0, .15)
    return m.out(.6)

# ---------- Varianten: gleiche Länge und Teile (4 x 16 s) wie lobby und denken, damit musikStelle für alle gilt ----------
@functools.lru_cache(None)
def weich(ins, p, hz, dur, rel=.3): return lp(ton(ins, p, dur, rel), hz)
def lobby2():
    """Sommerabend: gerade Achtel mit Latin-Puls. Klavierfigur, Claves, wandernde Flötenmelodie. Aufbau A – B – Luft – A."""
    m = Stueck(32)
    A = "F G Em Am Dm G C C".split(); B = "Dm Em F G Dm Em F G".split()
    MA = [[(0,72),(1,77),(3,81),(6,79)], [(1,79),(3,77),(5,74)], [(0,71),(1,76),(3,79),(6,76)], [(1,76),(3,74),(5,72)],
          [(0,69),(1,74),(3,77),(6,81)], [(1,79),(3,77),(5,74),(7,71)], [(0,72),(3,76),(6,79)], [(0,84),(3,79),(4,76)]]
    MB = [[(0,77),(2,77),(3,74),(6,69)], [(0,79),(2,79),(3,76),(6,71)], [(0,81),(2,81),(3,77),(6,72)], [(0,83),(3,79),(6,74)],
          [(0,77),(2,77),(3,74),(6,69)], [(0,79),(2,79),(3,76),(6,71)], [(0,81),(2,81),(3,77),(6,72)], [(0,83),(1,81),(2,79),(3,77),(4,74),(6,71)]]
    for t, (akk, teil) in enumerate([(c, k) for k, r in enumerate((A, B, A, A)) for c in r]):
        g, d = KLEIN[akk]; i = t % 8; q = g + 7 if g < 48 else g - 5
        for a, p, v in ((0, g, .6), (3, q, .42), (4, q, .34), (6, g, .46)): m("bass", p, t, a, v, 0, .15)
        m("cello", g, t, 0, .24, .1, .2)
        for a, k in ((0, 0), (0, 2), (1, 1), (3, 0), (3, 2), (4, 1), (6, 0), (6, 2), (7, 1)):          # Klavierfigur, neben dem Schlag
            m.schlag(weich("klavier", d[k] + (12 if k == 0 else 0), 2600, .32, .15), t, a, .17 if teil != 2 else .22, .3, .25)
        for a in ((0, 3, 6) if t % 2 == 0 else (2, 4)): m.schlag(hp(load("Percussion/Claves1_Hit_v1_rr1_Sum"), 300), t, a, .07, -.45, .25)
        for a in range(8): m.schlag(hp(load(SHAKER % (1 + (a + t) % 8)), 900), t, a, (.1 if a % 4 == 0 else .055), .4, .1)
        if teil in (0, 3):
            for a, p in MA[i]:
                m("floete", p, t, a, .42, -.15, .35)
                if teil == 3: m("klar", p - 12, t, a, .26, .2, .3); m("glock", p + 12, t, a, .045, .4, .45)
        elif teil == 1:
            for a, p in MB[i]: m("xylo", p, t, a, .2, -.25, .3); m("marimba", p - 12, t, a, .42, -.1, .25); m("geige", p, t, a, .22, .25, .3)
        elif i % 2:                                                  # Luft holen: Marimba antwortet
            for k, (a, j) in enumerate(((1, 0), (2, 1), (3, 2), (5, 1), (6, 2))): m("marimba", d[j] + 12, t, a, .4, -.4 + .2 * k, .3)
    return m.schleife()

def lobby3():
    """Kleine Bar: laufender Bass, tupfendes Klavier, gestopfte Trompete fragt, Klarinette antwortet. Aufbau A – B – Luft – A."""
    m = Stueck(32, swing=.66)
    A = "Am Dm G C F Dm Em Am".split(); B = "F G Em Am F G C C".split()
    MA = [[(0,76),(3,72),(4,69)], [(1,69),(2,72),(3,74),(4,77)], [(0,74),(3,71),(4,67)], [(1,67),(2,71),(3,72),(4,76)],
          [(0,72),(3,69),(4,65)], [(1,65),(2,69),(3,72),(4,74)], [(0,71),(2,74),(3,76),(6,79)], [(0,76),(1,74),(3,72),(4,69)]]
    MB = [[(0,72),(4,69)], [(0,74),(4,71)], [(0,76),(4,79)], [(0,76)], [(0,77),(4,72)], [(0,74),(4,77)], [(0,76),(3,74),(4,72)], []]
    voll = [(c, k) for k, r in enumerate((A, B, A, A)) for c in r]; stufen = [p for p in range(36, 60) if p % 12 in (0, 2, 4, 5, 7, 9, 11)]
    def trompete(p, t, a, dur, rel): m.schlag(weich("trpd", p, 1700, dur, rel), t, a, .3, -.25, .4)      # ohne Filter fast nur scharfe Obertöne
    for t, (akk, teil) in enumerate(voll):
        g, d = KLEIN[akk]; i = t % 8; z = KLEIN[voll[(t + 1) % 32][0]][0]; j = stufen.index(z)
        hin = stufen[j + 1] if z < g else stufen[j - 1]              # letzter Schritt führt zum nächsten Grundton
        for a, p, v in ((0, g, .58), (2, g + (3 if akk.endswith("m") else 4), .46), (4, g + 7, .52), (6, hin, .46)): m("bass", p, t, a, v, 0, .15)
        for a, v in (((0, .2), (3, .24)) if t % 2 == 0 else ((3, .22), (7, .18))):
            for k, p in enumerate(d): m.schlag(weich("klavier", p, 2200, .28, .15), t, a, v, .35 - .1 * k, .25)
        for a, v in ((0, .06), (2, .12), (3, .05), (4, .06), (6, .12), (7, .05)): m.schlag(hp(load(SHAKER % (1 + (a + t) % 8)), 1500), t, a, v, -.35, .1)
        for a in (2, 6): m.schlag(hp(load("Percussion/Snare2-taps_v2_rr%d_Sum" % (1 + (a > 3))), 300), t, a, .07, .15, .2)
        if teil in (0, 3):
            for n, (a, p) in enumerate(MA[i]):
                if i % 2 == 0: trompete(p, t, a, .7 if n == len(MA[i]) - 1 else .3, .15); m("marimba", p, t, a, .3, -.2, .3)
                else: m("klar", p, t, a, .4, .25, .3)
                if teil == 3: m("harfe", p + 12, t, a, .16, .05, .4)
        elif teil == 1:
            for a, p in MB[i]: d1 = .85 if a != 3 else .2; trompete(p, t, a, d1, .3); m("floetel", p, t, a, .2, -.1, .4, d1, .3)
            if i in (3, 7): [m("klar", p, t, a, .34, .3, .3) for a, p in zip((3, 4, 6), (d[2], d[1] + 12, d[2] + 12) if i == 3 else (79, 76, 72))]
        elif i % 2: m("harfe", d[0] + 12, t, 2, .3, .3, .4); m("harfe", d[1] + 12, t, 3, .3, .2, .4); m("harfe", d[2] + 12, t, 4, .3, .1, .4)
        else: m("fagott", d[2] - 12, t, 3, .28, -.3, .25); m("fagott", d[0] - 12, t, 4, .28, -.3, .25)
    return m.schleife()

def denken2():
    """Wellen: gedämpfte Marimba kreist in Dreiergruppen über den Vierteln, darüber alle paar Takte ein langer Flötenton."""
    m = Stueck(32)
    folge = [(48, (55, 60, 64, 67), 79), (45, (52, 57, 60, 67), 76), (41, (53, 57, 60, 67), 72), (43, (55, 59, 62, 69), 74),
             (48, (55, 60, 64, 74), 76), (40, (52, 55, 59, 67), 71), (41, (53, 57, 60, 64), 69), (43, (55, 60, 62, 67), 74)]
    for n, (g, d, hoch) in enumerate(folge):
        t = n * 4
        for k in range(32):
            if n % 4 == 3 and k > 28: continue
            v = .3 if k % 3 == 0 else .17                            # Betonung wandert, dadurch wiederholt sich kein Takt
            m.schlag(weich("marimba", d[(0, 2, 1, 3, 1, 2)[k % 6]], 1700, 1.2), t + k // 8, k % 8, v * (.85 + .15 * np.sin(k / 32 * np.pi)), -.3 + .2 * (k % 3), .35)
        for b in (0, 2): m("cello", g, t + b, 0, .42, 0, .3); m("bass", g, t + b, 0, .28, 0, .2); m("cello", g + 7, t + b + 1, 2, .16, .1, .3)
        m.flaeche(d[:3], t, 2, .07); m.flaeche(d[1:], t + 2, 2, .07)
        x = weich("floetel", hoch, 2400, 2.6, 1.2).copy(); r = int(.5 * SR); x[:r] *= np.linspace(0, 1, r)[:, None]
        m.add(x, (t + 1) * 2, .1, .3 if n % 2 else -.3, .7)
    return m.schleife()

def denken3():
    """Spätabends am Klavier: halbes Tempo, viel Luft, weiche Akkorde über Bratschen, ab und zu ein Echo im Glockenspiel."""
    m = Stueck(32)
    folge = [(50, (57, 60, 65, 76)), (43, (59, 65, 69, 74)), (48, (59, 64, 67, 74)), (45, (55, 60, 64, 71)),
             (41, (57, 60, 64, 72)), (40, (55, 59, 62, 71)), (50, (57, 60, 65, 69)), (43, (57, 60, 62, 67)),
             (45, (55, 60, 64, 76)), (41, (57, 60, 64, 79)), (48, (55, 59, 64, 74)), (43, (57, 59, 62, 74)),
             (50, (57, 60, 65, 72)), (40, (55, 59, 62, 74)), (41, (57, 60, 64, 69)), (43, (57, 60, 62, 71))]
    for n, (g, d) in enumerate(folge):
        t = n * 2; kl = lambda p, tt, a, v, pan, dur=2.4: m.schlag(weich("klavier", p, 1300, dur, .9), tt, a, v, pan, .45)
        kl(g, t, 0, .34, -.15, 3.2); m("bass", g, t, 0, .22, 0, .2); m("bass", g, t + 1, 0, .14, 0, .2)
        for k, p in enumerate(d[:3]): kl(p, t, 2 + .12 * k, .2, -.1 + .12 * k)
        kl(d[3], t, 6, .26, .2)
        if n % 2 == 0: kl(d[1] + 12, t + 1, 2, .17, .25); kl(d[2], t + 1, 4, .15, .05)
        else: kl(d[2], t + 1, 2, .15, .05)
        m.flaeche(d[:3], t, 2, .1, 1.2)
        if n % 4 == 1: m("glock", d[3] + 12, t + 1, 0, .05, -.45, .6)
    return m.schleife()

# ---------- Paket 10: Musik, die mitwächst. Vier Spuren zu 16 s (8 Takte), gleiche Akkorde, nahtlos; musik.js blendet sie nach Restzeit ein ----------
WACHS = [(45, (57, 64, 69, 72)), (41, (57, 60, 65, 69)), (48, (55, 64, 67, 72)), (43, (55, 62, 67, 71)),
         (45, (57, 60, 64, 69)), (41, (57, 65, 69, 72)), (50, (57, 62, 65, 69)), (43, (55, 59, 62, 67))]   # Am F C G Am F Dm G: endet offen, der Gong (C) löst auf
@functools.lru_cache(None)
def wachsen():
    """Liefert die vier Spuren: grund (Harfe, Bratschen, Cello), trommel (Shaker, Snare, leise Pauke), bass (pulsierende Celli und Bass), hektik (Geigen, Marimba, Wirbel)."""
    sp = [Stueck(8) for _ in range(4)]; grund, trommel, bass, hektik = sp
    for t, (g, d) in enumerate(WACHS):
        grund("cello", g, t, 0, .4, 0, .3); grund("bass", g, t, 0, .25, 0, .2); grund.flaeche(d[:3], t, 1, .12, .4)
        for a in range(8):
            if t % 4 == 3 and a == 7: continue
            grund("harfe", d[(0, 1, 2, 3, 2, 1, 2, 1)[a]], t, a, .28 if a % 4 == 0 else .18, -.35 + .22 * (a % 4), .4)
        if t % 2: grund("marimba", d[3], t, 3, .2, .35, .35)
        for a in range(8): trommel.schlag(hp(load(SHAKER % (1 + (a + t) % 8)), 900), t, a, .12 if a % 2 == 0 else .075, .35, .1)
        for a in (2, 6): trommel.schlag(hp(load("Percussion/Snare2-taps_v2_rr%d_Sum" % (1 + (a > 3))), 200), t, a, .13, .15)
        trommel.schlag(_pauke(g), t, 0, .24, 0, .3); trommel.schlag(_pauke(g), t, 4, .12, 0, .3)
        for a in range(8): bass("spic", g + 12 if a % 4 != 3 else g + 19, t, a, .36 * (1.2 if a % 4 == 0 else .75), -.2, .2)
        for a in (0, 3, 4, 6): bass("bass", g if g > 40 else g + 12, t, a, .5 if a in (0, 4) else .32, 0, .15)
        for a in range(8):
            hektik("gspic", d[(1, 2, 3, 2)[a % 4]] + 12, t, a, .2, .4, .25); hektik("gspic", d[(3, 2, 1, 2)[a % 4]] + 12, t, a + .5, .15, -.4, .25)
            if a % 2 == 0: hektik("marimba", d[(0, 2, 1, 3)[a // 2]] + 12, t, a, .26, .25, .25)
        for a in (2, 6): pauke_leise(hektik, t, a, .14)
    x = load("Percussion/Snare2-rollSN_v1_rr1_Sum")[:int(1.9 * SR)]; hektik.add(hp(x, 200) * np.linspace(0, 1, len(x))[:, None] ** 2, 14, .16, 0, .15)   # Wirbel in die nächste Eins
    return [m.schleife() for m in sp]
WACHS_NAMEN = ("grund", "trommel", "bass", "hektik")

def hoerprobe_wachsen():
    """64 s Uhr: alle 16 s kommt eine Spur dazu (je 1 s eingeblendet), am Ende der Gong."""
    st = wachsen(); n = len(st[0]); x = np.zeros((4 * n + int(3.4 * SR), 2))
    for i, y in enumerate(st):
        for k in range(i, 4):
            z = y.copy()
            if k == i: z[:SR] *= np.linspace(0, 1, SR)[:, None]
            x[k * n:(k + 1) * n] += z
    x[4 * n:4 * n + SR] += st[0][:SR] * np.linspace(1, 0, SR)[:, None] * .3
    g = e.zeit(); x[4 * n:4 * n + len(g)] += g * .9
    return x

def lufs(x):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(r.rsplit("I:", 1)[1].split()[0])

# Name -> (Funktion, Lautheit in LUFS, Schleife?)
ALLE = {"lobby":(lobby, -16, True), "denken":(denken, -19, True), "lobby2":(lobby2, -16, True), "lobby3":(lobby3, -16, True), "denken2":(denken2, -19, True), "denken3":(denken3, -19, True), "finale":(finale, -18, True),
        "nacht":(nacht, -23, True), "urteil":(urteil, -18, False)}
WACHS_LUFS = -17                                                    # alle vier Spuren zusammen; jede Spur bekommt denselben Faktor
def wachs_spuren():
    st = wachsen(); f = 10 ** ((WACHS_LUFS - lufs(sum(st))) / 20); return [y * f for y in st]
if __name__ == "__main__":
    if sys.argv[1:2] == ["hoerprobe-wachsen"]:                       # ZIEL=Designideen/Klang
        x = hoerprobe_wachsen(); x = limit(x * 10 ** ((WACHS_LUFS - lufs(x[:-4 * SR])) / 20)); f = os.path.join(e.OUT, "Hoerprobe-Wachsen.mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "160k", f], input=x.astype(np.float32).tobytes(), check=True)
        print(f, "%.1f s" % (len(x) / SR)); sys.exit()
    if sys.argv[1:2] == ["wachsen"]:
        v = int(VOR * SR)
        for name, x in zip(WACHS_NAMEN, wachs_spuren()):
            x = np.concatenate([x[-v:], x, x[:3 * v]]); f = os.path.join(e.OUT, "musik-w-%s.mp3" % name)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", f], input=x.astype(np.float32).tobytes(), check=True)
            print("%-8s %5.1f s  %6.1f LUFS  Spitze %.2f  %4d KB" % (name, len(x) / SR, lufs(x), np.abs(x).max(), os.path.getsize(f) // 1024))
        sys.exit()
    for name in sys.argv[1:] or ALLE:
        fn, ziel, rund = ALLE[name]; x = fn(); x = x * 10 ** ((ziel - lufs(x)) / 20); v = int(VOR * SR)
        x = limit(np.concatenate([x[-v:], x, x[:3 * v]]) if rund else np.concatenate([np.zeros((v, 2)), x]))
        f = os.path.join(e.OUT, "musik-%s.mp3" % name)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", f], input=x.astype(np.float32).tobytes(), check=True)
        print("%-7s %5.1f s  %6.1f LUFS  Spitze %.2f  %4d KB" % (name, len(x) / SR, lufs(x), np.abs(x).max(), os.path.getsize(f) // 1024))
        if os.environ.get("TON"):
            for k in e._tuned: print(k, " ".join("%s=%.2f" % (n, p) for p, _, n in e._tuned[k]))
