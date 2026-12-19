#!/usr/bin/env python3
"""Spieleabend-Stimme: spricht die Ansagen des Spiels mit Qwen3-TTS auf diesem Mac.

Das Programm verbindet sich selbst mit dem Spiel-Server (kein Router, keine Freigabe nötig),
holt sich dort die Sätze ab, spricht sie mit der gewählten KI-Stimme und schickt das Audio zurück.
Jeder Satz wird auf dem Mac gespeichert und nie zweimal erzeugt.

Start:   App „Spieleabend“ (einmal mit ./App-einrichten.command anlegen): startet die Stimme im Hintergrund und
         öffnet die Host-Seite. Die Host-Seite weckt die Stimme auch selbst, wenn sie fehlt. Log: ~/.spieleabend-stimme/stimme.log
         Ohne App: ./Spieleabend-Stimme.command   (oder: python stimme.py)
Nach 20 Minuten ohne Sätze beendet sich die Stimme aus der App ganz (im Terminal: Modell wird nur freigegeben).
Es läuft immer höchstens eine Stimme. Solange sie arbeitet, schläft der Mac nicht ein.
Probe:   python stimme.py --probe "Ein Satz zum Anhören"   -> legt WAV-Dateien in ~/.spieleabend-stimme/proben/
Einstellungen: ~/.spieleabend-stimme/config.json  {"server": "...", "key": "...", "stimme": "bruder"}
  optional: "modell": "qwen" (Standard) oder "chatterbox", bei Chatterbox "sprache": "ar"/"de", "lebhaft": 0.1 (0–1)
Stimme „bruder“: Qwen3-TTS (deutsch) klont stimmen/bruder.wav. Die Vorlage hat Qwen3 VoiceDesign aus einer Beschreibung
erzeugt (Mann, Ende 20, libanesisch-syrische Wurzeln, deutlicher arabischer Akzent, tief, entspannt wie ein großer Bruder).
Der Akzent steckt in der Vorlage, das Modell spricht Deutsch: darum keine Umschreib-Tricks mehr nötig (nur slang()).
Früher: Chatterbox mit arabischer Einstellung und Stimme „h“ (aussprache() unten), das gab viele Aussprachefehler.
"""
import fcntl, gc, hashlib, io, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, wave

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.expanduser("~/.spieleabend-stimme")
CONFIG = os.path.join(HOME, "config.json")
CACHE = os.path.join(HOME, "cache")
MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-4bit"   # 4 Bit: gleiche Stimme, einzelne Sätze gut 20 % schneller als 8 Bit
CB_MODEL = "mlx-community/chatterbox-multilingual-v3"     # kann Arabisch: Deutsch mit dieser Einstellung klingt nach leichtem Akzent
CACHE_GB = float(os.environ.get("SPIELEABEND_MLX_CACHE_GB", 1))   # MLX darf höchstens so viel freien Grafikspeicher für später festhalten
IDLE = int(os.environ.get("SPIELEABEND_IDLE", 20 * 60))  # so lange ohne Sätze: Modell aus dem Speicher, Mac darf wieder schlafen


LOGFILE = os.environ.get("SPIELEABEND_LOG")   # gesetzt beim Autostart: Ausgaben in eine Datei, die nicht endlos wächst
_out = None


def log(*a):
    global _out
    if LOGFILE:
        if _out is None or _out.tell() > 2_000_000:
            if _out is not None:
                _out.close()
                os.replace(LOGFILE, LOGFILE + ".alt")
            _out = sys.stdout = sys.stderr = open(LOGFILE, "a", encoding="utf-8", buffering=1)
        print(time.strftime("%d.%m. %H:%M:%S"), *a, file=_out, flush=True)
    else:
        print(time.strftime("%H:%M:%S"), *a, flush=True)


def load_config():
    c = {"server": "https://spieleabend-ynoa.onrender.com", "key": "", "stimme": "bruder", "modell": "qwen", "sprache": "ar", "lebhaft": 0.1}
    if os.path.exists(CONFIG):
        with open(CONFIG, encoding="utf-8") as f:
            c.update(json.load(f))
    c["server"] = os.environ.get("SPIELEABEND_SERVER", c["server"]).rstrip("/")
    c["key"] = os.environ.get("VOICE_KEY", c["key"])
    c["stimme"] = os.environ.get("SPIELEABEND_STIMME", c["stimme"])
    return c


# Aussprache für die arabische Spracheinstellung: Die gibt den Akzent, liest deutsche Buchstaben aber eher englisch
# (st = s-t, z = s, j = dsch, w = englisches w, v = w). Darum bekommt die Stimme die Wörter so geschrieben, wie man sie
# deutsch spricht. Gemessen mit einer Lauterkennung (deutsch vs. arabisch eingestellt). Den Akzent (gerolltes r, kurze
# Vokale) lässt das in Ruhe. Namen markiert der Fernseher mit \u2060 (unsichtbar): die bleiben, wie sie sind.
import re as _re
NAME = "\u2060"
FREMD = {"wallah", "yallah", "habibi", "inschallah", "maschallah", "salam", "tamam", "ya", "haram", "schaitan", "oida", "baba",
         "okay", "wow", "bye", "hey", "ups", "sorry", "popcorn", "pokerface", "sherlock", "doc", "handy", "handys", "news"}
SONDER = {"clown": "klaun", "clowns": "klauns", "niveau": "nivo", "familie": "familje", "familien": "familjen", "theorie": "teorie",
          "tja": "tya", "naja": "naya", "chef": "schef", "chefs": "schefs", "team": "tiem", "teams": "tiems"}
J_FREMD = {"job", "jobs", "jeans", "jackpot", "joker", "jury", "journal", "joint", "jet", "jazz", "jogging", "joystick", "jungle"}
V_F = _re.compile(r"^(ver|vor|voll|völl|viel|vier|von|vom|vater|väter|volk|vogel|vögel|vorne?)", _re.I)
VORSILBE = r"(?:ver|vor|auf|ab|an|aus|zu|ent|mit|ein|um|nach|unter|über|weg|zurück|los|bei|dar|fest|hin|her|rum|raus|rein|wieder)"
STAMM = (r"(?:imm|iel|adt|ädt|unde|ein|ark|ärk|eh|and|änd|ell|ill|ück|rach|räch|rech|rich|roch|ring|rung|ieg|aß|ann|uhl|reit|raf|träf|"
         r"tich|ich|ört|ör|ur|ärz|olz|ick|orb|ohl|ätig|ürz|ürm|opp|aun|ür|oß|eig|eu|ock|ott)")
def _wort(w):
    lw = w.lower()
    if lw in FREMD:
        return w
    if lw in SONDER:
        s = SONDER[lw]
        return s[0].upper() + s[1:] if w[0].isupper() else s
    if lw not in J_FREMD:
        w = _re.sub(r"[Jj](?=[aeiouäöü])", lambda m: "Y" if m.group(0) == "J" else "y", w)   # ja, jetzt, Jenseits, Selbstjustiz
    w = _re.sub(r"^([Ss])([tp])(?=[rl]?[aeiouäöüy])", r"\1ch\2", w)                          # Stadt, Stunde, spielen, Sprache
    w = _re.sub(r"(?i)^(" + VORSILBE + r")(s)([tp])", lambda m: m.group(1) + m.group(2) + "ch" + m.group(3), w)   # abstimmen, verstehen
    w = _re.sub(r"(?i)^((?:ge|be))(s)([tp])(?=" + STAMM + ")", lambda m: m.group(1) + m.group(2) + "ch" + m.group(3), w)  # bestimmt, gespielt
    w = _re.sub(r"(?<=[a-zäöü])(s)([tp])(?=" + STAMM + r")", r"\1ch\2", w)                     # Rollenspiel, Abstimmung
    if V_F.match(w) or _re.search(r"(?i)(da|be|zu|her|hin)vor", w):
        w = _re.sub(r"(?i)^v", lambda m: "F" if m.group(0) == "V" else "f", w)               # viel, vor, verteilt
        w = _re.sub(r"(?i)(da|be|zu|her|hin)vor", lambda m: m.group(1) + "for", w)          # davor, bevor
    w = _re.sub(r"[wW](?=[aeiouäöüyrl])", lambda m: "V" if m.group(0) == "W" else "v", w)       # wer = ver (deutsches w), Show bleibt
    w = w.replace("qu", "kv").replace("Qu", "Kv")
    w = _re.sub(r"(?<=[kt])iv(?=$|arbeit|[^aeiouäöüy])", "if", w)                            # Detektiv, Detektivarbeit (Detektive bleibt)
    w = _re.sub(r"(?<=[aeiouäöü])v$", "f", w)                                                # naiv, brav
    w = w.replace("tz", "ts").replace("z", "ts").replace("Z", "Ts")                         # Zeit, jetzt, zusammen
    w = _re.sub(r"(?<=[a-zäöü])ti(?=on|ent|al$|ell)", "tsi", w)                               # Patient, Aktion
    w = _re.sub(r"(?<!p)ph", "f", _re.sub(r"^Th", "T", w))                                    # Katastrophe, Thema
    w = _re.sub(r"(?<!s)([Cc])h(?=eck|ill)", lambda m: "Tsch" if m.group(1) == "C" else "tsch", w)  # checken, chillig
    w = _re.sub(r"(?<=[eiäöüyrnlEI])ch", "hch", w)                                           # ich, nicht, leicht: sonst oft k/sch
    w = _re.sub(r"([Aa])u", r"\1uw", w)                                                      # Augen, auf: sonst oft „Ogen“ (erst nach w→v)
    w = w.replace("ß", "ss")
    w = _re.sub(r"(?<=[aeiouäöüylr])g(?=t?$)", "k", w)                                       # Sieg, weg, fragt, wichtig (österreichisch -ik)
    return w
# Ziffern liest die arabische Einstellung arabisch („Bot 1“): darum vorher als deutsche Zahlwörter ausschreiben.
_EINER = ["null", "eins", "zwei", "drei", "vier", "fünf", "seks", "sieben", "acht", "neun", "zehn", "elf", "zwölf",
          "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"]
_ZEHNER = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"]
def zahlwort(n):
    if n < 20: return _EINER[n]
    if n < 100:
        e = n % 10
        return ((("ein" if e == 1 else _EINER[e]) + "und") if e else "") + _ZEHNER[n // 10]
    if n < 1000:
        h, r = divmod(n, 100)
        return ("" if h == 1 else _EINER[h]) + "hundert" + (zahlwort(r) if r else "")
    t, r = divmod(n, 1000)
    return ("" if t == 1 else zahlwort(t)) + "tausend" + (zahlwort(r) if r else "")
def _zahlen(t):
    t = _re.sub(r"(?<=[^\W\d_])(?=\d)|(?<=\d)(?=[^\W\d_])", " ", t)                          # Bot1 -> Bot 1, 2te -> 2 te
    t = _re.sub(r"(\d+),(\d+)", lambda m: m.group(1) + " komma " + " ".join(_EINER[int(c)] for c in m.group(2)), t)
    t = t.replace("%", " Prozent")
    def z(m):
        s = m.group(0)
        if len(s) > 6 or (len(s) > 1 and s[0] == "0"):                                      # 007, Telefonnummern: Ziffer für Ziffer
            return " ".join(_EINER[int(c)] for c in s)
        return zahlwort(int(s))
    return _re.sub(r"\d+", z, t)
def aussprache(text):
    out, name = [], False
    for teil in _re.split("(" + NAME + ")", text):
        if teil == NAME:
            name = not name
        elif name:   # Namen bleiben, nur Zahlen darin werden deutsch (Bot 1 -> Bot eins)
            out.append(_re.sub(r"\d+", lambda m: " ".join(_wort(w) for w in _zahlen(m.group(0)).split()), _zahlen_trenn(teil)))
        else:
            out.append(_re.sub(r"[A-Za-zÄÖÜäöüß]+", lambda m: _wort(m.group(0)), _zahlen(teil)))
    return "".join(out)
def _zahlen_trenn(t):
    return _re.sub(r"(?<=[^\W\d_])(?=\d)|(?<=\d)(?=[^\W\d_])", " ", t)


# Slang für das deutsche Modell: Wörter, die es nach deutscher Schreibung falsch läse (y = ü, ç/ş fehlen).
SLANG = [(r"\b([Yy])allah\b", lambda m: "Jalla" if m.group(1) == "Y" else "jalla"), (r"\b([Yy])a salam\b", lambda m: ("J" if m.group(1) == "Y" else "j") + "a salam"),
         (r"\b([Yy])ani\b", lambda m: ("J" if m.group(1) == "Y" else "j") + "ani"), (r"[Çç]üş", lambda m: "Tschüsch" if m.group(0)[0] == "Ç" else "tschüsch"),
         (r"\b([Hh])abibi\b", lambda m: m.group(1) + "abiebi"), (r"\bcringe\b", lambda m: "krinsch"), (r"\bCringe\b", lambda m: "Krinsch"),
         (r"\b([Hh])aqq\b", lambda m: m.group(1) + "akk"), (r"\bMujahid\b", lambda m: "Mudschahid"), (r"\b([Bb])ro\b", lambda m: m.group(1) + "roh"),
         (r"\b([Cc])ashout\b", lambda m: ("K" if m.group(1) == "C" else "k") + "äschaut"),
         (r"\bsafe\b", lambda m: "seif"), (r"\bSafe\b", lambda m: "Seif"), (r"\b([Ss])heesh\b", lambda m: ("Sch" if m.group(1) == "S" else "sch") + "iesch")]
def slang(text):
    for pat, f in SLANG:
        text = _re.sub(pat, f, text)
    return text


class Sprecher:
    def __init__(self, cfg):
        stimme = cfg["stimme"]
        self.cb = cfg.get("modell", "chatterbox") != "qwen"
        self.lang, self.ex = str(cfg.get("sprache", "ar")), float(cfg.get("lebhaft", 0.1))
        self.conds = None
        ref = os.path.join(HERE, "stimmen", stimme)
        if not os.path.exists(ref + ".wav"):
            sys.exit(f"Stimme „{stimme}“ gibt es nicht (Ordner stimme/stimmen/).")
        with open(ref + ".txt", encoding="utf-8") as f:
            self.ref_text = f.read().strip()
        self.ref_wav = ref + ".wav"
        # „ende3“: leise Wortenden bleiben, sanftes Ausblenden (der Host hängt dem Schlusssatz ein „…“ an,
        # damit er ausklingt). Ändert die Kennung, damit alte Aufnahmen neu erzeugt werden.
        self.tag = hashlib.sha1((MODEL + "|" + stimme + "|" + self.ref_text + "|ende3|q3").encode()).hexdigest()[:10]   # q3: erste Bruder-Vorlage, slang()
        if self.cb:   # eigene Kennung: der Host merkt den Wechsel, alte Aufnahmen werden nicht verwendet
            self.tag = hashlib.sha1(f"{CB_MODEL}|{stimme}|{self.lang}|{self.ex}|cb5".encode()).hexdigest()[:10]   # cb5: Aussprache-Regeln, Zahlen deutsch, auw/hch
        self.stimme, self.model, self.awake, self.used = stimme, None, None, time.time()
        import numpy as np
        self.np = np

    def load(self):
        """Modell erst laden, wenn es gebraucht wird (dauert ein paar Sekunden)."""
        if self.model is not None:
            return
        log(f"Lade {'Chatterbox' if self.cb else 'Qwen3-TTS'} mit Stimme „{self.stimme}“ …")
        from mlx_audio.tts.utils import load_model
        try:
            import mlx.core as mx
            mx.set_cache_limit(int(CACHE_GB * 1024 ** 3))
        except Exception:
            pass
        self.model = load_model(CB_MODEL if self.cb else MODEL)
        if self.cb:   # Referenzstimme nur einmal auswerten, nicht bei jedem Satz
            self.conds = self.model.prepare_conditionals(self.ref_wav, 24000, exaggeration=self.ex)
        self.wav("Los geht's!")   # Aufwärmen
        log("Stimme bereit.")

    def touch(self):
        """Es wird gespielt: Mac wach halten (macOS-eigenes caffeinate, endet spätestens mit diesem Programm)."""
        self.used = time.time()
        if self.awake is None or self.awake.poll() is not None:
            try:
                self.awake = subprocess.Popen(["caffeinate", "-i", "-w", str(os.getpid())])
            except OSError:
                self.awake = None

    def rest(self, app=False):
        """Lange nichts zu tun: Modell freigeben und den Mac wieder schlafen lassen (aus der App: ganz beenden)."""
        if time.time() - self.used < IDLE:
            return
        if app:
            log(f"💤 Seit {IDLE // 60} Minuten keine Host-Seite offen und keine Sätze – Stimme beendet sich.")
            sys.exit(0)
        if self.awake is not None:
            self.awake.terminate(); self.awake = None
        if self.model is not None:
            self.model = self.conds = None
            gc.collect()
            try:
                import mlx.core as mx
                mx.clear_cache()
            except Exception:
                pass
            log("💤 Länger nichts zu tun – Modell aus dem Speicher genommen. Es lädt sich beim nächsten Satz von selbst.")

    def _pack(self, a, sr):
        np = self.np
        a = np.array(a, dtype=np.float32).reshape(-1)
        # Stille am Anfang/Ende kürzen (etwas Luft lassen, damit leise Wortenden wie s, t, ch bleiben), Lautstärke angleichen
        peak = float(np.max(np.abs(a))) if len(a) else 0
        loud = np.where(np.abs(a) > max(0.006, peak * 0.03))[0]
        if len(loud):
            a = a[max(0, loud[0] - int(0.06 * sr)): min(len(a), loud[-1] + int(0.2 * sr))]
        # sanft aus- und einblenden: kein Knacken, falls die Stimme doch mitten im Laut aufhört
        fo, fi = min(len(a), int(0.04 * sr)), min(len(a), int(0.005 * sr))
        if fo: a[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
        if fi: a[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)
        if peak > 0:
            a = a * (0.89 / peak)
        buf = io.BytesIO()
        w = wave.open(buf, "wb")
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())
        w.close()
        return buf.getvalue()

    @staticmethod
    def _max_tokens(texts):
        # Grenze gegen „Weiterplappern“: gut 12 Töne pro Sekunde, großzügig nach Textlänge
        return int(60 + max(len(t) for t in texts) * 2.2)

    def wav(self, text):
        text = aussprache(text) if self.cb and self.lang == "ar" else slang(text)   # nur für die Stimme, angezeigt wird das Original
        text = text.replace(NAME, "")
        if self.cb:
            # Chatterbox erzeugt 25 Töne pro Sekunde: Grenze großzügig nach Textlänge (gegen Weiterplappern)
            rs = list(self.model.generate(text=text, conds=self.conds, exaggeration=self.ex, lang_code=self.lang,
                                          max_new_tokens=int(100 + len(text) * 4), verbose=False))
            a, sr = self.np.concatenate([self.np.array(r.audio, dtype=self.np.float32).reshape(-1) for r in rs]), rs[0].sample_rate
        else:
            a, sr = self._qwen(text)
        self._free()
        return self._pack(a, sr)

    def _qwen(self, text):
        rs = list(self.model.generate(text=text, ref_audio=self.ref_wav, ref_text=self.ref_text,
                                      lang_code="german", max_tokens=self._max_tokens([text])))
        return self.np.concatenate([self.np.array(r.audio, dtype=self.np.float32).reshape(-1) for r in rs]), rs[0].sample_rate

    def _free(self):
        """Zwischenspeicher von MLX nach jedem Satz/Stapel an macOS zurückgeben."""
        try:
            import mlx.core as mx
            mx.clear_cache()
        except Exception:
            pass

    def wavs(self, texts):
        """Mehrere Sätze in einem Durchgang (schneller als einzeln)."""
        if len(texts) == 1 or self.cb:   # Chatterbox kann keine Stapel: der Reihe nach
            return [self.wav(t) for t in texts]
        texts = [slang(t).replace(NAME, "") for t in texts]
        out = [None] * len(texts)
        for r in self.model.batch_generate(texts=texts, ref_audio=self.ref_wav, ref_text=self.ref_text,
                                           lang_code="german", max_tokens=self._max_tokens(texts)):
            out[r.sequence_idx] = self._pack(r.audio, r.sample_rate)
        self._free()
        return [o if o is not None else self.wav(t) for o, t in zip(out, texts)]

    def _file(self, text):
        return os.path.join(CACHE, hashlib.sha1((self.tag + "|" + text).encode()).hexdigest() + ".wav")

    def get(self, texts):
        """Liefert [(wav, aus_speicher)] – Gespeichertes sofort, der Rest wird (gemeinsam) erzeugt und gespeichert."""
        os.makedirs(CACHE, exist_ok=True)
        res, todo = [None] * len(texts), []
        for i, t in enumerate(texts):
            f = self._file(t)
            if os.path.exists(f):
                with open(f, "rb") as h:
                    res[i] = (h.read(), True)
            else:
                todo.append(i)
        if todo:
            self.load()
            for i, data in zip(todo, self.wavs([texts[i] for i in todo])):
                f = self._file(texts[i])
                with open(f + ".tmp", "wb") as h:
                    h.write(data)
                os.replace(f + ".tmp", f)
                res[i] = (data, False)
        return res


def call(url, data=None, ctype=None, timeout=40, headers=False):
    req = urllib.request.Request(url, data=data, method="POST" if data is not None else "GET")
    if ctype:
        req.add_header("Content-Type", ctype)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return (r.status, r.read(), r.headers) if headers else (r.status, r.read())


def deliver(url, data):
    """Fertigen Satz abliefern. Die Leitung reißt ab und zu kurz ab: dann gleich nochmal versuchen."""
    for i in range(4):
        try:
            return call(url, data, "audio/wav", timeout=60)
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError):
            if i == 3:
                raise
            time.sleep(0.5 * (i + 1))


def run(cfg, app=False):
    if not cfg["key"]:
        sys.exit(f"Kein Schlüssel eingetragen ({CONFIG}).")
    # nur eine Stimme gleichzeitig (App, Host-Seite und Terminal können sie alle starten)
    global _lock
    os.makedirs(HOME, exist_ok=True)
    _lock = open(os.path.join(HOME, "stimme.lock"), "w")
    try:
        fcntl.flock(_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        if not app:
            print("Die Stimme läuft schon im Hintergrund.", flush=True)
        sys.exit(3)
    sp = Sprecher(cfg)
    if app:   # gleich wird gespielt: Modell schon laden, Mac wach halten
        sp.touch()
        sp.load()
    # v: Server merkt, wenn die Stimme wechselt. w: dieses Programm (der Server gibt Verlorenes so neu aus)
    q = "key=" + urllib.parse.quote(cfg["key"]) + "&v=" + sp.tag + "&w=" + os.urandom(4).hex()
    base = cfg["server"]
    log(f"Verbinde mit {base} …")
    connected, pause = False, 2
    while True:
        sp.rest(app)
        try:
            status, body, head = call(f"{base}/voice/next?{q}&n=4", timeout=45, headers=True)
            if app and head.get("X-Host") == "1":   # Host-Seite ist offen: weiter bereit bleiben
                sp.touch()
            if not connected:
                log("✅ Verbunden! Die Host-Seite spricht jetzt mit dieser Stimme.")
                connected, pause = True, 2
            if status == 204 or not body:
                continue
            jobs = json.loads(body)["jobs"]
            sp.touch()
            t0 = time.time()
            try:
                results = sp.get([j["text"] for j in jobs])
            except Exception as e:  # ging schief: Server Bescheid geben, weiter mit den nächsten
                log("⚠️  Fehler beim Sprechen:", e)
                for j in jobs:
                    call(f"{base}/voice/fail?{q}&id={j['id']}", str(e).encode()[:300], "text/plain")
                continue
            took = time.time() - t0
            for j, (data, hit) in zip(jobs, results):
                deliver(f"{base}/voice/done?{q}&id={j['id']}", data)
                log(("💾 " if hit else "🎙  ") + j["text"][:70])
            if not all(hit for _, hit in results):
                log(f"   ({len(jobs)} Satz/Sätze in {took:.1f}s)")
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:200]
            if e.code == 403:
                log("❌ Server lehnt ab:", msg or "falscher Schlüssel", "– bei Render VOICE_KEY prüfen. Neuer Versuch in 30 s.")
                time.sleep(30)
            elif e.code == 404:
                if connected or pause == 2:
                    log("❌ Auf dem Server läuft noch eine alte Spiel-Version ohne Mac-Stimme. Ich warte und versuche es weiter …")
                time.sleep(30)
                pause = 3
            else:
                log(f"Server antwortet {e.code}, neuer Versuch …")
                time.sleep(pause)
            connected = False
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            if connected:
                log("Verbindung weg, neuer Versuch …", getattr(e, "reason", e))
            connected = False
            time.sleep(pause)
            pause = min(pause * 2, 20)


def probe(cfg, texts):
    os.makedirs(os.path.join(HOME, "proben"), exist_ok=True)
    sp = Sprecher(cfg)
    sp.load()
    for i, t in enumerate(texts):
        t0 = time.time()
        data = sp.wav(t)
        f = os.path.join(HOME, "proben", f"{cfg['stimme']}_{i + 1}.wav")
        with open(f, "wb") as h:
            h.write(data)
        log(f"{f}  ({time.time() - t0:.1f}s)")


if __name__ == "__main__":
    cfg = load_config()
    try:
        if len(sys.argv) > 1 and sys.argv[1] == "--probe":
            probe(cfg, sys.argv[2:] or ["Guten Morgen, ihr Schlafmützen! Heute Nacht hat es leider Bea erwischt. Und Bea war … Mafia!"])
        else:
            run(cfg, app="--app" in sys.argv[1:])
    except KeyboardInterrupt:
        log("Stimme beendet. Bis zum nächsten Spieleabend!")
