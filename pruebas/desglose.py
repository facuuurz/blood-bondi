"""Cuánto gasta cada parte, pasada por pasada: escena, sombras, oclusión, espejo y reflejo. No dibuja: solo cuenta.
Uso: python3 pruebas/desglose.py [--calidad alta] [--solo corrientes_lluvia,cabina_lluvia]"""
import sys, subprocess, re, json, functools, http.server, threading, os
from playwright.sync_api import sync_playwright
src = open(os.path.join(os.path.dirname(__file__), 'capturas.py')).read(); ns = {}
for n in ('INI', 'LLEGAR'): ns[n] = re.search(n+r" = '''(.*?)'''", src, re.S).group(1)
exec(re.search(r'ESC = \{.*?\n\}\nMAS = \{.*?\n\}', src, re.S).group(0), ns); exec(re.search(r'ARGS = .*', src).group(0), ns); arg = lambda k, d: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
cal, solo, web = arg('--calidad', 'alta'), arg('--solo', 'corrientes_lluvia,cabina_lluvia,paseo_colon'), arg('--web', os.path.join(os.path.dirname(__file__), '../web'))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip'}
    def log_message(self, *x): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=os.path.abspath(web))); threading.Thread(target=s.serve_forever, daemon=True).start()
JS = '''() => { const M = BONDI.mot(), r = M.r, T = {}, clase = new Map(), pon = (o, n) => o?.traverse?.(x => clase.set(x, n)); pon(M.esc, 'otros'); pon(M.mapa, 'mapa fijo'); pon(M.bus, 'colectivo'); if (M.ciudad) pon(M.ciudad.g, 'ciudad de afuera');
  for (const R of M.rodales) for (const l of R.niv) for (const m of [...l, l.sombra, ...(R.ls?.m ?? [])].filter(Boolean)) clase.set(m, l.hojas ? 'árboles' : 'mobiliario'); for (const t of M.autos) { for (const k of t) for (const q of k.m) clase.set(q.m ?? q, 'autos'); for (const m of t.sombra?.m ?? [t.sombra]) if (m) clase.set(m, 'autos'); } M.esc.traverse(o => { if (o.material === M.matCiudad && clase.get(o) === 'mapa fijo') clase.set(o, 'edificios'); if (M.pisos.includes(o)) clase.set(o, 'pisos'); if (M.hitos?.includes(o.material)) clase.set(o, 'hitos'); }); for (const p of M.gente?.mallas ?? []) clase.set(p, 'gente');
  const w = r.renderBufferDirect, sm = r.shadowMap.render; let pasada = 'escena', antes = pasada; const rt = r.setRenderTarget; let T0 = null; r.shadowMap.render = function (...a) { antes = pasada; pasada = 'sombras'; sm.apply(this, a); pasada = antes; };
  const re = M.reflejar; M.reflejar = function (...a) { pasada = 'reflejo'; re.apply(this, a); pasada = 'escena'; }; const ao = M.ao?.render; if (M.ao) M.ao.render = function (...a) { pasada = 'oclusión'; ao.apply(this, a); pasada = 'escena'; };
  r.renderBufferDirect = function (cam, esc, g, mt, o, gr) { const i = r.info.render, c = i.calls, t = i.triangles; w.call(this, cam, esc, g, mt, o, gr); const p = pasada === 'escena' && cam === M.camEsp ? 'espejo' : pasada, k = clase.get(o) ?? (o.isInstancedMesh ? 'gente' : 'pantalla'), q = (T[p] ??= {})[k] ??= [0, 0]; q[0] += i.calls - c; q[1] += i.triangles - t; };
  const n = 4; for (let k = 0; k < n; k++) BONDI.pintar(.016); r.renderBufferDirect = w; r.shadowMap.render = sm; M.reflejar = re; if (M.ao) M.ao.render = ao; for (const p in T) for (const k in T[p]) T[p][k] = T[p][k].map(v => Math.round(v / n)); return T; }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ns['ARGS']); g = b.new_page(viewport={'width': 1280, 'height': 720}); g.add_init_script(ns['INI']); g.goto(f'http://127.0.0.1:{s.server_address[1]}/?calidad={cal}'); g.wait_for_function('window.BONDI&&BONDI.listo()', timeout=400000); g.evaluate('window.__quieto=1;window.__sinDibujar=1;BONDI.parar(true);BONDI.ajuste("resAuto",false)')
    for n in solo.split(','):
        r, h, c, m, cam = {**ns['ESC'], **ns['MAS']}[n]; g.evaluate(ns['LLEGAR'], [r, h, c, m, cam]); T = g.evaluate(JS); print(f'\n## {n} ({cal})'); P = list(T); K = sorted({k for p in T.values() for k in p}, key=lambda k: -sum(T[p].get(k, [0, 0])[1] for p in P))
        print('| Parte | '+' | '.join(P)+' | total |\n|---|'+'---|'*(len(P)+1))
        for k in K: v = [T[p].get(k, [0, 0]) for p in P]; print(f'| {k} | '+' | '.join(f'{q[0]} / {q[1]//1000}k' for q in v)+f' | {sum(q[0] for q in v)} / {sum(q[1] for q in v)//1000}k |')
        print('| **total** | '+' | '.join(f"{sum(q[0] for q in T[p].values())} / {sum(q[1] for q in T[p].values())//1000}k" for p in P)+' | |')
