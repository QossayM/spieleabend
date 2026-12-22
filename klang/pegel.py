"""Misst die Lautheit aller Klänge in public/sfx (und auf Wunsch der Stimmen in public/pack) mit ffmpeg ebur128.

Aufruf: python3 klang/pegel.py [--pack] [--json] [--alle]   braucht nur ffmpeg, kein numpy.
Effekte und Erzähler-Geräusche: lauteste 400 ms (Momentan-Lautheit, wie `loud` in effekte.py).
Musik: integrierte Lautheit (wie `lufs` in musik.py). Ziele stehen in ALLE von effekte.py/musik.py,
sie werden ohne Import (also ohne numpy) aus dem Quelltext gelesen. Gehört: der Wert im Spiel =
Datei + Abspiel-Pegel (klang.js 0,9; Musik 0,35; Erzähler-Geräusche SFX_VOL in host.html).
Ohne --alle zeigt die Tabelle nur Klänge mit mehr als TOL LU Abweichung (dazu je Gruppe Mittel und Streuung).
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SFX = os.path.join(HERE, "..", "public", "sfx")
PACK = os.path.join(HERE, "..", "public", "pack")
TOL = 2.0
HOST = os.path.join(HERE, "..", "public", "host.html")
# Erzähler-Geräusche sind CC0-Aufnahmen ohne Quelltext. Ihr Ziel gilt im Spiel (Datei + SFX_VOL/SFX_DB in host.html),
# gemessen an der Pack-Stimme (lauteste 400 ms, Mittel etwa -15): Trommelwirbel so laut wie sie, Schuss knapp darunter
# (Knall wirkt lauter, als er misst), Vögel und Ticken leise darunter.
ERZ = {"schuss": -21, "schuss2": -21, "trommel": -15, "voegel": -22, "voegel2": -22, "tick": -28, "tack": -28}

def _js(name, txt):
    m = re.search(r"\b" + name + r" = (\{[^}]*\})", txt)
    return json.loads(re.sub(r"([{,]\s*)(\w+):", r'\1"\2":', m.group(1))) if m else {}

def abspiel():
    """Datei -> Abspiel-Pegel in dB für die Erzähler-Geräusche, wie sfx() in host.html sie spielt."""
    import math
    txt = open(HOST, encoding="utf-8").read(); arten, vol, db = _js("SFX", txt), _js("SFX_VOL", txt), _js("SFX_DB", txt)
    return {f: 20 * math.log10(vol.get(k, .7)) + db.get(f, 0) for k, fs in arten.items() for f in fs}

class _Leer(dict):
    """Jeder unbekannte Name (Klangfunktion) wird None: so lassen sich die ALLE-Zeilen ohne numpy ausführen."""
    def __missing__(s, k):
        import builtins; return getattr(builtins, k, None)

def _alle(datei):
    src = open(os.path.join(HERE, datei), encoding="utf-8").read(); ns = _Leer(); g = {"globals": lambda: _Leer()}   # globals() steht in einer Comprehension, landet also im globalen Raum
    for m in re.finditer(r"^ALLE\b.*?(?=^\S)", src, re.M | re.S): exec(m.group(0), g, ns)
    return ns["ALLE"]

def ziele():
    """Name -> (Gruppe, Ziel) aus ALLE in effekte.py/musik.py, dazu die Erzähler-Geräusche."""
    out = {k: ("effekt", v[1]) for k, v in _alle("effekte.py").items()}
    out.update({"musik-" + k: ("musik", v[1]) for k, v in _alle("musik.py").items()})
    # Mitwachsende Spuren (musik.py wachsen): zusammen WACHS_LUFS = -17, einzeln so, wie sie dabei herauskommen
    out.update({"musik-w-grund": ("musik", -21.5), "musik-w-trommel": ("musik", -34.6), "musik-w-bass": ("musik", -20.7), "musik-w-hektik": ("musik", -23.7)})
    out.update({k: ("erzaehler", z) for k, z in ERZ.items()})
    return out

def miss(f):
    """(Momentan-Maximum, integriert, Spitze dBTP) einer Datei."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f, "-af", "apad=pad_dur=0.5,ebur128=peak=true", "-f", "null", "-"], capture_output=True).stderr.decode()
    ms = [float(x) for x in re.findall(r"M:\s*(-?[\d.]+)", r)]
    summ = r.rsplit("Summary:", 1)[-1]
    i = float(re.search(r"I:\s*(-?[\d.]+)", summ).group(1)); p = float(re.search(r"Peak:\s*(-?[\d.inf]+)", summ).group(1))
    return max(ms) if ms else -70.0, i, p

def messen(pack=False):
    z = ziele(); dateien = sorted(f[:-4] for f in os.listdir(SFX) if f.endswith(".mp3"))
    with ThreadPoolExecutor(8) as ex: werte = dict(zip(dateien, ex.map(lambda n: miss(os.path.join(SFX, n + ".mp3")), dateien)))
    zeilen = []; ab_db = abspiel()
    for n in dateien:
        g, ziel = z.get(n) or z.get(re.sub(r"-(sch|leo|act|slf|bluff|who|spy|stn|wb|mafia)$", "", n)) or ("?", None)
        mom, integ, spitze = werte[n]; ist = integ if g == "musik" else mom
        if g == "erzaehler": ist += ab_db.get(n, 0); spitze += ab_db.get(n, 0)   # so laut wie im Spiel
        zeilen.append({"name": n, "gruppe": g, "ist": round(ist, 1), "ziel": ziel, "ab": None if ziel is None else round(ist - ziel, 1), "spitze": round(spitze, 1)})
    if pack and os.path.isdir(PACK):
        stimmen = sorted(f for f in os.listdir(PACK) if f.endswith(".mp3"))
        with ThreadPoolExecutor(8) as ex: pw = list(ex.map(lambda f: miss(os.path.join(PACK, f)), stimmen))
        for f, (mom, integ, spitze) in zip(stimmen, pw):
            zeilen.append({"name": "pack/" + f[:-4], "gruppe": "stimme", "ist": round(integ, 1), "ziel": None, "ab": None, "spitze": round(spitze, 1)})
    return zeilen

def mittel(xs): return sum(xs) / len(xs) if xs else 0

if __name__ == "__main__":
    zeilen = messen("--pack" in sys.argv)
    if "--json" in sys.argv: print(json.dumps(zeilen, ensure_ascii=False)); sys.exit()
    alle = "--alle" in sys.argv
    print("%-16s %-9s %6s %6s %6s %6s" % ("Klang", "Gruppe", "Ist", "Ziel", "Abw.", "Spitze"))
    for r in zeilen:
        aus = r["ab"] is not None and abs(r["ab"]) > TOL
        if alle or aus or r["ziel"] is None and r["gruppe"] != "stimme":
            print("%-16s %-9s %6.1f %6s %6s %6.1f%s" % (r["name"], r["gruppe"], r["ist"], "" if r["ziel"] is None else r["ziel"], "" if r["ab"] is None else "%+.1f" % r["ab"], r["spitze"], "  <--" if aus else ""))
    print()
    for g in ("effekt", "musik", "erzaehler", "stimme"):
        rs = [r for r in zeilen if r["gruppe"] == g]
        if not rs: continue
        ab = [r["ab"] for r in rs if r["ab"] is not None]; ist = [r["ist"] for r in rs]
        print("%-9s %3d Klänge  Ist %5.1f bis %5.1f (Mittel %5.1f)%s  Spitze max %5.1f" % (g, len(rs), min(ist), max(ist), mittel(ist),
              "  Abw. Mittel %+.1f, max %+.1f / %+.1f, %d über ±%g" % (mittel(ab), min(ab), max(ab), sum(abs(a) > TOL for a in ab), TOL) if ab else "", max(r["spitze"] for r in rs)))
