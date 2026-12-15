#!/usr/bin/env python3
"""Nimmt das Aufnahme-Paket public/pack/ mit der Mac-Stimme auf (feste Erzählersätze ohne Namen).

Erst sammeln, dann aufnehmen:
    node stimme/paket.js /tmp/paket.json
    ~/.spieleabend-stimme/bin/python stimme/paket.py /tmp/paket.json
Kann abgebrochen und neu gestartet werden: Fertiges wird übersprungen (gemerkt in ~/.spieleabend-stimme/paket-<kennung>.txt).
Am Ende werden alte Aufnahmen, die nicht mehr gebraucht werden, gelöscht und public/pack/index.json neu geschrieben.
"""
import json, os, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import stimme  # noqa: E402

PACK = os.path.join(HERE, "..", "public", "pack")


def plausibel(data, text):
    """Grobe Prüfung gegen Weiterplappern oder abgebrochene Sätze: Dauer passend zur Textlänge?"""
    sek = (len(data) - 44) / 2 / 24000
    return 0.03 * len(text) <= sek <= 0.16 * len(text) + 1.5, sek


def mp3(data, ziel):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "wav", "-i", "pipe:0", "-ac", "1", "-codec:a", "libmp3lame", "-q:a", "6", ziel + ".tmp.mp3"],
                   input=data, check=True)
    os.replace(ziel + ".tmp.mp3", ziel)


def main():
    items = json.load(open(sys.argv[1], encoding="utf-8"))
    sp = stimme.Sprecher(stimme.load_config())
    merk = os.path.join(stimme.HOME, f"paket-{sp.tag}.txt")
    fertig = set(open(merk).read().split()) if os.path.exists(merk) else set()
    offen = [x for x in items if x["id"] not in fertig or not os.path.exists(os.path.join(PACK, x["id"] + ".mp3"))]
    stimme.log(f"{len(items)} Stücke, davon {len(offen)} noch aufzunehmen (Stimme {sp.tag}).")
    if offen:
        sp.load()
    os.makedirs(PACK, exist_ok=True)
    t0 = time.time()
    with open(merk, "a") as m:
        for i, x in enumerate(offen):
            for versuch in range(3):
                data = sp.wav(x["t"])
                ok, sek = plausibel(data, x["t"])
                if ok:
                    break
                stimme.log(f"   nochmal ({sek:.1f}s für {len(x['t'])} Zeichen): {x['t'][:60]}")
            mp3(data, os.path.join(PACK, x["id"] + ".mp3"))
            m.write(x["id"] + "\n"); m.flush()
            rest = (time.time() - t0) / (i + 1) * (len(offen) - i - 1)
            stimme.log(f"[{i + 1}/{len(offen)}] {sek:.1f}s  (noch ~{rest / 60:.0f} min)  {x['t'][:70]}")
    ids = sorted({x["id"] for x in items})
    weg = [f for f in os.listdir(PACK) if f.endswith(".mp3") and f[:-4] not in ids]
    for f in weg:
        os.remove(os.path.join(PACK, f))
    with open(os.path.join(PACK, "index.json"), "w") as h:
        json.dump(ids, h)
    with open(os.path.join(PACK, "stimme.json"), "w") as h:   # der Host nimmt das Paket nur, wenn der Mac genau so spricht
        json.dump({"tag": sp.tag}, h)
    stimme.log(f"Fertig: {len(ids)} Aufnahmen, {len(weg)} alte gelöscht, index.json geschrieben.")


if __name__ == "__main__":
    main()
