"""Graba las frases del juego con voz argentina y arma variantes de mujer y de hombre.
Usa el modelo abierto es_AR-daniela-high (entrenado con OpenSLR 61, CC BY-SA 4.0) y WORLD para cambiar el timbre.
Para usar grabaciones propias, reemplazá el archivo en web/voces/f o web/voces/m: el nombre es el de la frase.
Uso: python3 herramientas/voces.py CARPETA_DEL_MODELO frases.json web/voces"""
import sys, json, os, subprocess, numpy as np, pyworld as pw, zlib
MO, FR, SA = sys.argv[1:4]; F = json.load(open(FR)); SR = 22050
from piper import PiperVoice, SynthesisConfig
voz = PiperVoice.load(f'{MO}/es_AR-daniela-high.onnx', config_path=f'{MO}/es_AR-daniela-high.onnx.json')
def lee(t, vel): return np.concatenate([c.audio_float_array for c in voz.synthesize(t, SynthesisConfig(length_scale=1/vel, noise_scale=.75, noise_w_scale=.9))]).astype(np.float64)
# nombre: tono, timbre (menos de 1 es una garganta más larga), velocidad, temblor
VOCES = dict(f=[(1, 1, 1, 0), (1.10, 1.05, 1.06, 0), (.90, .96, .90, .018), (.95, .98, 1.02, 0)], m=[(.55, .85, 1, 0), (.49, .815, .97, 0), (.62, .885, 1.08, 0), (.56, .84, .88, .02)])
GRITA = {0, 1, 2, 6, 8, 10, 15, 18, 21, 28, 29, 30, 31}
def cambia(x, tono, timbre, temblor, grita):
    f0, t = pw.harvest(x, SR, f0_floor=70, f0_ceil=520); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR); v = f0 > 0
    if v.any():
        m = np.exp(np.log(f0[v]).mean()); g = 1.32 if grita else 1.12; f0[v] = m*(f0[v]/m)**g*tono*(1.07 if grita else 1); f0[v] *= 1+temblor*np.sin(2*np.pi*5.6*t[v])+.006*np.interp(t[v], np.arange(0, t[-1]+1, .06), np.random.default_rng(3).normal(size=len(np.arange(0, t[-1]+1, .06))))
    n = sp.shape[1]; k = np.arange(n)/timbre; sp2 = np.array([np.exp(np.interp(k, np.arange(n), np.log(r+1e-16))) for r in sp]); ap2 = np.array([np.interp(k, np.arange(n), r) for r in ap])
    return pw.synthesize(f0, sp2.copy(order='C'), np.clip(ap2, 0, 1).copy(order='C'), SR)
for h, q in F.items():
    for g in 'fm':
        d = f'{SA}/{g}/{h}.mp3'
        if os.path.exists(d): continue
        os.makedirs(f'{SA}/{g}', exist_ok=True); gr = q['k'] in GRITA; z = zlib.crc32((h+g).encode()); L = VOCES[g]; tono, timbre, vel, tem = L[z % len(L)]
        x = np.ascontiguousarray(lee(q['f'], vel*(1.1 if gr else 1.)))
        if g == 'm' or tono != 1 or gr: x = cambia(x, tono, timbre, tem, gr)
        x /= np.abs(x).max()+1e-9
        if gr: x = np.tanh(x*2.2)/np.tanh(2.2)
        x = x/np.sqrt((x**2).mean())*.13; x = np.tanh(x*1.05)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=4:release=60,alimiter=limit=.9', '-c:a', 'libmp3lame', '-b:a', '40k', d], input=x.astype('<f4').tobytes(), check=True)
