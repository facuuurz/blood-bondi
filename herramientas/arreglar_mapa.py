"""Corrige los mapas ya empaquetados y les agrega vida: semáforos, sendas, paradas, lotes vacíos, mobiliario,
bares, boliches y desvíos. Lee los datos de la 2.0 y escribe los de la 2.1.
Uso: python3 herramientas/arreglar_mapa.py CARPETA_ORIGINAL web/datos"""
import sys, json, gzip, math, heapq, random, struct
import numpy as np, shapely, mapbox_earcut as earcut
from shapely.geometry import Point, Polygon, LineString, MultiPoint, box
from shapely.ops import unary_union
from shapely import STRtree, prepare, points, contains
ENT, SAL = sys.argv[1], sys.argv[2]
SP = dict(nodes=5,edges=10,epts=3,out0=1,outs=1,segs=5,posts=3,cell0=1,items=1,curb0=1,cpts=3,slots=4,lights=2,route=3,halts=4,crosses=3,houses=8,corners=3,roofs=1,skins=8)
turn = lambda a: (a+math.pi)%(2*math.pi)-math.pi
# Medio ancho, medio fondo y espacio que necesita cada mueble.
MUEBLES = dict(cesto=.45, bolardo=.35, diarios=2.1, contenedor=1.25, cable_poste=.4, banco=1.1, kiosco_flores=1.7)

def carga(n):
    d = json.load(open(f'{ENT}/{n}.json')); b = gzip.open(f'{ENT}/{n}.bin.gz').read(); A = {}; p = 256
    for k in SP:
        c = d['tam'][k][0]*SP[k]*4; A[k] = np.frombuffer(b[p:p+c], '<u4').reshape(-1, SP[k]).copy(); p += c
    return d, b[:256], A
def fl(a): return a.view('<f4')

def mapa(n):
    rng = random.Random(1010); d, cab, A = carga(n); print('##', n)
    def pol(k):
        P = d[k]; v = np.array(P['v'], float).reshape(-1, 2); i = np.array(P['i'], int).reshape(-1, 3)
        return unary_union([q for q in (Polygon(t).buffer(.01) for t in v[i]) if q.area > .002]) if len(i) else Polygon()
    G = {k: pol(k) for k in ('calzada','empedrado','vereda','pasto','plazoleta')}
    calle = unary_union([G['calzada'], G['empedrado']]); alto = unary_union([G['vereda'], G['pasto'], G['plazoleta']]); solo = calle.difference(alto.buffer(.05))
    for g in (solo, alto, G['pasto'], G['vereda']): prepare(g)
    nod, nf = A['nodes'], fl(A['nodes']); ed, ef = A['edges'], fl(A['edges']); ep = fl(A['epts'])[:, :2].astype(float)
    hu, hf = A['houses'], fl(A['houses']); cu, cf = A['corners'], fl(A['corners']).astype(float)
    casas = [Polygon(cf[a:a+c, :2]).buffer(0) for a, c in hu[:, :2]]; TC = STRtree(casas)
    def en_casa(p, m=0): return any(casas[j].distance(p) <= m for j in TC.query(p.buffer(m+.01)))
    linea = [LineString(ep[e[2]:e[2]+e[3]]) for e in ed]
    def carriles(e, dr): return (max(int(ed[e][6]), 1) if dr == 0 else 0) if ed[e][7] == 1 else max(int(ed[e][6])//2, 1)
    def punta(e, dr):
        """Nodo de llegada, grupo de semáforo, punto de frenado y rumbo, andando por la cuadra `e` en el sentido `dr`."""
        q = ed[e]; L = linea[e]; n = int(q[1] if dr == 0 else q[0]); g = int(q[9] if dr == 0 else q[8]); s = max(L.length-nf[n][3]-4.8, L.length*.5); s = s if dr == 0 else L.length-s
        a, b = L.interpolate(max(s-1.5, 0)), L.interpolate(min(s+1.5, L.length)); an = math.atan2(b.y-a.y, b.x-a.x)+(0 if dr == 0 else math.pi); p = L.interpolate(s); return n, g, p, an
    recs = [dict(r, L=LineString(np.array(r['p']).reshape(-1, 3)[:, :2])) for r in d['recorridos']]
    rutas = unary_union([r['L'] for r in recs]); prepare(rutas)

    # ── Semáforos: de cara al que llega, uno antes del cruce y otro del otro lado ──
    sem = []
    def busca(x, y, a, desde, hasta, lado=1):
        """Primer lugar en la vereda yendo de costado desde (x, y)."""
        o = desde
        while o <= hasta:
            p = Point(x-math.sin(a)*o*lado, y+math.cos(a)*o*lado)
            if alto.contains(p) and solo.distance(p) > .35 and not en_casa(p, .3): return p
            o += .25
    def pone(p, a, n, g, lejos):
        if p is None: return False
        for s in sem:
            if s['n'] == n and s['g'] == g and abs(turn(s['ang']-a)) < .6 and math.hypot(s['x']-p.x, s['y']-p.y) < (7 if lejos == s['l'] else 2.5): return True
        for s in sem:
            if math.hypot(s['x']-p.x, s['y']-p.y) < .9: p = Point(p.x+math.cos(a)*1.1, p.y+math.sin(a)*1.1)
        sem.append(dict(x=round(p.x, 2), y=round(p.y, 2), ang=round(turn(a), 3), n=n, g=g, l=lejos)); return True
    faltan = 0
    for e in range(len(ed)):
        for dr in (0, 1):
            if not carriles(e, dr): continue
            n_, g, p, a = punta(e, dr)
            if nod[n_][2] != 1: continue
            w = float(ef[e][5]); der = w/2; c, s = math.cos(a), math.sin(a); pone(busca(p.x+c*1.2, p.y+s*1.2, a, der-.5, der+7), a, n_, g, 0)
            x, y, r = nf[n_][0]+c*(nf[n_][3]+2), nf[n_][1]+s*(nf[n_][3]+2), 0
            ok = False
            for av in (0, 2, 4, -2, 7):
                for lado in (1, -1):
                    q = busca(x+c*av, y+s*av, a, 1.5, w/2+7, lado)
                    if q is not None and pone(q, a, n_, g, 1): ok = True; break
                if ok: break
            faltan += not ok
    # Cada cruce del recorrido tiene que tener uno enfrente, visible desde la línea de frenado.
    def enfrente(L, s0, n_, g):
        s0 = min(max(s0, 0), L.length); p0 = L.interpolate(s0)
        a = math.atan2(*(lambda u, v: (v.y-u.y, v.x-u.x))(L.interpolate(max(s0-3, 0)), L.interpolate(min(s0+.5, L.length)))); c, s = math.cos(a), math.sin(a)
        def sirve(x, y, an): f = (x-p0.x)*c+(y-p0.y)*s; l = -(x-p0.x)*s+(y-p0.y)*c; return 9 < f < 52 and abs(l) < 5+f*.42 and abs(turn(an-a)) < .6
        if any(q['n'] == n_ and q['g'] == g and sirve(q['x'], q['y'], q['ang']) for q in sem): return True
        for f in (16, 19, 22, 13, 26, 30, 35, 40, 46, 11):
            for lado in (1, -1):
                q = busca(p0.x+c*f, p0.y+s*f, a, 1, 4+f*.4, lado)
                if q is not None: sem.append(dict(x=round(q.x, 2), y=round(q.y, 2), ang=round(turn(a), 3), n=n_, g=g, l=1)); return True
        return False
    sin = [(r['n'], round(c[0])) for r in recs for c in r['cruces'] if not enfrente(r['L'], c[0], c[1], c[2])]

    # ── Sendas: una sola por cruce ──
    M = d['marcas']; grupos = []; otras = []
    for m in M:
        if m['t'] != 2: otras.append(m); continue
        q = Polygon(np.array(m['p']).reshape(4, 2)).buffer(0); v = np.array(m['p']).reshape(4, 2); a = math.atan2(*(v[2]-v[1])[::-1])
        if grupos and abs(math.sin(a-grupos[-1]['a'])) < .2 and grupos[-1]['u'].distance(q) < 1.4: grupos[-1]['m'].append(m); grupos[-1]['u'] = q; grupos[-1]['todo'].append(q)
        else: grupos.append(dict(m=[m], u=q, todo=[q], a=a))
    for g in grupos: g['c'] = MultiPoint([p for q in g['todo'] for p in q.exterior.coords]).convex_hull
    grupos = [g for g in grupos if len(g['m']) >= 3]; grupos.sort(key=lambda g: -len(g['m'])); queda = []; T = []
    for g in grupos:
        if g['c'].intersection(solo).area < .55*g['c'].area: continue
        if any(g['c'].buffer(.6).intersects(h['c']) and (g['c'].buffer(.6).intersection(h['c']).area > .02*g['c'].area or abs(math.sin(g['a']-h['a'])) < .35) for h in queda): continue
        queda.append(g)
    sendas = unary_union([g['c'] for g in queda]); prepare(sendas)
    otras = [m for m in otras if Polygon(np.array(m['p']).reshape(4, 2)).buffer(.05).intersection(sendas).area < .02]
    print('sendas', len(grupos), '->', len(queda)); d['marcas'] = otras+[m for g in queda for m in g['m']]

    # ── Paradas: donde entren ──
    postes = fl(A['posts']).astype(float); TP = STRtree(points(postes[:, :2])); arboles = np.array(d['arboles'], float).reshape(-1, 4); sacar = set(); refugios = []
    def rumbo(L, s): a, b = L.interpolate(max(s-2, 0)), L.interpolate(min(s+2, L.length)); return math.atan2(b.y-a.y, b.x-a.x)
    def libre(x, y, a):
        """Metros de vereda despejada desde el cordón hasta la pared, a lo largo de seis metros."""
        m = 12.
        for t in (-3, -1.5, 0, 1.5, 3):
            X, Y = x+math.cos(a)*t, y+math.sin(a)*t; l = LineString([(X, Y), (X-math.sin(a)*12, Y+math.cos(a)*12)])
            m = min([m]+[l.intersection(casas[j]).distance(Point(X, Y)) for j in TC.query(l) if l.intersects(casas[j])]); k = l.intersection(solo)
            if not k.is_empty and k.length > .4: m = min(m, max(Point(X, Y).distance(k), .1) if Point(X, Y).distance(k) > .5 else 0)
        return m
    for r in recs:
        L = r['L']; cr = [c[0] for c in r['cruces']]
        for i, q in enumerate(r['paradas']):
            s0 = L.project(Point(q['x'], q['y'])); mejor = None; lib = libre(q['x'], q['y'], q['a'])
            cerca = any(-9 < q['s']-c < 22 for c in cr)
            if lib < 3.5 or cerca:
                for k in range(0, 76):
                    for sg in (1, -1):
                        s = s0+k*2*sg
                        if not 20 < s < L.length-8 or any(-13 < s-c < 24 for c in cr) or any(j != i and abs(L.project(Point(o['x'], o['y']))-s) < 130 for j, o in enumerate(r['paradas'])): continue
                        p = L.interpolate(s); a = rumbo(L, s)
                        if abs(turn(rumbo(L, s-9)-rumbo(L, s+9))) > .12: continue
                        o = 1.2
                        while o < 9 and not alto.contains(Point(p.x-math.sin(a)*o, p.y+math.cos(a)*o)): o += .1
                        if o >= 8.9: continue
                        x, y = p.x-math.sin(a)*o, p.y+math.cos(a)*o; l = libre(x, y, a); v = min(l, 4.2)*10-k*.35-max(0, o-3.4)*3
                        if l > 1.7 and (mejor is None or v > mejor[0]): mejor = (v, s, x, y, a, l)
                if mejor and (cerca or mejor[5] > lib+.5): q.update(x=round(mejor[2], 2), y=round(mejor[3], 2), a=round(mejor[4], 3)); lib = mejor[5]; print('  parada movida:', q['n'], f'{mejor[1]-s0:+.0f} m, vereda {lib:.1f} m')
            q['l'] = round(lib, 1); q['t'] = 'refugio' if lib >= 3.5 else 'poste'
            c, s = math.cos(q['a']), math.sin(q['a']); f = 1.55+1.5 if q['t'] == 'refugio' else min(lib, 1.6)
            z = Polygon([(q['x']+c*u-s*v, q['y']+s*u+c*v) for u, v in ((-6.5, .1), (4.5, .1), (4.5, f), (-6.5, f))]); refugios.append(z.buffer(.3))
        # El recorrido se arrima al cordón en cada parada.
        ps = [(p[0], p[1]) for p in L.segmentize(3).coords]
        for q in r['paradas']:
            l = LineString(ps); s0 = l.project(Point(q['x'], q['y'])); p = l.interpolate(s0); g = q['a']; lat = -(q['x']-p.x)*math.sin(g)+(q['y']-p.y)*math.cos(g)
            if lat > 3.5:
                nu = []; ac = 0
                for j, (x, y) in enumerate(ps):
                    if j: ac += math.hypot(x-ps[j-1][0], y-ps[j-1][1])
                    k = max(0., 1-max(0., abs(ac-s0)-7)/34); k = k*k*(3-2*k)*(lat-3.15); nu.append((x-math.sin(g)*k, y+math.cos(g)*k))
                ps = nu
        r['L2'] = LineString(ps)
    zr = unary_union(refugios); prepare(zr)

    # ── Lotes con solo la tapia: se levantan edificios ──
    hitos = []
    R = dict(abasto=75, bombonera=95, congreso=75, casarosada=70, cabildo=35, catedral=55, teatro_colon=70, estacion_retiro=110, caminito=45, obelisco=25, torre_monumental=20, piramide_mayo=12)
    for h in d['hitos']: hitos.append(Point(h['x'], h['y']).buffer(R.get(h['modelo'], 30)))
    vacio = G['vereda'].difference(unary_union([G['pasto'].buffer(.5), G['plazoleta'], solo.buffer(1.2), zr, *hitos]))
    nuevas = []; borrar = []
    alt = hf[:, 2]; cen = np.array([c.centroid.coords[0] for c in casas]); ok = (alt > 5); TK = cen[ok]; AK = alt[ok]; EK = hu[ok][:, 3]; puestas = []
    for q in range(len(hu)):
        if alt[q] > 4 or casas[q].area/max(casas[q].length, .1) > .25: continue
        a0, c0 = hu[q, :2]; V = cf[a0:a0+c0]; largo = cubierto = 0; mias = []
        for k in range(c0):
            A0, B0 = V[k, :2], V[(k+1) % c0, :2]; L = math.hypot(*(B0-A0))
            if cu[a0+k, 2] != 1 or L < 7: continue
            largo += L; u = (B0-A0)/L; nin = -np.array([-u[1], u[0]]); s = 0   # hacia adentro: contra la normal del frente
            while L-s > 6.5:
                w = rng.choice((8.7, 8.7, 10, 12, 14, 17, 20)); w = L-s if L-s < w+6.5 else w
                P0, P1 = A0+u*s+nin*-.05, A0+u*(s+w)+nin*-.05; s += w
                for fo in (24, 19, 15, 12, 9, 7):
                    z = Polygon([P0, P1, P1+nin*fo, P0+nin*fo])
                    if z.intersection(vacio).area < .93*(z.area) : continue
                    if any(casas[j].intersection(z).area > .8 for j in TC.query(z) if j != q and not (alt[j] < 4 and casas[j].area/casas[j].length < .25)) or any(z.intersection(o).area > .4 for o in puestas): continue
                    dd = np.hypot(*(TK-np.array(z.centroid.coords[0])).T); v = np.argsort(dd)[:12]; zona = float(np.median(AK[v])); es = int(EK[rng.choice(list(v))])
                    t = rng.random(); h = 3.6 if t < .1 and zona < 15 else rng.choice((6.8, 7.4, 10)) if t < .45 else min(max(zona*rng.uniform(.55, 1.1), 7), 46)
                    if es in (4, 6) and h > 14: es = rng.choice((1, 2))
                    mias.append((z, h, es)); puestas.append(z); cubierto += w; break
        if mias: nuevas += mias
        if largo and cubierto > .35*largo: borrar.append(q)
    print('lotes nuevos', len(nuevas), 'tapias reemplazadas', len(borrar))
    for q in borrar: hu[q, 1] = 0; hu[q, 7] = 0
    nuevas.sort(key=lambda t: (int(t[0].centroid.y//110), int(t[0].centroid.x//110))); H = []; C = []; RF = []; base = len(hu); nc, nr = len(cu), len(A['roofs']); ult = None
    for j, (z, h, es) in enumerate(nuevas):
        p = [tuple(x) for x in z.exterior.coords[:-1]]; ar = sum(p[i][0]*p[(i+1) % 4][1]-p[(i+1) % 4][0]*p[i][1] for i in range(4)); f = [1, 0, 0, 0]
        if ar > 0: p = [p[1], p[0], p[3], p[2]]
        idx = [0, 1, 2, 0, 2, 3]; H.append(struct.pack('<IIfIIIII', nc+len(C), 4, h, es, rng.randrange(65536), 0, nr+len(RF), 6)); RF += [nc+len(C)+i for i in idx]; C += [struct.pack('<ffI', *p[i], f[i]) for i in range(4)]
        k = (int(z.centroid.y//110), int(z.centroid.x//110))
        if k != ult: d['sectores'].append([base+j, 0, 1e9, 1e9, -1e9, -1e9, 0]); ult = k
        S = d['sectores'][-1]; b = z.bounds; S[1] = base+j+1; S[2] = round(min(S[2], b[0]), 1); S[3] = round(min(S[3], b[1]), 1); S[4] = round(max(S[4], b[2]), 1); S[5] = round(max(S[5], b[3]), 1); S[6] = round(max(S[6], h), 1)
    todas = [c for i, c in enumerate(casas) if i not in set(borrar)]+[z for z, *_ in nuevas]; TT = STRtree(todas); cerca_casa = lambda p, m: len([j for j in TT.query(p.buffer(m)) if todas[j].distance(p) < m]) > 0
    A['houses'] = np.frombuffer(hu.tobytes()+b''.join(H), '<u4').reshape(-1, 8); A['corners'] = np.frombuffer(cu.tobytes()+b''.join(C), '<u4').reshape(-1, 3); A['roofs'] = np.concatenate([A['roofs'], np.array(RF, '<u4').reshape(-1, 1)])

    # ── Bares y boliches: frentes con vereda ancha, cerca de los recorridos ──
    frentes = []
    cu2, cf2 = A['corners'], fl(A['corners']).astype(float)
    for a0, c0 in A['houses'][:, :2]:
        for k in range(c0):
            if cu2[a0+k, 2] != 1: continue
            p, q = cf2[a0+k, :2], cf2[a0+(k+1) % c0, :2]; L = math.hypot(*(q-p))
            if 7.5 < L < 40: m = (p+q)/2; frentes.append((m[0], m[1], math.atan2(q[1]-p[1], q[0]-p[0])+math.pi/2, L))
    rng.shuffle(frentes); bares = []; fiestas = []; semP = [Point(s['x'], s['y']) for s in sem]; TS = STRtree(semP)
    for x, y, a, L in sorted(frentes, key=lambda f: rutas.distance(Point(f[0], f[1]))+rng.random()*14):
        dr = rutas.distance(Point(x, y))
        if dr > 70: break
        c, s = math.cos(a), math.sin(a); W = min(L-1, 9); zona = Polygon([(x+c*u-s*v, y+s*u+c*v) for u, v in ((.35, -W/2), (3.3, -W/2), (3.3, W/2), (.35, W/2))])
        if not alto.contains(zona) or solo.distance(zona) < .9 or zr.intersects(zona) or G['pasto'].intersects(zona) or any(zona.contains(semP[j]) for j in TS.query(zona)) or any(todas[j].intersection(zona).area > .05 for j in TT.query(zona)): continue
        m = lambda l, k: all(math.hypot(o['x']-x, o['y']-y) > k for o in l)
        if m(fiestas, 330) and m(bares, 25) and dr < 30 and L > 9: fiestas.append(dict(x=round(x, 2), y=round(y, 2), a=round(a, 3), w=round(W, 1)))
        elif m(bares, 95) and m(fiestas, 30): bares.append(dict(x=round(x, 2), y=round(y, 2), a=round(a, 3), w=round(W, 1)))
    print('bares', len(bares), 'boliches', len(fiestas)); ocup = [Polygon([(b['x']+math.cos(b['a'])*u-math.sin(b['a'])*v, b['y']+math.sin(b['a'])*u+math.cos(b['a'])*v) for u, v in ((0, -b['w']/2-.5), (3.6, -b['w']/2-.5), (3.6, b['w']/2+.5), (0, b['w']/2+.5))]) for b in bares+fiestas]; zb = unary_union(ocup+[zr]); prepare(zb)

    # ── Mobiliario: cada cosa se prueba contra la vereda, la calle, los edificios y las sendas ──
    dentro = contains(zb, points(arboles[:, 0], arboles[:, 1])); arboles = arboles[~dentro]; d['arboles'] = [round(float(v), 2) for v in arboles.ravel()]
    far = np.array(d['faroles'], float).reshape(-1, 4); df = contains(zb, points(far[:, 0], far[:, 1])); far = far[~df]; d['faroles'] = [round(float(v), 3) for v in far.ravel()]
    fijos = np.concatenate([arboles[:, :2], far[:, :2], np.array([[s['x'], s['y']] for s in sem]), np.array([[c['x'], c['y']] for c in d['carteles']])]); TF = STRtree(points(fijos)); muebles = []; rejas = {}
    def cabe(x, y, r):
        p = Point(x, y)
        if not alto.contains(p) or solo.distance(p) < r*.55+.12 or zb.distance(p) < r or sendas.distance(p) < r+1.2 or cerca_casa(p, r*.6+.5): return False
        if len([j for j in TF.query(p.buffer(r+.7)) if math.hypot(*(fijos[j]-(x, y))) < r+.6]): return False
        g = (int(x//8), int(y//8)); return all(math.hypot(m[0]-x, m[1]-y) > m[2]+r+1 for i in (-1, 0, 1) for j in (-1, 0, 1) for m in rejas.get((g[0]+i, g[1]+j), []))
    for c in d['cordones']:
        p = np.array(c, float).reshape(-1, 2); s = 0; prox = 6+rng.random()*14
        for i in range(len(p)-1):
            dx, dy = p[i+1]-p[i]; l = math.hypot(dx, dy)
            while l > .5 and s+l > prox:
                t = (prox-s)/l; x0, y0 = p[i]+(p[i+1]-p[i])*t; prox += 13+rng.random()*20; h = rng.random(); k = 'diarios' if h < .06 else 'kiosco_flores' if h < .09 else 'contenedor' if h < .2 else 'cesto' if h < .6 else 'cable_poste' if h < .68 else 'bolardo' if h < .85 else 'banco'; r = MUEBLES[k]
                for sg in (1, -1):
                    nx, ny = dy/l*sg, -dx/l*sg; o = r*.62+.35; x, y = x0+nx*o, y0+ny*o
                    if cabe(x, y, r): muebles.append([k, round(x, 2), round(y, 2), round(math.atan2(-ny, -nx), 3)]); rejas.setdefault((int(x//8), int(y//8)), []).append((x, y, r)); break
            s += l
    print('muebles', len(muebles), 'en la calle', sum(solo.contains(Point(m[1], m[2])) for m in muebles))

    # ── Desvíos: para cada recorrido, cuadras que se pueden cortar y por dónde se rodea ──
    sal = [[] for _ in nod]
    for e in range(len(ed)):
        for dr in (0, 1):
            if carriles(e, dr): sal[int(ed[e][0] if dr == 0 else ed[e][1])].append((e, dr))
    def tramo(e, dr):
        L = linea[e] if dr == 0 else LineString(list(linea[e].coords)[::-1]); w = float(ef[e][5]); o = 0 if ed[e][7] == 1 else w/4
        a, b = int(ed[e][0] if dr == 0 else ed[e][1]), int(ed[e][1] if dr == 0 else ed[e][0]); ra, rb = min(nf[a][3]+2.5, L.length*.35), min(nf[b][3]+2.5, L.length*.35); out = []
        for s in np.arange(ra, max(L.length-rb, ra+.1), 3.):
            p = L.interpolate(s); g = rumbo(L, s); out.append((p.x-math.sin(g)*o, p.y+math.cos(g)*o))
        return out, a, b
    def curva(p0, a0, p1, a1):
        """Esquina redondeada entre dos tramos."""
        det = math.cos(a0)*math.sin(a1)-math.sin(a0)*math.cos(a1); m = ((p0[0]+p1[0])/2, (p0[1]+p1[1])/2)
        if abs(det) > .2:
            t = ((p1[0]-p0[0])*math.sin(a1)-(p1[1]-p0[1])*math.cos(a1))/det
            if 0 < t < 40: m = (p0[0]+math.cos(a0)*t, p0[1]+math.sin(a0)*t)
        return [(p0[0]*(1-t)**2+m[0]*2*t*(1-t)+p1[0]*t*t, p0[1]*(1-t)**2+m[1]*2*t*(1-t)+p1[1]*t*t) for t in np.linspace(.1, .9, 9)]
    for r in recs:
        L = r['L2']; en = []; r['desvios'] = []
        for e in range(len(ed)):
            for dr in (0, 1):
                if not carriles(e, dr): continue
                p, a, b = tramo(e, dr)
                if len(p) < 4: continue
                l = LineString(p); s0, s1 = L.project(Point(p[0])), L.project(Point(p[-1]))
                if s1-s0 > l.length*.8 and s1-s0 < l.length*1.3 and max(L.distance(Point(q)) for q in p[1:-1:2] or p) < 7: en.append((s0, s1, e, dr, a, b))
        en.sort(); nodr = {}
        for s0, s1, e, dr, a, b in en: nodr.setdefault(a, (s0, e, dr))
        for s0, s1, e, dr, a, b in en:
            if s0 < 130 or s1 > L.length-150 or s1-s0 < 35: continue
            an0 = rumbo(L, max(s0-12, 0)); cola = [(0, a, an0, ())]; visto = set(); sol = None
            prohib = {x[2] for x in en if s0-1 <= x[0] <= s0+10 or abs(x[0]-s0) < 1}
            while cola:
                c, n_, g, cam = heapq.heappop(cola)
                if c > 900: break
                if cam and n_ in nodr and nodr[n_][0] >= s1-3 and nodr[n_][0] < s0+520 and abs(turn(rumbo(L, min(nodr[n_][0]+6, L.length))-g)) < 2.0: sol = (c, n_, g, cam); break
                if (n_, cam[-1] if cam else None) in visto: continue
                visto.add((n_, cam[-1] if cam else None))
                for e2, d2 in sal[n_]:
                    if e2 in prohib or e2 == e or ef[e2][5] < 5.2 or (cam and cam[-1][0] == e2): continue
                    p2, a2, b2 = tramo(e2, d2)
                    if len(p2) < 3: continue
                    g0 = math.atan2(p2[1][1]-p2[0][1], p2[1][0]-p2[0][0]); g1 = math.atan2(p2[-1][1]-p2[-2][1], p2[-1][0]-p2[-2][0]); v = abs(turn(g0-g))
                    if v > 2.0: continue
                    heapq.heappush(cola, (c+linea[e2].length+v*25, b2, g1, cam+((e2, d2),)))
            if not sol: continue
            c, fin, g, cam = sol; sE = max(s0-float(nf[a][3])-4, 1); sS = nodr[fin][0]+4; pi = L.interpolate(sE); P = [(pi.x, pi.y)]; ga = rumbo(L, sE); cr = []; largo = 0
            for e2, d2 in cam:
                p2, a2, b2 = tramo(e2, d2); g0 = math.atan2(p2[1][1]-p2[0][1], p2[1][0]-p2[0][0]); P += curva(P[-1], ga, p2[0], g0)+p2; ga = math.atan2(p2[-1][1]-p2[-2][1], p2[-1][0]-p2[-2][0]); n2, gr, sp, _ = punta(e2, d2)
                if nod[n2][2] == 1: cr.append([round(max(LineString(P).length-2.3, 0), 1), n2, gr])
            pf = L.interpolate(sS); P += curva(P[-1], ga, (pf.x, pf.y), rumbo(L, sS))+[(pf.x, pf.y)]; lp = LineString(P); par = [i for i, q in enumerate(r['paradas']) if sE-6 < L.project(Point(q['x'], q['y'])) < sS+6]
            if len(par) > 1 or lp.length > 950 or casas_cruza(lp, todas, TT): continue
            m = (s0+s1)/2; k = L.interpolate(max(s0+14, sE+16)); r['desvios'].append(dict(s0=round(sE, 1), s1=round(sS, 1), p=[round(v, 2) for q in P for v in q], cruces=cr, saltea=par, cuadra=e, corte=[round(k.x, 2), round(k.y, 2), round(rumbo(L, s0+14), 3), round(float(ef[e][5]), 1)], fondo=round(s1-s0, 1), extra=round(lp.length-(sS-sE), 0)))
        # Repartidos: como mucho uno cada 250 metros, los más cortos primero.
        q = sorted(r['desvios'], key=lambda v: v['extra']); el = []
        for v in q:
            if all(abs(v['s0']-o['s0']) > 200 for o in el): el.append(v)
        r['desvios'] = sorted(el, key=lambda v: v['s0']); print('  desvíos', r['n'], [(v['s0'], v['extra'], v['saltea']) for v in r['desvios']])
        # Lugares para eventos que ocupan un carril o pasan en la vereda.
        r['lugares'] = []
        for s in np.arange(110, L.length-110, 12.):
            if any(-34 < s-L.project(r['L'].interpolate(c[0])) < 30 for c in r['cruces']) or any(abs(s-L.project(Point(q['x'], q['y']))) < 42 for q in r['paradas']) or abs(turn(rumbo(L, s-14)-rumbo(L, s+14))) > .1: continue
            p = L.interpolate(s); a = rumbo(L, s); der = next((o for o in np.arange(.5, 14, .25) if not solo.contains(Point(p.x-math.sin(a)*o, p.y+math.cos(a)*o))), 14); izq = next((o for o in np.arange(.5, 16, .25) if not solo.contains(Point(p.x+math.sin(a)*o, p.y-math.cos(a)*o))), 16)
            r['lugares'].append([round(s, 1), round(float(der), 2), round(float(izq), 2)])
    print('sin semáforo enfrente:', sin, 'aproximaciones sin el de lejos', faltan, 'total', len(sem))
    for r in recs:
        for v in r['desvios']:
            l = LineString(np.array(v['p']).reshape(-1, 2))
            for s, n2, gr in v['cruces']: enfrente(l, s, n2, gr)

    # ── Salida ──
    d['bares'], d['fiestas'], d['muebles'] = bares, fiestas, muebles; sem.sort(key=lambda s: (s['x']//60, s['y'])); d['semaforos'] = sem; A['lights'] = np.array([[s['n'], s['g']] for s in sem], '<u4'); sR = []
    for r, o in zip(recs, d['recorridos']):
        L = r['L2']; ps = list(L.coords); s = 0; P = [round(ps[0][0], 2), round(ps[0][1], 2), 0]
        for a, b in zip(ps, ps[1:]): s += math.hypot(b[0]-a[0], b[1]-a[1]); P += [round(b[0], 2), round(b[1], 2), round(s, 2)]
        for q in r['paradas']: q['s'] = round(L.project(Point(q['x'], q['y'])), 1)
        o.update(p=P, paradas=r['paradas'], cruces=[[round(L.project(r['L'].interpolate(c[0])), 1), c[1], c[2]] for c in r['cruces']], desvios=r['desvios'], lugares=r['lugares'])
        o['paradas'].sort(key=lambda q: q['s'])
    # Postes: fuera los semáforos viejos, los árboles y faroles sacados; adentro los semáforos nuevos.
    K = np.concatenate([arboles[:, :2], far[:, :2]]); TK2 = STRtree(points(K)); keep = np.array([len(TK2.query(Point(p[0], p[1]).buffer(.4))) > 0 for p in postes]); po = np.concatenate([postes[keep], np.array([[s['x'], s['y'], .14] for s in sem])]).astype('<f4'); viejo = A['posts']; A['posts'] = po.view('<u4').reshape(-1, 3)
    # La grilla de choques se rehace con los postes nuevos.
    dims = np.frombuffer(cab[:128], '<f4'); x0, y0, t, nx, ny = [float(v) for v in dims[:5]]; celdas = [[] for _ in range(int(nx)*int(ny))]; c0, it = A['cell0'].ravel(), A['items'].ravel()
    for k in range(int(nx)*int(ny)): celdas[k] = [int(v) for v in it[c0[k]:c0[k+1]] if not v & 0x80000000]
    for i, p in enumerate(po):
        for u in (-.5, .5):
            for v in (-.5, .5):
                k = int((p[1]+v-y0)//t)*int(nx)+int((p[0]+u-x0)//t); z = 0x80000000 | i
                if 0 <= k < len(celdas) and z not in celdas[k]: celdas[k].append(z)
    A['items'] = np.array([v for c in celdas for v in c], '<u4').reshape(-1, 1); A['cell0'] = np.concatenate([[0], np.cumsum([len(c) for c in celdas])]).astype('<u4').reshape(-1, 1)
    for k in SP: d['tam'][k][0] = len(A[k])
    cnt = np.frombuffer(cab[128:], '<u4').copy()
    for i, k in enumerate(SP): cnt[i] = len(A[k]) if k not in ('out0', 'cell0') else cnt[i]
    if 'curb0' in SP: cnt[list(SP).index('curb0')] = np.frombuffer(cab[128:], '<u4')[list(SP).index('curb0')]
    b = cab[:128]+cnt.tobytes()+b''.join(A[k].astype('<u4').tobytes() for k in SP)
    with open(f'{SAL}/{n}.bin.gz', 'wb') as f: f.write(gzip.compress(b, 9, mtime=0))
    json.dump(d, open(f'{SAL}/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('listo', {k: len(A[k]) for k in ('houses', 'posts', 'lights', 'items')})

def casas_cruza(l, todas, T): return any(todas[j].intersects(l) for j in T.query(l))
for n in ('centro', 'almagro'): mapa(n)
