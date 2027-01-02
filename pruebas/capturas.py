"""Saca las mismas capturas siempre: cámara, recorrido, semilla, hora y clima fijos. Sirve para comparar antes y después.
Uso: python3 pruebas/capturas.py CARPETA [--calidad alta] [--web web] [--solo abasto,cabina] [--tam 1920x1080]
Necesita playwright y Google Chrome. Sin placa de video tarda bastante y los tiempos no dicen nada sobre una compu real."""
import argparse, base64, functools, http.server, json, os, threading
from playwright.sync_api import sync_playwright
# nombre: recorrido, hora, clima, semilla, metros, cámara (0 cabina, 1 afuera, 3 adentro) o cámara suelta [adelante, costado, alto, mira adelante, mira costado, mira alto, lente]
ESC = {
 'abasto': (3, 'dia', 'despejado', 77, 930, 1), 'congreso': (0, 'dia', 'despejado', 77, 330, 1), 'corrientes': (2, 'noche', 'despejado', 77, 900, 1),
 'lluvia': (0, 'tarde', 'lluvia', 77, 1500, 1), 'cabina': (3, 'dia', 'despejado', 77, 620, 0), 'parada': (0, 'dia', 'despejado', 77, 'parada', [16, 1.2, 1.7, 2, 4.5, 1.5, 50]),
 'vidriera': (3, 'dia', 'despejado', 77, 930, [4, 1.5, 1.7, 15, 12, 1.9, 58]), 'vidriera_noche': (2, 'noche', 'despejado', 77, 900, [4, 1.5, 1.7, 15, 12, 1.9, 58]),
 'vereda': (3, 'tarde', 'despejado', 77, 700, [3, 3.2, 1.65, 22, 5.5, 1.2, 60]), 'cabina_noche': (2, 'noche', 'lluvia', 77, 700, 0), 'boca': (1, 'dia', 'despejado', 77, 3300, 1), 'atras': (3, 'dia', 'despejado', 77, 620, [0, 0, 0, 0, 0, 0, 0]),
}
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
a = argparse.ArgumentParser(); a.add_argument('sale'); a.add_argument('--calidad', default='alta'); a.add_argument('--web', default=os.path.join(os.path.dirname(__file__), '../web')); a.add_argument('--solo'); a.add_argument('--tam', default='1920x1080'); a.add_argument('--puerto', type=int, default=0); a = a.parse_args()
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip'}
    def log_message(self, *x): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', a.puerto), functools.partial(H, directory=os.path.abspath(a.web))); threading.Thread(target=s.serve_forever, daemon=True).start()
W, HH = map(int, a.tam.split('x')); os.makedirs(a.sale, exist_ok=True); datos = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); g = b.new_page(viewport={'width': W, 'height': HH}); mal = []
    g.on('pageerror', lambda e: mal.append(str(e)[:400])); g.on('console', lambda m: mal.append(m.text[:400]) if m.type == 'error' else None)
    g.add_init_script('const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__quieto ? 0 : R(f);')
    g.goto(f'http://127.0.0.1:{s.server_address[1]}/?calidad={a.calidad}'); g.wait_for_function('window.BONDI&&BONDI.listo()', timeout=400000)
    g.evaluate('window.__quieto=1;localStorage.setItem("bondi.visto",1);BONDI.parar(true);BONDI.ajuste("resAuto",false);BONDI.ajuste("globos",false)'); g.add_style_tag(content='#hud,#inicio,#prep{visibility:hidden!important}')
    for n in (a.solo.split(',') if a.solo else [k for k in ESC if k != 'atras']):
        r, hora, clima, sem, m, cam = ESC[n]; libre = cam if isinstance(cam, list) else None
        x = g.evaluate('''async ([r, hora, clima, semilla, s, cam]) => {
          const M = BONDI.mot(); if (M.__v) M.cuadro = M.__v; await BONDI.empezar(1, r, { hora, clima, semilla }); BONDI.parar(true); const libre = Array.isArray(cam); BONDI.camara(libre ? 1 : cam);
          if (s === 'parada') s = BONDI.rec().paradas[1].s - 14; let n = 0; while (BONDI.hud()[93] < s && n++ < 60 * 500) BONDI.avanzar(true);
          if (libre) { M.__v ??= M.cuadro; M.cuadro = (e, v, dt) => { const h = e.hud, c = Math.cos(h[34]), t = Math.sin(h[34]), P = (f, l) => [h[31] + c * f - t * l, h[32] + t * f + c * l], [x, y] = P(cam[0], cam[1]), [X, Y] = P(cam[3], cam[4]), q = [X - x, Y - y, cam[5] - cam[2]], l = Math.hypot(...q); h[22] = x; h[23] = y; h[24] = cam[2]; for (let i = 0; i < 3; i++) h[25 + i] = q[i] / l; return M.__v.call(M, { ...e, fov: cam[6] }, 1, dt); }; }
          const i = M.r.info; i.autoReset = false; for (let k = 0; k < 7; k++) { M.repartido = null; BONDI.pintar(.2); } i.reset(); BONDI.pintar(.016); const o = { dibujos: i.render.calls, triangulos: i.render.triangles, texturas: i.memory.textures, geometrias: i.memory.geometries }; i.autoReset = true; BONDI.pintar(.016); o.foto = M.r.domElement.toDataURL('image/jpeg', .92); return o; }''', [r, hora, clima, sem, m, cam])
        open(f'{a.sale}/{n}.jpg', 'wb').write(base64.b64decode(x.pop('foto').split(',')[1])); datos[n] = x; print(n, x, flush=True)
    b.close()
json.dump(datos, open(f'{a.sale}/datos.json', 'w'), indent=1); print('errores:', list(dict.fromkeys(mal))[:5])
