"""Las diez tomas de referencia de Bondi, siempre iguales: cámara, recorrido, hora, clima, semilla y hasta el azar de la página están fijos.
  python3 pruebas/capturas.py CARPETA [--calidad alta] [--solo abasto,chofer] [--web web] [--tam 1920x1080]   saca las fotos
  python3 pruebas/capturas.py CARPETA --medir [--calidad baja,media,alta,ultra]                               mide el costo, sin dibujar
Al medir, las órdenes de dibujo se cuentan pero no se mandan a la placa: el tiempo que sale es solo de procesador.
Necesita playwright y Google Chrome. Sin placa de video los tiempos de dibujo no dicen nada de una compu real."""
import argparse, base64, functools, hashlib, http.server, json, os, threading
from playwright.sync_api import sync_playwright
# nombre: recorrido, hora, clima, metros, cámara. Cámara: 0 cabina, 1 afuera, 3 trompa, o suelta respecto del colectivo
# [adelante, costado, alto, mira adelante, mira costado, mira alto, lente].
ESC = {
 'abasto': (3, 'dia', 'despejado', 930, 1), 'congreso': (0, 'dia', 'despejado', 330, 1), 'paseo_colon': (1, 'tarde', 'despejado', 700, 1), 'corrientes_noche': (2, 'noche', 'despejado', 560, 1), 'corrientes_lluvia': (2, 'noche', 'lluvia', 560, 1),
 'caminito': (1, 'dia', 'despejado', 3900, 1), 'cabina_dia': (3, 'dia', 'despejado', 620, 0), 'cabina_lluvia': (0, 'dia', 'lluvia', 330, 0), 'parada': (0, 'dia', 'despejado', 'parada', [16, 1.2, 1.7, 2, 4.5, 1.5, 50]), 'chofer': (3, 'dia', 'despejado', 620, [6.6, -.25, 2.15, 3.8, -.62, 1.95, 34]),
}
MAS = {
 'vidriera': (2, 'dia', 'despejado', 560, [6, -1, 1.9, 16, 9, 1.9, 60]), 'vidriera_noche': (2, 'noche', 'despejado', 560, [10, 2, 1.8, 26, 8, 1.9, 50]), 'vereda': (3, 'tarde', 'despejado', 700, [3, 3.2, 1.65, 22, 5.5, 1.2, 60]), 'cabina_noche': (2, 'noche', 'lluvia', 700, 0),
 'paseo_lluvia': (1, 'noche', 'lluvia', 700, 1), 'congreso_lluvia': (0, 'tarde', 'lluvia', 1500, 1), 'chofer_cara': (3, 'dia', 'despejado', 620, [4.95, -.35, 2.1, 3.85, -.62, 2.08, 30]), 'chofer_noche': (2, 'noche', 'despejado', 560, [6.6, -.25, 2.15, 3.8, -.62, 1.95, 34]), 'chofer_costado': (3, 'dia', 'despejado', 620, [4.1, -2.9, 2.0, 3.9, -.62, 1.75, 38]),
}
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info', '--js-flags=--expose-gc']
a = argparse.ArgumentParser(); a.add_argument('sale'); a.add_argument('--calidad', default=None); a.add_argument('--web', default=os.path.join(os.path.dirname(__file__), '../web')); a.add_argument('--solo'); a.add_argument('--tam', default=None); a.add_argument('--puerto', type=int, default=0); a.add_argument('--medir', action='store_true'); a = a.parse_args()
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip'}
    def log_message(self, *x): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', a.puerto), functools.partial(H, directory=os.path.abspath(a.web))); threading.Thread(target=s.serve_forever, daemon=True).start()
# Antes que nada: azar con semilla, el bucle del juego frenado a pedido y la cuenta de memoria de la placa.
INI = '''(() => {
  let n = 77; const siembra = v => { n = v >>> 0; }; Math.random = () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.__siembra = siembra;
  const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__quieto || window.BONDI?.listo?.() ? 0 : R(f); const st = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...x) => window.__quieto && ms > 400 ? 0 : st(f, ms, ...x);
  const P = WebGL2RenderingContext.prototype, T = new WeakMap, V = window.__vram = { t: 0, b: 0 }; let act = {}; const bpp = f => ({ 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8229: 1, 0x822B: 2, 0x8CAC: 4, 0x81A6: 4, 0x81A5: 2, 0x88F0: 4 })[f] ?? 4, pon = (o, b, k) => { V[k] += b - (T.get(o) ?? 0); T.set(o, b); };
  const w = (k, f) => { const o = P[k]; P[k] = function (...x) { f.call(this, x); return o.apply(this, x); }; }; w('bindTexture', x => { act[x[0]] = x[1]; }); w('texStorage2D', x => { const t = act[x[0]]; if (t) pon(t, x[3] * x[4] * bpp(x[2]) * (x[1] > 1 ? 1.33 : 1) * (x[0] === 0x8513 ? 6 : 1), 't'); }); w('texStorage3D', x => { const t = act[x[0]]; if (t) pon(t, x[3] * x[4] * x[5] * bpp(x[2]) * (x[1] > 1 ? 1.33 : 1), 't'); });
  w('texImage2D', x => { const t = act[x[0]] ?? act[0x8513]; if (t && x.length === 9 && x[1] === 0) pon(t, x[3] * x[4] * bpp(x[2]), 't'); }); w('deleteTexture', x => { if (x[0]) pon(x[0], 0, 't'); }); let bu = {}; w('bindBuffer', x => { bu[x[0]] = x[1]; }); w('bufferData', x => { const b = bu[x[0]]; if (b) pon(b, typeof x[1] === 'number' ? x[1] : x[1]?.byteLength ?? 0, 'b'); }); w('deleteBuffer', x => { if (x[0]) pon(x[0], 0, 'b'); });
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = P[k]; P[k] = function (...x) { if (!window.__sinDibujar) o.apply(this, x); }; }
})()'''
LLEGAR = '''async ([r, hora, clima, s, cam]) => {
  const M = BONDI.mot(); if (M.__v) M.cuadro = M.__v; window.__siembra(77); M.reloj = 0; await BONDI.empezar(1, r, { hora, clima, semilla: 77, modo: 'recorrido' }); BONDI.parar(true); if (BONDI.ciudad && !BONDI.ciudad()) { for (let k = 0; k < 400 && !BONDI.ciudad(); k++) await new Promise(f => setTimeout(f, 50)); }
  window.__siembra(77); M.reloj = 0; const libre = Array.isArray(cam); BONDI.camara(libre ? 1 : cam); if (s === 'parada') s = BONDI.rec().paradas[1].s - 14; let n = 0; while (BONDI.hud()[93] < s && n++ < 60 * 600) BONDI.avanzar(true);
  if (libre) { M.__v ??= M.cuadro; M.cuadro = (e, v, dt) => { const h = e.hud, c = Math.cos(h[34]), t = Math.sin(h[34]), P = (f, l) => [h[31] + c * f - t * l, h[32] + t * f + c * l], [x, y] = P(cam[0], cam[1]), [X, Y] = P(cam[3], cam[4]), q = [X - x, Y - y, cam[5] - cam[2]], l = Math.hypot(...q); h[22] = x; h[23] = y; h[24] = cam[2]; for (let i = 0; i < 3; i++) h[25 + i] = q[i] / l; M.recorta = false; return M.__v.call(M, { ...e, fov: cam[6] }, 1, dt); }; } else M.recorta = true;
  if (M.ciudad) { const h = BONDI.hud(); M.ciudad.cuadro(h[22], h[23], true); } { const antes = window.__sinDibujar; for (let k = 0; k < 8; k++) { window.__sinDibujar = antes || k < 5; M.repartido = null; BONDI.pintar(.2); } window.__sinDibujar = antes; } return BONDI.hud()[93]; }'''
FOTO = '''() => { const M = BONDI.mot(), i = M.r.info; i.autoReset = false; i.reset(); BONDI.pintar(.016); const o = { dibujos: i.render.calls, triangulos: i.render.triangles }; i.autoReset = true; BONDI.pintar(.016); o.foto = M.r.domElement.toDataURL('image/jpeg', .92); return o; }'''
MEDIR = '''() => { const M = BONDI.mot(), i = M.r.info; i.autoReset = false; let c = 0, t = 0; for (let k = 0; k < 6; k++) { i.reset(); BONDI.pintar(.016); c += i.render.calls; t += i.render.triangles; } const T = []; for (let k = 0; k < 90; k++) { const a = performance.now(); BONDI.avanzar(true); BONDI.pintar(.016); T.push(performance.now() - a); } T.sort((a, b) => a - b); i.autoReset = true; window.gc?.();
  return { dibujos: Math.round(c / 6), triangulos: Math.round(t / 6), texturas: i.memory.textures, geometrias: i.memory.geometries, programas: i.programs.length, mbTexturas: Math.round(__vram.t / 1048576), mbGeometria: Math.round(__vram.b / 1048576), mbJs: Math.round(performance.memory.usedJSHeapSize / 1048576), cpuMs: +T[45].toFixed(2), cpuP95: +T[85].toFixed(2) }; }'''
os.makedirs(a.sale, exist_ok=True); W, HH = map(int, (a.tam or ('1280x720' if a.medir else '1920x1080')).split('x')); TODO = {**ESC, **MAS}; F = f"{a.sale}/{'costo' if a.medir else 'datos'}.json"; tabla = json.load(open(F)) if os.path.exists(F) else {}
with sync_playwright() as p:
    for cal in (a.calidad or ('baja,media,alta,ultra' if a.medir else 'alta')).split(','):
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); g = b.new_page(viewport={'width': W, 'height': HH}, locale='es-AR'); mal = []; g.on('pageerror', lambda e: mal.append(str(e)[:400])); g.on('console', lambda m: mal.append(m.text[:400]) if m.type == 'error' else None); g.add_init_script(INI)
        for n in (a.solo.split(',') if a.solo else ESC):
            # Cada toma arranca de cero: si no, el tránsito depende de las tomas que se sacaron antes.
            g.goto(f'http://127.0.0.1:{s.server_address[1]}/?calidad={cal}'); g.wait_for_function('window.BONDI&&BONDI.listo()', timeout=400000); g.evaluate('window.__quieto=1;localStorage.setItem("bondi.visto",1);BONDI.parar(true);BONDI.ajuste("resAuto",false);BONDI.ajuste("globos",false)'); g.add_style_tag(content='#hud,#inicio,#prep{visibility:hidden!important}')
            if a.medir: g.evaluate('window.__sinDibujar=1')
            r, hora, clima, m, cam = TODO[n]; g.evaluate(LLEGAR, [r, hora, clima, m, cam]); x = g.evaluate(MEDIR if a.medir else FOTO)
            if x['dibujos'] == 0 or g.evaluate('BONDI.mot().r.getContext().isContextLost()'): raise SystemExit(f'{cal} {n}: se perdió la placa, la toma no sirve. Repetir sin otro navegador abierto.')
            if not a.medir: f = base64.b64decode(x.pop('foto').split(',')[1]); open(f'{a.sale}/{n}.jpg', 'wb').write(f); x['huella'] = hashlib.md5(f).hexdigest()[:10]
            tabla.setdefault(cal, {})[n] = x; print(cal, n, x, flush=True); json.dump(tabla, open(F, 'w'), indent=1)
        b.close(); print('errores:', list(dict.fromkeys(mal))[:5], flush=True)
