"""Mete en el juego las grabaciones del grabador: recorta silencios, empareja el volumen y las achica.
Uso: python3 herramientas/meter_voces.py CARPETA_DEL_ZIP frases.json web/voces [sufijo]
Las carpetas quedan como f y m, o f2 y m2 si el sufijo es 2. Con el sufijo x entran las frases que se graban una sola vez."""
import sys, json, os, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
DE, FR, A = sys.argv[1:4]; SU = sys.argv[4] if len(sys.argv) > 4 else ''; F = json.load(open(FR)); SR = 24000
GRITA = {0, 1, 2, 6, 8, 10, 15, 18, 21, 28, 29, 30, 31}
def una(t):
    g, h = t; o = f'{DE}/{g}/{h}.mp3'
    if not os.path.exists(o): return h, g, 'falta'
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', o, '-af', 'highpass=f=85', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(np.float64)
    b = SR//50; n = len(x)//b; e = np.sqrt((x[:n*b].reshape(n, b)**2).mean(1)); on = np.where(e > max(e.max()*.03, 2e-4))[0]; i, j = max(0, on[0]*b-b), min(len(x), (on[-1]+4)*b); x = x[i:j].copy()
    # Se mide solo donde hay voz. Los gritos quedan un poco más fuertes que la charla.
    e = e[on[0]:on[-1]+1]; v = np.sqrt((e[e > e.max()*.12]**2).mean()); x *= (.17 if F[h]['k'] in GRITA else .125)/v; x = np.where(np.abs(x) > .6, np.sign(x)*(.6+.36*np.tanh((np.abs(x)-.6)/.36)), x)
    k = SR//200; x[:k] *= np.linspace(0, 1, k); x[-4*k:] *= np.linspace(1, 0, 4*k); d = f'{A}/x' if SU == 'x' else f'{A}/{g}{SU}'; os.makedirs(d, exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', f'{d}/{h}.mp3'], input=x.astype('<f4').tobytes(), check=True); return h, g, ''
# Las frases que se graban una sola vez van juntas a x, y grabadas.js dice de quién es cada voz.
if SU == 'x':
    with ThreadPoolExecutor(8) as p: R = list(p.map(una, [(q['g'], h) for h, q in F.items()]))
    V = {h: g for h, g, e in R if not e}; open(f'{A}/../grabadas.js', 'w').write('// Lo arma herramientas/meter_voces.py: qué frases de frases.js ya tienen grabación y con qué voz.\nexport const GRABADAS = ' + json.dumps(dict(sorted(V.items())), separators=(',', ':')) + ';\n'); print(len(V), 'nuevas,', len(F)-len(V), 'faltan'); sys.exit()
with ThreadPoolExecutor(8) as p: R = list(p.map(una, [(g, h) for h in F for g in 'fm']))
print(sum(not r[2] for r in R), 'voces,', sum(bool(r[2]) for r in R), 'faltan')
