"""Maneja treinta cuadras de cada recorrido con el piloto y deja una hoja de fotos por recorrido, para buscar lo que tapa, flota o parpadea.
Uso: python3 pruebas/manejo.py CARPETA [--recorridos 0,1,2,3] [--metros 3000] [--cada 60] [--hora dia] [--clima despejado] [--vista 1] [--sin-fotos]
Además anota los sombreadores que se compilan ya manejando (cada uno es un tirón) y los cuadros que más le costaron al procesador."""
import sys, re, json, os, functools, http.server, threading, base64, io
from playwright.sync_api import sync_playwright
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); src = open(D+'/capturas.py').read(); INI = re.search(r"INI = '''(.*?)'''", src, re.S).group(1); exec(re.search(r'ARGS = .*', src).group(0)); arg = lambda k, d: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
sale, RE, MET, CADA, hora, clima, vista, cal, web = sys.argv[1], [int(x) for x in arg('--recorridos', '0,1,2,3').split(',')], float(arg('--metros', 3000)), float(arg('--cada', 60)), arg('--hora', 'dia'), arg('--clima', 'despejado'), int(arg('--vista', 1)), arg('--calidad', 'alta'), arg('--web', D+'/../web'); fotos = '--sin-fotos' not in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.wasm': 'application/wasm', '.gz': 'application/gzip'}
    def log_message(self, *x): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=os.path.abspath(web))); threading.Thread(target=s.serve_forever, daemon=True).start(); os.makedirs(sale, exist_ok=True)
IR = '''([hasta, foto]) => { const M = BONDI.mot(), P = window.__P; let n = 0, parado = 0; while (BONDI.hud()[93] < hasta && n++ < 60 * 90) { const a = performance.now(); BONDI.avanzar(true); window.__sinDibujar = 1; if (n % 2) BONDI.pintar(1 / 30); window.__sinDibujar = 0; const d = performance.now() - a, np = M.r.info.programs.length; if (np > P.n) { for (const q of M.r.info.programs.slice(P.n)) { let de = '?'; M.esc.traverse(o => { for (const m of [].concat(o.material ?? [], o.customDepthMaterial ?? [])) if (M.r.properties.get(m).currentProgram === q) de = (o.name || o.parent?.name || o.type) + ':' + (m.name || m.type) + (o.isInstancedMesh ? ' x' : ''); }); P.nuevos.push([BONDI.hud()[93] | 0, de, q.cacheKey.split(',').slice(-3).join().slice(-60)]); } P.n = np; } P.t.push(d); if (d > 30) P.picos.push([BONDI.hud()[93] | 0, Math.round(d)]); }
  if (!foto) return [BONDI.hud()[93], null]; BONDI.pintar(.016); return [BONDI.hud()[93], M.r.domElement.toDataURL('image/jpeg', .86)]; }'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); R = {}
    for r in RE:
        g = b.new_page(viewport={'width': 640, 'height': 360}); mal = []; g.on('pageerror', lambda e: mal.append(str(e)[:300])); g.on('console', lambda m: mal.append(m.text[:300]) if m.type == 'error' else None); g.add_init_script(INI); g.goto(f'http://127.0.0.1:{s.server_address[1]}/?calidad={cal}'); g.wait_for_function('window.BONDI&&BONDI.listo()', timeout=400000); g.add_style_tag(content='#hud,#inicio,#prep,#menu{visibility:hidden!important}')
        g.evaluate('''async ([r, hora, clima, v]) => { window.__quieto = 1; BONDI.parar(true); BONDI.ajuste("resAuto", false); BONDI.ajuste("globos", false); window.__siembra(77); window.__P = { n: BONDI.mot().r.info.programs.length, nuevos: [], picos: [], t: [] }; await BONDI.empezar(1, r, { hora, clima, semilla: 77, modo: 'recorrido' }); BONDI.parar(true); BONDI.camara(v); BONDI.pintar(.2); }''', [r, hora, clima, vista])
        l = []; m = 20
        while m < MET:
            d, f = g.evaluate(IR, [m, fotos])
            if f: l.append(Image.open(io.BytesIO(base64.b64decode(f.split(',')[1]))).resize((480, 270)))
            if d < m - 1: break
            m += CADA
        for k in range(0, len(l), 24):
            h = Image.new('RGB', (4*484, 6*274)); [h.paste(x, (i % 4*484, i//4*274)) for i, x in enumerate(l[k:k+24])]; h.save(f'{sale}/r{r}_{k//24}.jpg', quality=85)
        P = g.evaluate('(() => { const P = __P, t = P.t.slice().sort((a, b) => a - b); return { compilados: P.nuevos.length, nuevos: P.nuevos.slice(0, 40), picos: P.picos.slice(0, 30), nPicos: P.picos.length, media: t[t.length >> 1], p99: t[t.length * .99 | 0], max: t.at(-1) }; })()'); P['llego'] = round(d); P['errores'] = mal[:4]; R[r] = P; print(r, {k: v for k, v in P.items() if k != 'nuevos'}, flush=True); print('  nuevos:', P['nuevos'][:25], flush=True); json.dump(R, open(sale+'/manejo.json', 'w'), indent=1); g.close()
    b.close()
