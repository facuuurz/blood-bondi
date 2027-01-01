"""Dibuja las fachadas de Buenos Aires: cada una se arma con piezas que tienen altura, y de ahí salen el color con su
sombra, el relieve, la máscara de vidrio y las luces de noche. Uso: python3 herramientas/fachadas.py ORIGINALES web/datos"""
import sys, json, math, random, numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, zoom, median_filter, map_coordinates
ENT, SAL = sys.argv[1:3]; N = 2048; rs = np.random.default_rng(5)
def hexa(c): return np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], float)/255
def ruido(e, sem=0):
    """Ruido suave que se repite en los bordes; `e` es el tamaño de la mancha en píxeles."""
    k = max(4, N//e); g = np.random.default_rng(sem).normal(size=(k, k)); g = np.pad(g, 2, mode='wrap'); y = np.linspace(2, k+2, N, endpoint=False); v = map_coordinates(g, np.meshgrid(y, y, indexing='ij'), order=3); return v/v.std()
GRANO = sum(ruido(e, e)*p for e, p in ((3, .5), (8, .35), (22, .3))); MANCHA = ruido(300, 1)*.6+ruido(120, 2)*.4; CHORRO = np.repeat(ruido(26, 3)[:1], N, 0)

class Frente:
    def __init__(s, W, H, pared, sem=1, textura=.018):
        s.W, s.H, s.kx, s.ky = W, H, N/W, N/H; s.r = random.Random(sem); s.z = np.zeros((N, N)); s.c = np.ones((N, N, 3))*hexa(pared); s.v = np.zeros((N, N)); s.ru = np.full((N, N), .82); s.e = np.zeros((N, N, 3)); s.t = np.full((N, N), textura); s.pared = pared
    def zona(s, x0, y0, x1, y1):
        """Índices de un rectángulo en metros, con y hacia arriba; da la vuelta en los costados."""
        a, b = int(round(x0*s.kx)), max(int(round(x1*s.kx)), int(round(x0*s.kx))+1); c, d = int(round((s.H-y1)*s.ky)), max(int(round((s.H-y0)*s.ky)), int(round((s.H-y1)*s.ky))+1); return np.ix_(np.arange(c, d) % N, np.arange(a, b) % N)
    def caja(s, x0, y0, x1, y1, z=None, c=None, ru=None, v=None, e=None, t=None, suma=None):
        q = s.zona(x0, y0, x1, y1)
        if z is not None: s.z[q] = z
        if suma is not None: s.z[q] += suma
        if c is not None: s.c[q] = hexa(c) if isinstance(c, str) else c
        if ru is not None: s.ru[q] = ru
        if v is not None: s.v[q] = v
        if e is not None: s.e[q] = e
        if t is not None: s.t[q] = t
    def forma(s, x0, y0, x1, y1, f, **k):
        """Como `caja`, pero solo donde f(u, v) es verdadero, con u y v de 0 a 1."""
        q = s.zona(x0, y0, x1, y1); h, w = len(q[0]), len(q[1].ravel()); v, u = np.meshgrid(1-(np.arange(h)+.5)/h, (np.arange(w)+.5)/w, indexing='ij'); m = f(u, v)
        for a, val in ((s.z, k.get('z')), (s.v, k.get('v')), (s.ru, k.get('ru')), (s.t, k.get('t'))):
            if val is not None: b = a[q]; b[m] = val; a[q] = b
        for a, val in ((s.c, k.get('c')), (s.e, k.get('e'))):
            if val is not None: b = a[q]; b[m] = hexa(val) if isinstance(val, str) else val; a[q] = b
    def cornisa(s, y, alto, vuelo, c=None, x0=0, x1=None):
        x1 = s.W if x1 is None else x1; n = 5
        for i in range(n): s.caja(x0, y+alto*i/n, x1, y+alto*(i+1)/n, z=vuelo*(.3+.7*(i/(n-1))**.7), c=c, t=.012)
    def sillar(s, y0, y1, fila=.42, largo=.95, hondo=.014, x0=0, x1=None):
        x1 = s.W if x1 is None else x1; y = y0; k = 0; n = max(1, round((x1-x0)/largo)); l = (x1-x0)/n
        while y < y1-.05:
            s.caja(x0, y, x1, y+.018, suma=-hondo)
            for i in range(n): x = x0+(i+(k % 2)*.5)*l; s.caja(x, y, x+.016, min(y+fila, y1), suma=-hondo)
            y += fila; k += 1
    def ladrillo(s, x0, y0, x1, y1, tonos=('#a4583c', '#b0654a', '#97503a', '#ba7355'), junta='#b9aa98'):
        q = s.zona(x0, y0, x1, y1); h, w = len(q[0]), len(q[1].ravel()); yy, xx = np.meshgrid((np.arange(h))/s.ky, (np.arange(w))/s.kx, indexing='ij'); f = (yy/.075).astype(int); X = xx+(f % 2)*.125; col = (X/.25).astype(int); m = (yy % .075 < .011) | (X % .25 < .010); T = np.array([hexa(c) for c in tonos]); i = (col*7919+f*104729+(col*f) % 13) % len(tonos); c = T[i]*(1+((col*31+f*17) % 9-4)[..., None]*.012); c[m] = hexa(junta); s.c[q] = c; b = s.z[q]; b[m] -= .008; s.z[q] = b; s.t[q] = .03
    def ventana(s, x, y, w, h, marco='#e9e6de', hojas=2, persiana=None, baja=0., arco=False, hondo=.2, travesano=True, cortina=None, luz=None):
        """Abertura con su marco, vidrio, cortina y persiana de enrollar bajada una parte."""
        r = s.r; z0 = -hondo; f = (lambda u, v: True if not arco else (v < 1-.5*w/h) | (((u-.5)*w)**2+((v-(1-.5*w/h))*h)**2 < (w/2)**2))
        g = lambda u, v: np.ones_like(u, bool) if not arco else f(u, v)
        cie = np.array([.34, .42, .50])*r.uniform(.7, 1.25); s.forma(x, y, x+w, y+h, g, z=z0, c=marco, ru=.5, t=.004); m = .055; prende = r.random() < .5 if luz is None else luz; cal = np.array(r.choice(((1., .78, .48), (1., .86, .62), (.85, .92, 1.), (1., .70, .38))))*r.uniform(.45, 1.)
        for i in range(hojas):
            a = x+m+i*(w-m)/hojas; b = a+(w-m)/hojas-m; tr = [(y+m, y+h*.68), (y+h*.68+m, y+h-m)] if travesano and h > 1.7 else [(y+m, y+h-m)]
            for c, d in tr:
                q = lambda u, v, a=a, b=b, c=c, d=d: g((a+u*(b-a)-x)/w, (c+v*(d-c)-y)/h); s.forma(a, c, b, d, q, z=z0-.03, c=cie, ru=.08, v=1, t=0, e=cal if prende else (0, 0, 0))
                # Reflejo del cielo, en diagonal, y cortina de un lado.
                s.forma(a, c, b, d, lambda u, v, q=q: q(u, v) & (v > .55+.35*u), c=cie*1.5+.10)
        if cortina or (cortina is None and r.random() < .55):
            cw = w*r.uniform(.18, .42); co = hexa(r.choice(('#efe9dc', '#d9d2c4', '#e8dcc8', '#c9cfd4'))); q0 = s.zona(x+m, y+m, x+m+cw, y+h-m)
            n = len(q0[1].ravel()); pl = .82+.18*np.sin(np.arange(n)/n*cw*48); V = s.v[q0] > 0; c = s.c[q0]; c[V] = (co*.72*pl[None, :, None]*np.ones((len(q0[0]), 1, 1)))[V]; s.c[q0] = c; v = s.v[q0]; v[V] = .55; s.v[q0] = v
        if persiana:
            hb = h*baja+.16; n = int(hb/.055); P = hexa(persiana)
            for i in range(n): yy = y+h-(i+1)*.055; s.forma(x+.03, yy, x+w-.03, yy+.055, lambda u, v, yy=yy: g((.03+u*(w-.06))/w, (yy+v*.055-y)/h), z=-.06, c=P*(.95+.04*(i % 2)), ru=.6, v=0, t=.004, e=(0, 0, 0)); s.forma(x+.03, yy, x+w-.03, yy+.012, lambda u, v, yy=yy: g((.03+u*(w-.06))/w, (yy-y)/h), z=-.075, c=P*.62)
    def reja(s, x0, y0, x1, y1, z=.34, c='#17191c', paso=.115, firulete=True):
        for yy, g in ((y0, .035), (y1-.05, .05), (y0+(y1-y0)*.16, .022), (y0+(y1-y0)*.82, .022)): s.caja(x0, yy, x1, yy+g, z=z, c=c, ru=.5, v=0, e=(0, 0, 0), t=.002)
        n = max(2, round((x1-x0)/paso))
        for i in range(n+1): x = x0+(x1-x0)*i/n; s.caja(x-.009, y0, x+.009, y1, z=z, c=c, ru=.5, v=0, e=(0, 0, 0), t=.002)
        if firulete:
            p = (x1-x0)/max(1, round((x1-x0)/.46)); k = round((x1-x0)/p); al = (y1-y0)*.42
            for i in range(k): a = x0+i*p; s.forma(a, y0+(y1-y0)*.28, a+p, y0+(y1-y0)*.28+al, lambda u, v: np.abs(np.hypot((np.abs(u-.5)-.24)*p, (v-.5)*al)-.088) < .010, z=z+.01, c=c, v=0, e=(0, 0, 0)); s.forma(a, y0+(y1-y0)*.28, a+p, y0+(y1-y0)*.28+al, lambda u, v: np.abs(np.hypot((u-.5)*p, (v-.5)*al)-.055) < .009, z=z+.012, c=c, v=0, e=(0, 0, 0))
    def losa(s, x0, x1, y, alto=.16, vuelo=.38, c=None, mensulas=0):
        for i in range(mensulas): x = x0+(x1-x0)*(i+.5)/mensulas; s.caja(x-.09, y-.34, x+.09, y, z=vuelo*.55, c=c); s.caja(x-.07, y-.5, x+.07, y-.3, z=vuelo*.3, c=c)
        s.caja(x0, y, x1, y+alto, z=vuelo, c=c, v=0, e=(0, 0, 0)); s.caja(x0, y+alto*.7, x1, y+alto, z=vuelo+.04, c=c)
    def aire(s, x, y):
        s.caja(x, y, x+.78, y+.55, z=.30, c='#dcdcd6', ru=.5, v=0, e=(0, 0, 0), t=.004); s.forma(x+.05, y+.04, x+.53, y+.51, lambda u, v: np.hypot(u-.5, v-.5) < .47, z=.28, c='#54585a'); s.forma(x+.05, y+.04, x+.53, y+.51, lambda u, v: (np.hypot(u-.5, v-.5) < .47) & ((np.hypot(u-.5, v-.5)*14 % 1 < .22) | (np.abs(u-.5) < .02)), z=.30, c='#c9c9c4'); s.caja(x+.1, y-.12, x+.14, y, z=.2, c='#6b6b68'); s.caja(x+.64, y-.12, x+.68, y, z=.2, c='#6b6b68')
    def planta(s, x, y, alto=.55, c=('#3f6b34', '#54843f', '#2f5529')):
        for _ in range(int(60*alto)): a, b = x+s.r.gauss(0, .15), y+abs(s.r.gauss(alto*.45, alto*.26)); r = s.r.uniform(.03, .075); s.forma(a-r, b-r, a+r, b+r, lambda u, v: np.hypot(u-.5, (v-.5)*1.5) < .48, z=.30+s.r.random()*.1, c=s.r.choice(c), v=0, e=(0, 0, 0))
        s.caja(x-.15, y-.02, x+.15, y+.17, z=.3, c='#a7593a', v=0, e=(0, 0, 0))
    def listo(s, i, nombre, suciedad=.05, **j):
        z = s.z; px = (s.kx+s.ky)/2; w = dict(mode='wrap'); ao = np.ones_like(z)
        for r, f in ((.05, .5), (.18, .5), (.5, .35)): b = gaussian_filter(z, (r*s.ky, r*s.kx), **w); ao *= 1-f*np.clip((b-z)/(r*1.5+.05), 0, .75)
        som = np.zeros_like(z)   # sombra del sol: viene de arriba a la izquierda
        for k in range(1, 26): d = k*.024; som = np.maximum(som, np.clip((np.roll(z, (int(d*s.ky), int(d*.45*s.kx)), (0, 1))-z-d*.85)/.03, 0, 1))
        som = gaussian_filter(som, 3, **w); c = s.c*(1+GRANO*s.t)[..., None]; op = (1-np.clip(s.v, 0, 1)); mug = 1-suciedad*np.clip(MANCHA*.5+.35, 0, 1)*op
        salida = np.roll(gaussian_filter(np.clip(z, 0, .3), (3, 3), **w), int(.35*s.ky), 0); mug *= 1-suciedad*1.6*np.clip(CHORRO, 0, 2)*np.clip(salida*3, 0, 1)*op
        luz = (ao*.8+.2)*(1-.42*som); col = np.clip(c*(luz*mug)[..., None], 0, 1); gy, gx = np.gradient(gaussian_filter(z, 1.1, **w)); nx, ny = np.clip(-gx*s.kx*.55, -.85, .85), np.clip(gy*s.ky*.55, -.85, .85); B = rs.normal(size=(N, N))*.004
        nor = np.dstack([nx*.5+.5+B, ny*.5+.5+B, np.clip(s.ru, 0, 1), np.ones_like(nx)]); ig = lambda a, q: Image.fromarray((np.clip(a, 0, 1)*255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)
        a = f'{SAL}/fachadas/{i:02d}'; ig(col, 0).save(a+'_color.webp', quality=86, method=5); ig(nor[..., :3], 0).resize((512, 512), Image.LANCZOS).save(a+'_normal.webp', quality=88, method=5); ig(s.v, 0).resize((512, 512), Image.LANCZOS).convert('L').save(a+'_mascara.webp', quality=80); ig(s.e*np.dstack([.6+.4*gaussian_filter(s.v, 9)]*3)*(s.v > .1)[..., None], 0).resize((512, 512), Image.LANCZOS).save(a+'_noche.webp', quality=80)
        return dict(capa=f'{i:02d}', nombre=nombre, archivo=f'fachadas/{i:02d}_color.webp', normal=f'fachadas/{i:02d}_normal.webp', noche=f'fachadas/{i:02d}_noche.webp', mascara_vidrio=f'fachadas/{i:02d}_mascara.webp', ancho_m=s.W, alto_m=s.H, **j)

MAD, CRE, VER = '#8a5a33', '#d9cdb0', '#4d6a58'
def francesa(i, b):
    c = '#ddd2bb' if not b else '#d3c9b6'; n = 5 if b else 4; f = Frente(14 if b else 12, 10.5, c, 10+i); m = f.W/n; p = 3.5
    for k in range(3):
        y = k*p; f.sillar(y+.3, y+p, .44, 1.0, .008 if k else .02); f.cornisa(y+p-.34, .30, .24, '#e6dcc6'); f.caja(0, y+p-.52, f.W, y+p-.42, z=.05, c='#e0d6bf')
        for q in range(int(f.W/.22)): f.caja(q*.22, y+p-.42, q*.22+.11, y+p-.34, z=.13, c='#e6dcc6')
        for j in range(n):
            x = j*m+m/2; w, h = 1.16, 2.35; f.caja(x-w/2-.20, y+.28, x+w/2+.20, y+.28+h+.18, z=.06, c='#e8dfca'); arco = b and k == 1
            if k == 1 and not b: f.forma(x-w/2-.34, y+.28+h+.16, x+w/2+.34, y+.28+h+.50, lambda u, v: v < .25+1.3*np.sqrt(np.clip(.34-(u-.5)**2, 0, 1)), z=.17, c='#ebe2ce')
            else: f.caja(x-w/2-.30, y+.28+h+.16, x+w/2+.30, y+.28+h+.27, z=.15, c='#ebe2ce')
            f.caja(x-.13, y+.28+h-.06, x+.13, y+.28+h+.26, z=.16, c='#ece3cf'); f.ventana(x-w/2, y+.28, w, h, marco='#f2eee4', arco=arco, persiana=f.r.choice((None, None, '#cfc6b0', '#b9b3a2')), baja=f.r.choice((.15, .3, .5)), hondo=.24)
            if not (b and k == 1): f.losa(x-w/2-.28, x+w/2+.28, y+.16, .14, .36, '#e4dac4', 2); f.reja(x-w/2-.24, y+.30, x+w/2+.24, y+1.22)
            f.caja(j*m-.26, y+.1, j*m+.26, y+p-.52, z=.09, c='#e3d9c3'); f.caja(j*m-.17, y+.5, j*m+.17, y+p-.95, suma=-.03); f.caja(j*m-.32, y+p-.86, j*m+.32, y+p-.52, z=.15, c='#eae1cd')
        if b and k == 1: f.losa(0, f.W, y+.14, .16, .42, '#e4dac4', n*2); f.reja(0, y+.30, f.W, y+1.22)
    return f
def racionalista(i, deco):
    f = Frente(11.2 if deco else 12, 9, '#d8c6a0' if deco else '#e4e0d4', 20+i); p = 3
    for k in range(3):
        y = k*p
        if deco:
            for j in range(4):
                x = j*2.8+1.4; f.caja(j*2.8-.34, y, j*2.8+.34, y+p, z=.10, c='#e2d2ae'); [f.caja(j*2.8+o, y, j*2.8+o+.05, y+p, suma=-.04) for o in (-.2, -.02, .16)]
                f.caja(x-.95, y+.5, x+.95, y+2.72, z=-.04, c='#cdb98f'); [f.caja(x-.95, y+.08+q*.13, x+.95, y+.15+q*.13, z=.05, c='#e0d0ab') for q in range(3)]
                v = j in (1, 2); f.ventana(x-.72, y+(.16 if v else .78), 1.44, 2.42 if v else 1.8, marco='#3d3a34', persiana=MAD, baja=f.r.choice((.15, .35, .6, .15)))
                if v: f.losa(x-.95, x+.95, y+.02, .15, .40, '#e6d8b6'); f.reja(x-.9, y+.17, x+.9, y+1.08, firulete=False, paso=.1)
                else: f.caja(x-.86, y+.66, x+.86, y+.78, z=.09, c='#e6d8b6')
        else:
            f.caja(0, y+2.72, f.W, y+2.80, z=.07, c='#efece2'); f.caja(2.9, y+.0, 9.1, y+.14, z=.52, c='#f0ede4'); f.caja(2.9, y+.14, 9.1, y+.66, z=.48, c='#ece8dc')
            [f.caja(2.9, y+o, 9.1, y+o+.035, z=.48, c='#8f9390', ru=.35) for o in (.78, .92, 1.06)]
            for x, w in ((.6, 1.75), (3.3, 2.4), (6.3, 2.4), (9.65, 1.75)): g = x > 3 and x < 9; y1 = y+(.68 if g else .9); f.ventana(x, y1, w, y+2.5-y1, marco='#e9e7e0' if g else '#5b605c', hojas=3 if g else 2, persiana=f.r.choice((VER, '#cfc9b6', '#cfc9b6')), baja=f.r.choice((.12, .3, .5)), travesano=False); f.caja(x-.06, y1-.1, x+w+.06, y1, z=.08, c='#f0ede4') if not g else None
            if k == 1: f.aire(11.0, y+.25)
    return f
def departamentos(i, t):
    """t: 0 corrido blanco, 1 ladrillo a la vista, 2 moderno con baranda de vidrio, 3 hormigón y verde."""
    f = Frente((12, 14, 12, 12)[t], 9, ('#e9e6dd', '#b0654a', '#eef0ef', '#c8c6bf')[t], 30+i); p = 3; n = 2
    if t == 1: f.ladrillo(0, 0, f.W, 9)
    for k in range(3):
        y = k*p; m = f.W/n
        for j in range(n):
            x = j*m; z = -1.0; lado = .34; f.caja(x+lado, y+.18, x+m-lado, y+p-.02, z=-.55, c=('#d4d0c4', '#c9bfae', '#d3d6d6', '#b4b2aa')[t], t=.01)
            a = x+lado+.3; w1, w2 = m*.44, m*.24; f.ventana(a, y+.2, w1, 2.25, marco=('#f2f0ea', '#4a4038', '#2c2f31', '#dfddd6')[t], hojas=3, persiana=(None, '#d9d0ba', None, '#ddd8ca')[t], baja=f.r.choice((.1, .1, .35, .6)), travesano=False, hondo=.72); f.ventana(x+m-lado-.35-w2, y+.95, w2, 1.5, marco=('#f2f0ea', '#4a4038', '#2c2f31', '#dfddd6')[t], persiana=('#d8d2c2', '#d9d0ba', None, '#ddd8ca')[t], baja=f.r.choice((.15, .4)), travesano=False, hondo=.72)
            f.losa(x+.12, x+m-.12, y+.02, .18, .34, ('#f4f2ec', '#e8e2d5', '#fbfbfa', '#d9d7d0')[t])
            if t == 0: f.caja(x+.16, y+.20, x+m*.52, y+1.08, z=.32, c='#efece3'); f.reja(x+m*.52, y+.20, x+m-.16, y+1.10, firulete=False, paso=.11)
            elif t == 1: f.reja(x+.16, y+.20, x+m-.16, y+1.10, firulete=False, paso=.12, c='#ece8de')
            elif t == 2:
                f.caja(x+.16, y+.24, x+m-.16, y+1.12, z=.33, c=(.60, .70, .72), ru=.06, v=.72, t=0, e=(0, 0, 0)); f.forma(x+.16, y+.24, x+m-.16, y+1.12, lambda u, v: (u*3+v*.5) % 1 < .25, c=(.74, .82, .83)); [f.caja(x+.16+(m-.32)*q/4-.015, y+.2, x+.16+(m-.32)*q/4+.015, y+1.15, z=.35, c='#9aa0a2', v=0, ru=.3) for q in range(5)]; f.caja(x+.14, y+1.12, x+m-.14, y+1.16, z=.36, c='#aab0b2', v=0, ru=.3)
            else: f.caja(x+.16, y+.20, x+m-.16, y+.95, z=.34, c='#bcbab2'); [f.planta(x+.6+q*.45, y+.92, .5) for q in range(int(m/.45)-2) if f.r.random() < .7]
            if f.r.random() < .55 and t != 3: f.planta(x+m-.75-f.r.random()*.5, y+.22, f.r.uniform(.6, 1.2))
            if f.r.random() < .3: f.aire(x+m*.56, y+1.85)
            if t in (0, 1) and f.r.random() < .28: tl = f.r.choice(('#c96a2b', '#2f6b57', '#3c5f86')); [f.caja(x+.4, y+1.5+q*.1, x+m*.5, y+1.6+q*.1, z=.1+.025*(11-q), c=hexa(tl)*(1.04-.02*(q % 2)), v=0, e=(0, 0, 0)) for q in range(12)]
        if t == 2: f.caja(-.3, y, .3, y+p, z=.06, c='#a87a4e'); [f.caja(-.3, y+q*.15, .3, y+q*.15+.012, suma=-.02) for q in range(20)]
    return f
def torre(i):
    f = Frente(12, 10.5, '#8d9aa2', 50, .004)
    for k in range(3):
        y = k*3.5; f.caja(0, y, 12, y+.9, z=0, c='#6f8089', ru=.2, v=.5, t=0)
        for j in range(8): x = j*1.5; t = f.r.uniform(.8, 1.2); f.caja(x+.04, y+.95, x+1.46, y+3.45, z=-.03, c=np.array([.40, .52, .62])*t, ru=.05, v=1, t=0, e=np.array([1, .93, .78])*f.r.choice((0, 0, .5, .9))); f.forma(x+.04, y+.95, x+1.46, y+3.45, lambda u, v: v > .3+.6*u, c=np.array([.56, .68, .78])*t); f.caja(x-.035, y, x+.035, y+3.5, z=.07, c='#c3cacd', ru=.35, v=0)
        f.caja(0, y+.88, 12, y+.96, z=.07, c='#c3cacd', ru=.35, v=0); f.caja(0, y+3.44, 12, y+3.5, z=.07, c='#c3cacd', ru=.35, v=0)
    return f
def italiana(i, boca):
    f = Frente(11 if boca else 12, 9 if boca else 10.5, '#e8e4da' if boca else '#e7d9b9', 60+i); p = f.H/3; m = f.W/4
    for k in range(3):
        y = k*p
        if boca:
            q = f.zona(0, y, f.W, y+p); w = len(q[1].ravel()); f.z[q] += (.022*np.sin(np.arange(w)/w*f.W/.076*2*np.pi))[None]; f.caja(0, y, f.W, y+.05, suma=-.03); [f.caja(j*f.W/6, y, j*f.W/6+.012, y+p, suma=-.02) for j in range(6)]
        else: f.cornisa(y+p-.28, .24, .18, '#f2e7cd'); f.caja(0, y+.0, f.W, y+.14, z=.06, c='#f2e7cd')
        for j in range(4):
            x = j*m+m/2; h = 2.0 if boca else 2.35; y0 = y+(.5 if boca else .3); w = 1.0; mc = '#f6f3ea' if boca else '#f4ecd8'; f.caja(x-w/2-.14, y0-.05, x+w/2+.14, y0+h+.14, z=.06, c=mc, t=.008); f.caja(x-w/2-.2, y0+h+.14, x+w/2+.2, y0+h+.24, z=.15, c=mc); f.ventana(x-w/2, y0, w, h, marco='#f4f1e8', arco=(not boca and k == 1)); po = f.r.choice(('#3f6e5c', '#35597a', '#8c4a2f') if boca else ('#4d6a58', '#5d7a6b', '#7a5a3c'))
            if f.r.random() < .75:
                for sg in (-1, 1): a = x+sg*(w/2+.02)+(0 if sg > 0 else -.5); f.caja(a, y0, a+.48, y0+h, z=.09, c=po, v=0, e=(0, 0, 0), ru=.6); [f.caja(a+.06, y0+.08+q*.07, a+.42, y0+.11+q*.07, suma=-.02) for q in range(int((h-.16)/.07))]; f.caja(a+.04, y0+h*.48, a+.44, y0+h*.52, z=.095, c=po)
            if (k+j) % 2 == 0: f.losa(x-w/2-.3, x+w/2+.3, y0-.14, .1, .34, mc, 2); f.reja(x-w/2-.26, y0-.04, x+w/2+.26, y0+.86, firulete=not boca); f.r.random() < .6 and f.planta(x+.4, y0-.02, .5)
    return f
def galpon(i):
    f = Frente(12, 9, '#a9614a', 70); f.ladrillo(0, 0, 12, 9)
    for k in range(3):
        y = k*3; f.caja(0, y+2.72, 12, y+2.95, z=.1, c='#d9cfbd')
        for j in range(4):
            x = j*3+1.5; f.caja(j*3-.24, y, j*3+.24, y+2.72, z=.12); f.ladrillo(j*3-.24, y, j*3+.24, y+2.72, ('#b06a50', '#a86048')); f.forma(x-1.08, y+.5, x+1.08, y+2.6, lambda u, v: (((u-.5)*2.16)**2+((v-.38)*2.1)**2 < 1.08**2) & (v > .4) | (v < .42), z=.05, c='#c4836a'); f.ventana(x-.95, y+.6, 1.9, 1.9, marco='#2d3a3a', hojas=4, arco=True, hondo=.25, travesano=True); [f.forma(x-.95, y+.6+o, x+.95, y+.64+o, lambda u, v, o=o: np.ones_like(u, bool) if o < .95 else np.abs(u-.5)*1.9 < math.sqrt(max(0, .9-(o-.95)**2)), z=-.25, c='#2d3a3a', v=0, e=(0, 0, 0)) for o in (.45, .9, 1.35)]; f.caja(x-1.1, y+.48, x+1.1, y+.6, z=.14, c='#ded5c4')
    return f
def oficinas(i):
    f = Frente(12.6, 10.5, '#c9c5ba', 80)
    for k in range(3):
        y = k*3.5; f.caja(0, y, 12.6, y+.75, z=.16, c='#d4d0c5'); [f.caja(0, y+o, 12.6, y+o+.02, suma=-.02) for o in (.25, .5)]
        for j in range(9): x = j*1.4; f.ventana(x+.14, y+.8, 1.12, 2.6, marco='#4a4d4d', hojas=1, travesano=True, persiana=f.r.choice((None, None, '#e4dfd0')), baja=f.r.choice((.2, .5)), hondo=.3); f.caja(x-.11, y+.75, x+.11, y+3.5, z=.30, c='#dcd8cd')
    return f
def medianera(i, clara):
    f = Frente(10 if clara else 12, 9, '#e3ddcf' if clara else '#d8d3c7', 90+i, .03); f.ru[:] = .92
    for y in (3, 6, 9): f.caja(0, y-.05, f.W, y-.02, suma=-.012)
    if clara:
        # Ladrillo que asoma donde se cayó el revoque, apenas.
        b = Frente(f.W, 9, '#b0654a', 3); b.ladrillo(0, 0, f.W, 9); m = ruido(190, 21)*.75+ruido(40, 22)*.25 > 1.75; f.c[m] = b.c[m]; f.z[m] = -.02+b.z[m]
    for x, y in ((2.2, 1.6), (2.2, 4.6), (2.2, 7.6)) if clara else ((7.9, 4.5),): f.ventana(x, y, .62, .62, marco='#8c8f8c', hojas=1, travesano=False, hondo=.16)
    f.caja(f.W*.72, 0, f.W*.72+.11, 9, z=.11, c='#c9c4b8'); [f.caja(f.W*.72-.03, y, f.W*.72+.14, y+.06, z=.13, c='#a9a59b') for y in (1, 4, 7)]; f.aire(f.W*.46, 3.4 if clara else 6.3)
    return f
def remozar(i, j):
    """Las plantas bajas ya dibujadas: se les saca la mugre y se aclara el vidrio, sin tocar carteles ni dibujos."""
    a = f'{ENT}/fachadas/{i:02d}'; c = np.asarray(Image.open(a+'_color.webp').convert('RGB'), float)/255; g = np.asarray(Image.open(a+'_mascara.webp').convert('L').resize((1024, 1024)), float)/255; l = c@[.3, .59, .11]; sat = c.max(2)-c.min(2); pared = (sat < .17) & (g < .3) & (l > .22)
    w = pared.astype(float); blur = lambda x, s: gaussian_filter(x, s, mode='nearest'); m = blur(l*w, 9)/np.maximum(blur(w, 9), .02); obj = np.percentile(l[pared], 72) if pared.any() else .6; k = np.where(pared, np.clip((obj/np.maximum(m, .1))**.92, .8, 2.3), 1); k = blur(k, 1.2); d = np.stack([median_filter(c[..., q], 5) for q in range(3)], 2); mz = blur(pared*.8, 1.5)[..., None]; c = c*(1-mz)+d*mz; c = c*k[..., None]
    lp = c@[.3, .59, .11]; c = np.where(pared[..., None], lp[..., None]*np.array([1.07, 1.0, .88])*1.12, c*1.16); v = (g > .5)[..., None]; c = np.where(v, c*1.25+np.array([.05, .065, .08]), c); Image.fromarray((np.clip(c, 0, 1)*255).astype(np.uint8)).save(f'{SAL}/fachadas/{i:02d}_color.webp', quality=88, method=5); return j
def negocio(i, nombre, izq, der, sem):
    """Planta baja con dos locales. Cada local: cartel, fondo, letra, toldo, interior."""
    f = Frente(12, 4.2, '#d9d2c2', sem); f.caja(0, 0, 12, .55, z=.03, c='#5a5854', ru=.4); f.cornisa(3.98, .2, .16, '#e6dfcf'); im = Image.new('RGB', (N, N)); D = ImageDraw.Draw(im); tx = []
    for k, (t, sub, fo, le, to, tipo) in enumerate((izq, der)):
        x = .35+k*5.85; w = 5.45; f.caja(x, .0, x+w, 3.1, z=-.1, c='#2f2c29'); 
        for q in range(4):
            a = x+.06+q*(w-.06)/4; b = a+(w-.06)/4-.06; pu = q == (1 if k else 2); f.caja(a, .04 if pu else .5, b, 2.95, z=-.16, c=np.array([.62, .58, .50])*(.9+.1*f.r.random()), v=.62, ru=.08, t=0, e=np.array([1., .86, .62]))
            if not pu:
                for _ in range(34):
                    u, h0 = f.r.uniform(a+.03, b-.14), f.r.choice((.55, .98, 1.41, 1.84, 2.25)); s = f.r.uniform(.08, .2); co = hexa(f.r.choice({'heladeria': ('#f3b6c6', '#fbe7b0', '#9fd8cb', '#7a4a33', '#fff5e4'), 'libros': ('#8c3b2e', '#2f4f6f', '#d9b650', '#4f6b46', '#e9e0cc'), 'verduras': ('#c5402f', '#e39a2c', '#5f9440', '#f0d258', '#7e9c46'), 'parrilla': ('#7a3d24', '#b8743c', '#3c2a20', '#d8b06a', '#54301f')}[tipo])); f.caja(u, h0, u+s, h0+s*f.r.uniform(.9, 1.7), z=-.17, c=co*.9, v=.4, e=co*.55)
                [f.caja(a, h0-.03, b, h0, z=-.165, c='#8a7454', v=.3) for h0 in (.95, 1.38, 1.81, 2.22)]
            else: f.caja(a+.08, 1.0, a+.12, 1.5, z=-.1, c='#d8c48c', v=0, ru=.3)
        f.caja(x-.08, 3.1, x+w+.08, 3.86, z=.20, c=fo, ru=.45, t=.003); f.caja(x-.08, 3.1, x+w+.08, 3.14, z=.23, c=hexa(fo)*.6); f.caja(x-.08, 3.82, x+w+.08, 3.86, z=.23, c=hexa(fo)*.6); tx.append((x+w/2, 3.55, t, sub, le))
        if to:
            n = 18
            for q in range(n): a = x-.1+(w+.2)*q/n; [f.caja(a, 2.5+h*.05, a+(w+.2)/n, 2.55+h*.05, z=.72-.045*h, c=hexa(to[q % 2])*(.86+.014*h), v=0, e=(0, 0, 0), t=.008) for h in range(12)]; f.forma(a, 2.36, a+(w+.2)/n, 2.52, lambda u, v: (v > .5) | (((u-.5)*2)**2+((v-.5)*2)**2 < 1), z=.73, c=hexa(to[q % 2])*.84, v=0, e=(0, 0, 0))
    for cx, cy, t, sub, le in tx:
        for txt, dy, al in ((t, .05, .40), (sub, -.27, .15)):
            s = 400; F = ImageFont.truetype(FUENTE, s); b = F.getbbox(txt); L = Image.new('L', (b[2]-b[0]+8, b[3]-b[1]+8)); ImageDraw.Draw(L).text((4-b[0], 4-b[1]), txt, font=F, fill=255); w = min(5.1, al*L.width/L.height*.82); L = L.resize((max(2, int(w*f.kx)), max(2, int(al*f.ky))), Image.LANCZOS); M = np.asarray(L, float)/255; x0, y0 = int(cx*f.kx-L.width/2), int((4.2-cy-dy)*f.ky-L.height/2); q = np.s_[y0:y0+L.height, x0:x0+L.width]; f.c[q] = f.c[q]*(1-M[..., None])+hexa(le)*M[..., None]; f.z[q] += M*.02; f.v[q] = np.maximum(f.v[q], 0); f.e[q] = M[..., None]*hexa(le)*.9; f.v[q] = np.where(M > .5, .12, f.v[q])
    return f
def puerta(f, x, y, w, h, c, vidrio=True, arco=False, hondo=.28):
    g = (lambda u, v: (v < 1-.5*w/h) | (((u-.5)*w)**2+((v-(1-.5*w/h))*h)**2 < (w/2)**2)) if arco else (lambda u, v: np.ones_like(u, bool)); f.forma(x, y, x+w, y+h, g, z=-hondo, c=c, ru=.35, t=.006)
    for j in range(2):
        a = x+.07+j*w/2; b = a+w/2-.11
        for c0, d0, v in ((.12, .75, 0), (.85, h*.62, 1), (h*.62+.1, h*.74, 1)):
            f.caja(a, y+c0, b, y+d0, z=-hondo-.05, c=(hexa(c)*.8 if not (v and vidrio) else np.array([.30, .36, .40])), v=1 if v and vidrio else 0, ru=.1 if v and vidrio else .35, t=0, e=np.array([1., .8, .5])*.8 if v and vidrio else (0, 0, 0)); v and vidrio and f.reja(a, y+c0, b, y+d0, z=-hondo+.03, c='#1b1c1e', paso=.1)
        f.caja(x+w/2-.07+j*.10, y+1.0, x+w/2-.04+j*.10, y+1.42, z=-hondo+.08, c='#c9a24a', ru=.25)
    f.forma(x+.07, y+h*.76, x+w-.07, y+h-.07, lambda u, v: g((.07+u*(w-.14))/w, (h*.76+v*(h*.24-.07))/h), z=-hondo-.04, c=(.34, .41, .46), v=1, ru=.08, t=0, e=np.array([1., .8, .5])*.8)
def farolito(f, x, y): f.caja(x-.07, y, x+.07, y+.34, z=.2, c='#f4e3b5', v=.3, e=(1., .82, .5)); f.caja(x-.1, y+.34, x+.1, y+.40, z=.22, c='#1b1c1e'); f.caja(x-.08, y-.05, x+.08, y, z=.22, c='#1b1c1e')
def entrada(i):
    f = Frente(12, 4.2, '#ddd2bb', 40); f.caja(0, 0, 12, .75, z=.07, c='#a9a396', ru=.6); f.sillar(.75, 3.75, .42, 1.2, .03); f.cornisa(3.86, .34, .3, '#e9dfca')
    for x in (1.05, 9.35): f.caja(x-.22, .95, x+1.82, 3.35, z=.07, c='#e9dfca'); f.ventana(x, 1.1, 1.6, 2.1, marco='#efe8da', hondo=.25); f.reja(x+.03, 1.12, x+1.57, 2.95, z=.02); f.caja(x-.3, .9, x+1.9, 1.04, z=.17, c='#eee5d2'); f.caja(x-.3, 3.35, x+1.9, 3.48, z=.2, c='#eee5d2')
    for x in (4.15, 7.35): f.caja(x, .0, x+.5, 3.4, z=.17, c='#e9dfca'); [f.caja(x+.08+q*.13, .5, x+.12+q*.13, 3.0, suma=-.03) for q in range(3)]; f.caja(x-.08, 3.05, x+.58, 3.4, z=.26, c='#eee5d2'); f.caja(x-.06, 0, x+.56, .42, z=.24, c='#eee5d2')
    f.cornisa(3.4, .26, .36, '#eee5d2', 3.95, 8.05); puerta(f, 4.95, .06, 2.1, 3.15, '#23302b', arco=True); farolito(f, 3.6, 2.2); farolito(f, 8.4, 2.2); return f
def hall(i):
    f = Frente(12, 4.2, '#cfc4ae', 41); [f.caja(0, y, 12, y+.012, suma=-.015) for y in (.7, 1.4, 2.1, 2.8, 3.5)]; [f.caja(x, 0, x+.012, 4.2, suma=-.015) for x in (1.2, 2.4, 9.6, 10.8)]; f.caja(0, 3.55, 12, 3.8, z=.55, c='#eceae3'); f.caja(0, 3.5, 12, 3.55, z=.5, c='#c9c6bd')
    f.caja(2.0, 0, 7.4, 3.2, z=-.5, c='#8a5f3c', t=.03); [f.caja(2.0+q*.3, 0, 2.02+q*.3, 3.2, suma=-.03) for q in range(18)]
    for q in range(4): a = 2.1+q*1.32; f.caja(a, .05, a+1.24, 3.1, z=-.35, c=(.46, .50, .50), v=.8, ru=.06, t=0, e=np.array([1., .85, .6])); f.forma(a, .05, a+1.24, 3.1, lambda u, v: v > .35+.5*u, c=(.56, .62, .64)); f.caja(a-.03, .0, a+.03, 3.15, z=-.3, c='#3a3c3d', v=0, ru=.3)
    f.caja(4.85, 1.0, 4.9, 2.0, z=-.2, c='#c9ccce', v=0, ru=.2); [f.planta(x, .1, 1.1) for x in (1.3, 1.7, 7.9)]; f.caja(1.0, 0, 2.0, .5, z=.3, c='#4a4c4c'); f.caja(7.75, 1.1, 8.15, 1.75, z=.05, c='#b9bcbd', ru=.3); [f.caja(7.82+(q % 2)*.14, 1.18+(q//2)*.1, 7.90+(q % 2)*.14, 1.23+(q//2)*.1, z=.07, c='#55585a') for q in range(10)]
    f.caja(8.7, .0, 11.5, 2.9, z=-.2, c='#8e9496', ru=.45); [f.caja(8.7, y*.12, 11.5, y*.12+.03, suma=-.03) for y in range(24)]; return f
def casa(i, garage):
    f = Frente(10 if garage else 9, 4.2 if garage else 4.4, '#e3cfa4' if garage else '#dbc3b0', 42+garage); H = f.H; cl = '#f1e6cc' if garage else '#efe4d6'; f.caja(0, 0, f.W, .6, z=.05, c='#b5a78d' if garage else '#a99a8c'); f.cornisa(H-.42, .36, .28, cl); [f.caja(q*.24, H-.52, q*.24+.12, H-.42, z=.14, c=cl) for q in range(int(f.W/.24))]
    def ven(x): f.caja(x-.2, .7, x+1.5, 3.45, z=.06, c=cl); f.ventana(x, .85, 1.3, 2.45, marco='#f3ede0', hondo=.25, persiana=None); f.reja(x+.02, .87, x+1.28, 3.0, z=.03); f.caja(x-.28, .66, x+1.58, .82, z=.16, c=cl); f.caja(x-.28, 3.45, x+1.58, 3.62, z=.2, c=cl)
    if garage: f.caja(.7, .0, 3.9, 2.75, z=-.15, c='#3f6257', ru=.5); [f.caja(.7+q*.4, 0, .73+q*.4, 2.75, suma=-.03) for q in range(8)]; f.caja(2.28, 0, 2.32, 2.75, suma=-.05); f.caja(.5, 2.75, 4.1, 2.95, z=.1, c=cl); ven(7.6); f.caja(4.95, 0, 6.55, 3.5, z=.07, c=cl); puerta(f, 5.15, .05, 1.2, 3.1, '#6b3f26', vidrio=False); farolito(f, 6.9, 2.1)
    else: ven(1.0); ven(6.7); f.caja(3.6, 0, 5.4, 3.6, z=.08, c=cl); puerta(f, 3.85, .05, 1.3, 3.2, '#2c5548', vidrio=False); farolito(f, 5.75, 2.2); [f.caja(x, .6, x+.34, H-.52, z=.10, c=cl) for x in (.1, 3.1, 5.75, 8.5)]
    return f
import glob, os
FUENTE = os.environ.get('FUENTE') or next(p for p in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'DejaVuSans-Bold.ttf' in p)
V = json.load(open(f'{ENT}/fachadas.json')); A = dict(tipo='alta', repite_v=True, pisos=3); S = []
def va(i, n, f, v, e, t=False, **k): S.append(f.listo(i, n, estilos=e, vanos=v, tenible=t, **A, **k)); print(i, n, flush=True)
va(0, 'francesa_a', francesa(0, 0), 4, [0]); va(1, 'francesa_b', francesa(1, 1), 5, [0]); va(2, 'racionalista', racionalista(2, 0), 4, [1]); va(3, 'racionalista_deco', racionalista(3, 1), 4, [1]); va(4, 'balcon_corrido', departamentos(4, 0), 2, [2]); va(5, 'ladrillo_a_la_vista', departamentos(5, 1), 2, [2, 5]); va(6, 'torre_vidriada', torre(6), 8, [3]); va(7, 'italianizante', italiana(7, 0), 4, [4], True); va(8, 'ladrillo_galpon', galpon(8), 4, [5]); va(9, 'chapa_la_boca', italiana(9, 1), 4, [6], True); va(10, 'oficinas', oficinas(10), 9, [7, 3])
S.append(medianera(11, 0).listo(11, 'medianera', .10, tipo='medianera', estilos=list(range(8)), pisos=3, vanos=0, repite_v=True, tenible=False))
for i in range(12, 16): S.append(remozar(i, V[i]))
P = dict(tipo='baja', pisos=1, vanos=3, repite_v=False)
S.append(entrada(16).listo(16, 'entrada_francesa', estilos=[0, 1], tenible=False, **P)); S.append(hall(17).listo(17, 'hall_moderno', estilos=[2, 3, 7], tenible=False, **P)); S.append(casa(18, 1).listo(18, 'garage_y_casa', estilos=[4, 5, 6], tenible=True, **P)); S.append(remozar(19, V[19]))
S.append(medianera(20, 1).listo(20, 'medianera_clara', .08, tipo='medianera', estilos=list(range(8)), pisos=3, vanos=0, repite_v=True, tenible=False)); S.append(casa(21, 0).listo(21, 'casa_baja', estilos=[4, 5, 6], tenible=True, **P))
va(22, 'moderno_vidrio', departamentos(22, 2), 2, [2, 3]); va(23, 'hormigon_y_verde', departamentos(23, 3), 2, [2, 7])
B = dict(tipo='baja', pisos=1, vanos=2, repite_v=False, tenible=False)
S.append(negocio(24, '', ('HELADERÍA LA NONA', 'ARTESANAL · MÁS DE 40 GUSTOS', '#e9618c', '#fff6ea', ('#e9618c', '#fff6ea'), 'heladeria'), ('LIBRERÍA EL ALEPH ROTO', 'USADOS · NUEVOS · IMPOSIBLES', '#23405e', '#f2dfa6', None, 'libros'), 124).listo(24, 'heladeria_y_libreria', estilos=[0, 1, 2, 4, 7], **B)); S.append(negocio(25, '', ('PARRILLA EL CHORI FELIZ', 'ASADO · VACÍO · PROVOLETA', '#7d1f1c', '#ffe6b3', ('#7d1f1c', '#f3e6cf'), 'parrilla'), ('VERDULERÍA DOÑA COCA', 'FRUTA FRESCA TODOS LOS DÍAS', '#2f7a3a', '#fffbe6', ('#2f7a3a', '#fffbe6'), 'verduras'), 125).listo(25, 'parrilla_y_verduleria', estilos=[1, 2, 4, 5, 6], **B))
json.dump(S, open(f'{SAL}/fachadas.json', 'w'), ensure_ascii=False, indent=1)
