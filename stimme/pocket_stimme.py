#!/usr/bin/env python3
"""Stimmdatei für den Browser-Erzähler (public/pocket/voice_h.f32) aus einer Aufnahme der Mac-Stimme berechnen.

Rezept wie im Browser erwartet: Aufnahme (24 kHz mono) -> mimi_encoder (Pocket TTS, deutsch) -> Startframe davor -> float32 roh.
Braucht onnxruntime, numpy, scipy, soundfile und aus https://huggingface.co/KevinAHM/pocket-tts-onnx (onnx/german/)
die Dateien mimi_encoder.onnx und bos_before_voice.npy in einem Ordner.
    python stimme/pocket_stimme.py ORDNER stimme/pocket-referenz.wav public/pocket/voice_h.f32
Danach in public/pocket/pocket.js die Kennung ?v= bei voice_h.f32 ändern (Browser speichern die Datei sonst einen Tag).
pocket-referenz.wav: gut 12 s der Mac-Stimme (Chatterbox, h, arabische Einstellung), erzeugt mit stimme.Sprecher.wav().
"""
import sys
import numpy as np, onnxruntime as ort, soundfile as sf, scipy.signal

ordner, wav, ziel = sys.argv[1:4]
a, sr = sf.read(wav, dtype="float32")
if a.ndim > 1:
    a = a.mean(axis=1)
if sr != 24000:
    g = np.gcd(sr, 24000)
    a = scipy.signal.resample_poly(a, 24000 // g, sr // g).astype(np.float32)
e = ort.InferenceSession(ordner + "/mimi_encoder.onnx").run(None, {"audio": a.reshape(1, 1, -1)})[0].reshape(-1, 1024)
bos = np.load(ordner + "/bos_before_voice.npy").astype(np.float32).reshape(-1, 1024)
np.concatenate([bos, e]).astype("<f4").tofile(ziel)
print(f"{ziel}: {len(e) + len(bos)} Frames aus {len(a) / 24000:.1f} s")
