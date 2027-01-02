"""Arma la ciudad que sigue afuera de los recorridos: calles con nombre y altura, y manzanas.
Sale del callejero de Buenos Aires Data (GCBA, CC BY 2.5 AR). El mapa detallado no se toca: la ciudad empieza donde termina.
Uso: python3 herramientas/ciudad.py CARPETA_CALLEJERO web/datos
CARPETA_CALLEJERO trae calles.js y alturas.js (github.com/annatchijova/perimetro-reproducible, MIT)."""
import sys, json, re, math, gzip, collections
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union, substring
from shapely import STRtree
ENT, SAL = sys.argv[1], sys.argv[2]
LA, LO = -34.603722, -58.381592; KX, KY = math.cos(math.radians(LA))*111198.4, 110955.
VER = 4.  # ancho de la vereda
def lee(f): t = open(f'{ENT}/{f}').read(); return json.loads(re.sub(r',\s*\]', ']', t[t.index('['):t.rindex(']')+1]))
CAL, ALT = lee('calles.js'), lee('alturas.js')
TIL = {'TUNEL':'Túnel','FELIX':'Félix','ARAOZ':'Aráoz','PITAGORAS':'Pitágoras','LARRAZABAL':'Larrazábal','GUALEGUAYCHU':'Gualeguaychú','JURAMENTO':'Juramento','NUÑEZ':'Núñez','ALVEAR':'Alvear','PERON':'Perón','MARTIN':'Martín','JOSE':'José','GARCIA':'García','GONZALEZ':'González','FERNANDEZ':'Fernández','RODRIGUEZ':'Rodríguez','LOPEZ':'López','MARTINEZ':'Martínez','PEREZ':'Pérez','HERNANDEZ':'Hernández','SUAREZ':'Suárez','RAMIREZ':'Ramírez','CORDOBA':'Córdoba','TUCUMAN':'Tucumán','ENTRE RIOS':'Entre Ríos','RIOS':'Ríos','MEXICO':'México','PARANA':'Paraná','JUJUY':'Jujuy','SAENZ':'Sáenz','OLIVERA':'Olivera','JULIAN':'Julián','SEBASTIAN':'Sebastián','RAMON':'Ramón','MARIA':'María','SARMIENTO':'Sarmiento','ANGEL':'Ángel','ALVAREZ':'Álvarez','GALLARDO':'Gallardo','INDEPENDENCIA':'Independencia','UNION':'Unión','ASUNCION':'Asunción','CONSTITUCION':'Constitución','REPUBLICA':'República','MEDICO':'Médico','BOGOTA':'Bogotá','YAPEYU':'Yapeyú','ITUZAINGO':'Ituzaingó','HIPOLITO':'Hipólito','BARTOLOME':'Bartolomé','MALABIA':'Malabia','DIAZ':'Díaz','VELEZ':'Vélez','GOMEZ':'Gómez','NUNEZ':'Núñez','IBANEZ':'Ibáñez','PENA':'Peña','ESPANA':'España'}
def titulo(n):
    n = re.sub(r'\.(?=\S)', '. ', n.strip()); n = re.sub(r'^(.*?),? AV\.?$', r'AV. \1', n); n = re.sub(r'^PJE\.? ', 'PASAJE ', n); o = []
    for i, p in enumerate(n.split()):
        o.append(TIL.get(p) or (p.lower() if i and not (i == 1 and o[0] in ('Av.', 'Pasaje')) and p in ('DE','DEL','LA','LAS','LOS','Y','EL','E') else p if re.fullmatch(r'[IVX]+', p) else '.'.join(q[:1]+q[1:].lower() for q in p.split('.'))))
    return ' '.join(o)
MALO = re.compile(r'^(AU\b|AU\.|AUTOPISTA|SENDERO|PASILLO|SIN NOMBRE|PUENTE PEAT|PEATONAL)|FERROV')
calles = []
for (n, p), a in zip(CAL, ALT):
    if MALO.search(n): continue
    q = [((x-LO)*KX, -(y-LA)*KY) for x, y in p]; q = [q[0]]+[b for a_, b in zip(q, q[1:]) if math.dist(a_, b) > .3]
    if len(q) < 2: continue
    L = LineString(q).simplify(.25)
    if L.length < 4: continue
    al = [v for v in a[2:6] if v]; calles.append(dict(n=titulo(n), L=L, lo=min(al) if al else 0, hi=max(al) if al else 0, av=bool(re.match(r'AV\b|AV\.|DIAGONAL|PASEO COLON|BV', n)), ps=bool(re.match(r'(PASAJE|PJE)', n)), gp='GRAL PAZ' in n))
print('cuadras', len(calles), 'km', round(sum(c['L'].length for c in calles)/1000))

SP = dict(nodes=5,edges=10,epts=3,out0=1,outs=1,segs=5,posts=3,cell0=1,items=1,curb0=1,cpts=3,slots=4,lights=2,route=3,halts=4,crosses=3,houses=8,corners=3)
def viejo(n):
    d = json.load(open(f'{SAL}/{n}.json')); b = gzip.open(f'{SAL}/{n}.bin.gz').read(); A = {}; p = 256
    for k in SP: c = d['tam'][k][0]*SP[k]*4; A[k] = np.frombuffer(b[p:p+c], '<u4').reshape(-1, SP[k]); p += c
    f = {k: v.view('<f4') for k, v in A.items()}; G = []
    for k in ('calzada','empedrado','vereda','pasto','plazoleta','agua'):
        v = np.array(d[k]['v'], float).reshape(-1, 2); G += [Polygon(t) for t in v[np.array(d[k]['i'], int).reshape(-1, 3)]] if len(v) else []
    G += [Polygon(f['corners'][h[0]:h[0]+h[1], :2].astype(float)).buffer(0) for h in A['houses'] if h[1] > 2]
    F = unary_union([g.buffer(.6, quad_segs=1) for g in G]).buffer(9, quad_segs=2).buffer(-9.3, quad_segs=2)
    F = unary_union([Polygon(g.exterior) for g in (F.geoms if hasattr(F, 'geoms') else [F]) if g.area > 2000]); gr = collections.Counter(A['edges'][:, :2].ravel().tolist())
    E = [dict(a=int(e[0]), b=int(e[1]), w=float(f['edges'][i][5]), c=int(e[6]), m=int(e[7]), L=LineString(f['epts'][e[2]:e[2]+e[3], :2].astype(float))) for i, e in enumerate(A['edges'])]
    return d, F, E, f['nodes'][:, :2].astype(float), gr
VIE = {n: viejo(n) for n in ('centro', 'almagro')}
# Ancho, carriles y mano de cada calle: los del mapa detallado valen para toda la calle.
de = collections.defaultdict(list); T = STRtree([c['L'] for c in calles])
for n, (d, F, E, N, gr) in VIE.items():
    for e in E:
        if e['L'].length < 25: continue
        m = e['L'].interpolate(.5, True); j = min(T.query(m.buffer(14)), key=lambda j: calles[j]['L'].distance(m), default=None)
        if j is None or calles[j]['L'].distance(m) > 9: continue
        a, b = np.array(e['L'].coords[0]), np.array(e['L'].coords[-1]); u = (b-a)/max(np.hypot(*(b-a)), .1); c = calles[j]['L']; s = c.project(m); p, q = c.interpolate(max(s-4, 0)), c.interpolate(min(s+4, c.length)); v = np.array([q.x-p.x, q.y-p.y]); v /= max(np.hypot(*v), .1)
        if abs(u@v) > .9: de[calles[j]['n']].append((e['w'], e['c'], e['m'], u, v@u))
reg = {}
for n, l in de.items():
    w = float(np.median([q[0] for q in l])); m = round(np.mean([q[2] for q in l])); reg[n] = (w, int(np.median([q[1] for q in l])), m, np.sum([q[3] for q in l], 0) if m else None)
def azar(t): return sum(ord(c)*(i*7+3) for i, c in enumerate(t)) % 9973
for c in calles:
    r = reg.get(c['n']); a, b = c['L'].coords[0], c['L'].coords[-1]; u = np.array([b[0]-a[0], b[1]-a[1]])
    if c['gp']: c.update(w=13.5, c=4, m=1); g = None
    elif r: c.update(w=min(max(r[0], 5.2), 24 if c['av'] else 11), c=max(r[1], 1), m=r[2]); g = r[3]
    elif c['av']: c.update(w=14.5, c=4, m=0); g = None
    elif c['ps']: c.update(w=5.4, c=1, m=1); g = None
    else: c.update(w=7.4, c=2, m=1); g = None
    if c['m'] and not c['gp']:
        if g is None: k = azar(c['n']); g = np.array([1., .3] if abs(u[0]) > abs(u[1]) else [.3, 1.])*(1 if k % 2 else -1)
        if u@g < 0: c['L'] = LineString(list(c['L'].coords)[::-1]); c['lo'], c['hi'] = c['hi'], c['lo']
TODO = unary_union([c['L'].buffer(c['w']/2, quad_segs=3) for c in calles])
REG = unary_union([c['L'].buffer(75, quad_segs=2) for c in calles]).buffer(60, quad_segs=2).buffer(-60, quad_segs=2); REG = max(REG.geoms, key=lambda g: g.area) if hasattr(REG, 'geoms') else REG; REG = Polygon(REG.exterior); BOR = REG.exterior
def sin_huecos(p):
    """Parte una manzana con agujeros en dos, para que cada una sea un contorno simple."""
    if not p.interiors: return [p]
    c = Polygon(p.interiors[0]).representative_point(); x0, y0, x1, y1 = p.bounds; o = []
    for m in (shapely.box(x0-1, y0-1, c.x, y1+1), shapely.box(c.x, y0-1, x1+1, y1+1)):
        for g in partes(p.intersection(m)): o += sin_huecos(g)
    return o
def partes(g): return [q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and q.area > 12]
def manzanas(zona, calle):
    o = []
    for g in partes(zona.difference(calle)):
        for h in partes(g.buffer(-VER, join_style='mitre', mitre_limit=2).simplify(.3)):
            for q in sin_huecos(h):
                q = shapely.geometry.polygon.orient(q.simplify(.3), -1)
                if len(q.exterior.coords) > 3 and q.area > 12: o.append(q)
    return o
M = manzanas(REG, TODO); M.sort(key=lambda p: (int(p.centroid.y//300), p.centroid.x)); print('manzanas', len(M), 'puntos', sum(len(p.exterior.coords)-1 for p in M))
verde = lambda p: 1 if p.area > 33000 else 0
orilla = lambda p: 2 if p.buffer(6).intersects(BOR) else 0
MB = [verde(p) | orilla(p) for p in M]; print('verdes', sum(b & 1 for b in MB), 'orilla', sum(b >> 1 for b in MB))

class Sal:
    def __init__(s): s.b = bytearray()
    def u(s, v):
        v = int(v)
        while v > 127: s.b.append(v & 127 | 128); v >>= 7
        s.b.append(v)
    def i(s, v): v = int(v); s.u(v*2 if v >= 0 else -v*2-1)
def escribe_m(s, l):
    s.u(len(l)); x = y = 0
    for p, f in l:
        c = [(round(a*10), round(b*10)) for a, b in list(p.exterior.coords)[:-1]]; s.u(len(c)); s.u(f)
        for a, b in c: s.i(a-x); s.i(b-y); x, y = a, b
NOM = sorted({c['n'] for c in calles}); IN = {n: i for i, n in enumerate(NOM)}
def escribe_c(s, l, fijos=()):
    """`l`: calles; `fijos`: puntas del mapa viejo {(x, y): nodo}. Los nodos nuevos siguen después de los viejos."""
    nod = {}; S = []; gr = collections.Counter()
    def nodo(p):
        k = (round(p[0]*2), round(p[1]*2))
        for dx in (0, -1, 1):
            for dy in (0, -1, 1):
                if (k[0]+dx, k[1]+dy) in nod: return nod[k[0]+dx, k[1]+dy]
        nod[k] = len(S); S.append(p); return len(S)-1
    for p in fijos: nod[round(p[0]*2), round(p[1]*2)] = len(S); S.append(p)
    l = sorted(l, key=lambda c: (int(c['L'].coords[0][1]//400), c['L'].coords[0][0])); E = [(nodo(c['L'].coords[0]), nodo(c['L'].coords[-1]), c) for c in l]
    s.u(len(S)); x = y = 0
    for p in S: a, b = round(p[0]*10), round(p[1]*10); s.i(a-x); s.i(b-y); x, y = a, b
    s.u(len(E)); pa = pn = 0
    for a, b, c in E:
        s.i(a-pa); s.i(b-a); pa = a; s.i(IN[c['n']]-pn); pn = IN[c['n']]; s.u(c['m'] | c['c'] << 1 | (64 if c['av'] else 0) | (128 if c['gp'] else 0)); s.u(round(c['w']*10)); s.u(c['lo']); s.i(c['hi']-c['lo'])
        q = [(round(u*10), round(v*10)) for u, v in c['L'].coords]; s.u(len(q)-2); X, Y = q[0]
        for u, v in q[1:-1]: s.i(u-X); s.i(v-Y); X, Y = u, v
    return S, E
TM = STRtree(M)
for n, (d, F, E, N, gr) in VIE.items():
    puntas = [i for i in range(len(N)) if gr.get(i, 0) == 1]; PP = np.array([N[i] for i in puntas]); usados = set(); l = []; Fi = F.buffer(-4)
    out = {}  # dirección de salida de cada punta
    for e in E:
        for k, o in ((0, e['a']), (-1, e['b'])):
            if gr[o] == 1: c = e['L'].coords; a, b = (c[0], c[1]) if k == 0 else (c[-1], c[-2]); u = np.array([a[0]-b[0], a[1]-b[1]]); out[o] = u/max(np.hypot(*u), .01)
    for c in calles:
        if not c['L'].intersects(Fi): l.append(c); continue
        for g in (lambda q: q.geoms if hasattr(q, 'geoms') else [q])(c['L'].difference(Fi)):
            if g.geom_type != 'LineString' or g.length < 7: continue
            p = list(g.coords); corte = []
            for k in (0, -1):
                if Point(p[k]).distance(Fi) > .5: continue
                corte.append(k); D = np.hypot(*(PP-np.array(p[k])).T); q = None
                v = np.array(p[1 if k == 0 else -2])-np.array(p[k]); v /= max(np.hypot(*v), .01)
                for j in np.argsort(D)[:6]:
                    if D[j] < 34 and abs(out[puntas[j]]@v) > .8: q = j; break
                if q is not None:
                    e_ = PP[q]; w_ = e_-np.array(p[k])
                    if abs(w_@v) < 34 and abs(w_[0]*v[1]-w_[1]*v[0]) < 15 and not (len(p) == 2 and g.length < 12): p[k] = tuple(e_); usados.add(q)
            if len(corte) == 2 and g.length < 25: continue
            L = LineString(p)
            if L.length < 5: continue
            t = [c['L'].project(Point(q))/c['L'].length for q in (p[0], p[-1])]; l.append({**c, 'L': L, 'lo': round(c['lo']+(c['hi']-c['lo'])*t[0]), 'hi': round(c['lo']+(c['hi']-c['lo'])*t[1])})
    # Solo lo que queda unido al mapa o a la red grande.
    par = {}
    def raiz(a):
        while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
        return a
    K = lambda p: (round(p[0]), round(p[1]))
    for c in l: par[raiz(K(c['L'].coords[0]))] = raiz(K(c['L'].coords[-1]))
    for j in usados: par[raiz(K(PP[j]))] = raiz('mapa')
    cu = collections.Counter(raiz(K(c['L'].coords[0])) for c in l); l = [c for c in l if cu[raiz(K(c['L'].coords[0]))] > 25 or raiz(K(c['L'].coords[0])) == raiz('mapa')]
    fijos = [tuple(PP[j]) for j in sorted(usados)]; nuevas = unary_union([c['L'].buffer(c['w']/2, quad_segs=3) for c in l if c['L'].distance(F) < 260])
    toca = sorted(int(i) for i in TM.query(F.buffer(30), predicate='intersects')); zona = unary_union([M[i].buffer(VER+.5, join_style='mitre') for i in toca]+[TODO.intersection(F.buffer(60))]).intersection(F.buffer(400)).intersection(REG).difference(F)
    nm = [(p, verde(p) if p.area > 33000 else 0) for p in manzanas(zona, nuevas.union(F.buffer(-VER+.3)))]
    # El lado pegado al mapa viejo no necesita vereda: la resta ya la dejó contra las casas.
    # Que se pueda llegar a todos lados y volver: donde las manos supuestas encierran una cuadra, pasa a doble mano.
    from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import connected_components
    l = [dict(c) for c in l]; ids = {}; nd = lambda p: ids.setdefault(K2(p), len(ids)); K2 = lambda p: (round(p[0]*2), round(p[1]*2))
    def une(p):
        k = K2(p)
        for dx in (0, -1, 1):
            for dy in (0, -1, 1):
                if (k[0]+dx, k[1]+dy) in ids: return ids[k[0]+dx, k[1]+dy]
        return nd(p)
    dn = [nd(N[i]) for i in range(len(N))]; fx = [(dn[e['a']], dn[e['b']], e['m']) for e in E]; ab = [(une(c['L'].coords[0]), une(c['L'].coords[-1])) for c in l]
    for vez in range(14):
        I = [a for a, b, m in fx]+[b for a, b, m in fx if not m]+[a for a, b in ab]+[b for (a, b), c in zip(ab, l) if not c['m']]; J = [b for a, b, m in fx]+[a for a, b, m in fx if not m]+[b for a, b in ab]+[a for (a, b), c in zip(ab, l) if not c['m']]
        k, lab = connected_components(csr_matrix((np.ones(len(I)), (I, J)), (len(ids), len(ids))), connection='strong'); ma = np.bincount(lab).argmax(); cam = 0
        for (a, b), c in zip(ab, l):
            if c['m'] and (lab[a] == ma) != (lab[b] == ma): c['m'] = 0; c['c'] = max(2, c['c']); cam += 1
        if not cam: break
    print(n, 'esquinas a las que se llega', round(float((lab == ma).mean()), 4), 'doble mano', sum(not c['m'] for c in l))
    s = Sal(); s.u(len(fijos))
    for j in sorted(usados): s.u(puntas[j])
    S, EE = escribe_c(s, l, fijos); quedan = [i for i in range(len(M)) if i not in set(toca)]; escribe_m(s, [(M[i], MB[i]) for i in quedan]+nm)
    nj = json.dumps(NOM, ensure_ascii=False, separators=(',', ':')).encode(); raw = len(nj).to_bytes(4, 'little')+nj+bytes(s.b); z = gzip.compress(raw, 9); open(f'{SAL}/ciudad_{n}.bin.gz', 'wb').write(z)
    print(n, 'puntas', len(puntas), 'unidas', len(usados), 'nodos', len(S), 'cuadras', len(EE), 'puntos', sum(len(e[2]['L'].coords) for e in EE), 'manzanas', len(quedan)+len(nm), 'KB', len(z)//1024)
    import pickle; pickle.dump((F, l, [M[i] for i in quedan]+[p for p, _ in nm], PP, usados), open(f'/tmp/ciudad_{n}.pkl', 'wb'))
