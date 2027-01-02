"""Cuánto cuesta cada efecto en cada calidad: lo apaga, vuelve a medir y resta. Uso: python3 pruebas/efectos.py [--solo corrientes_lluvia] [--calidad baja,media,alta,ultra]
Procesador: mediana de cuadros sin dibujar, prendiendo y apagando tres veces. Lo que tarda la placa gráfica no sale de acá: hay que medirlo en un equipo que la tenga."""
import sys, re, os, functools, http.server, threading
from playwright.sync_api import sync_playwright
src = open(os.path.join(os.path.dirname(__file__), 'capturas.py')).read(); ns = {}
for n in ('INI', 'LLEGAR'): ns[n] = re.search(n+r" = '''(.*?)'''", src, re.S).group(1)
exec(re.search(r'ESC = \{.*?\n\}\nMAS = \{.*?\n\}', src, re.S).group(0), ns); exec(re.search(r'ARGS = .*', src).group(0), ns); arg = lambda k, d: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
web = arg('--web', os.path.join(os.path.dirname(__file__), '../web')); toma = {**ns['ESC'], **ns['MAS']}[arg('--solo', 'corrientes_lluvia')]
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip'}
    def log_message(self, *x): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=os.path.abspath(web))); threading.Thread(target=s.serve_forever, daemon=True).start()
JS = '''async () => { const M = BONDI.mot(), r = M.r, gl = r.getContext(), px = new Uint8Array(4), i = r.info; i.autoReset = false; const med = l => l.sort((a, b) => a - b)[l.length >> 1];
  const limpia = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), cuenta = () => { let s = 0; for (let n = 0; n < 6; n++) { i.reset(); BONDI.pintar(1 / 60); s += i.render.calls; } return s / 6; };
  const cpu = () => { limpia(); window.__sinDibujar = 1; const c = []; for (let n = 0; n < 60; n++) { const t = performance.now(); BONDI.pintar(1 / 60); c.push(performance.now() - t); } window.__sinDibujar = 0; return c.slice(12).sort((a, b) => a - b); };
  const mitad = l => l[l.length >> 1];
  const paso = p => p && [() => p.enabled = false, () => p.enabled = true], fn = (o, k) => o?.[k] && (() => { const v = o[k]; return [() => o[k] = () => { }, () => o[k] = v]; })(); const ult = M.comp.passes.at(-1);
  const E = { 'sombras': fn(r.shadowMap, 'render'), 'espejo': M.meshEsp && (() => { const m = M.meshEsp; return [() => M.meshEsp = null, () => M.meshEsp = m]; })(), 'oclusión': paso(M.ao), 'resplandor': paso(M.bloom), 'haces de sol': M.rayos && paso(M.rayos), 'bordes': ult !== M.tono && [() => { ult.enabled = false; }, () => { ult.enabled = true; }], 'reflejo de la calle': fn(M, 'reflejar') };
  cuenta(); const d0 = cuenta(), R = [['todo', d0, mitad([0, 1, 2].map(() => mitad(cpu())).sort((a, b) => a - b))]];
  for (const k in E) if (E[k]) { const D = [], C = []; for (let v = 0; v < 3; v++) { const c1 = mitad(cpu()); E[k][0](); if (!v) D.push(d0 - cuenta()); else BONDI.pintar(0); C.push(c1 - mitad(cpu())); E[k][1](); BONDI.pintar(0); } const m = l => mitad(l.sort((a, b) => a - b)); R.push([k, D[0], m(C)]); } return R; }'''
with sync_playwright() as p:
    for cal in arg('--calidad', 'baja,media,alta,ultra').split(','):
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ns['ARGS']); g = b.new_page(viewport={'width': 320, 'height': 180}); g.on('pageerror', lambda e: print('ERROR', str(e)[:300])); g.add_init_script(ns['INI']); g.goto(f'http://127.0.0.1:{s.server_address[1]}/?calidad={cal}'); g.wait_for_function('window.BONDI&&BONDI.listo()', timeout=400000); g.evaluate('window.__quieto=1;BONDI.parar(true);BONDI.ajuste("resAuto",false)')
        r, h, c, m, cam = toma; g.evaluate(ns['LLEGAR'], [r, h, c, m, cam]); print(f'\n**{cal}**\n\n| Efecto | Órdenes | Procesador (ms) |\n|---|---|---|')
        for f in g.evaluate(JS): print('| %s | %d | %.1f |' % tuple(f), flush=True)
        b.close()
