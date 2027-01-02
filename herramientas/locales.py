"""Modela los locales de la planta baja en 3D y los renderiza con Blender (Cycles) para usarlos como fachadas.
De cada uno salen: color, relieve, y en el alfa del relieve la profundidad de la vidriera, para que al pasar se vea lo de adentro corrido.
Todo es material propio. Uso: python locales.py SALIDA [nombres separados por coma]   (necesita `pip install bpy pillow`)"""
import bpy, math, random, sys, os
import numpy as np
SAL = sys.argv[1]; AN, AL, FO = 6.0, 4.2, 4.0; W, H = 1024, 768; MUE = int(os.environ.get('MUESTRAS', 40))
def lin(h):
    c = [(h >> s & 255)/255 for s in (16, 8, 0)]; return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c)
class Malla:
    """Junta muchas piezas simples en una sola malla por material."""
    def __init__(s): s.v = {}; s.f = {}; s.c = {}
    def add(s, mat, v, f, col):
        V = s.v.setdefault(mat, []); F = s.f.setdefault(mat, []); C = s.c.setdefault(mat, []); b = len(V); V += [tuple(p) for p in v]; F += [tuple(i+b for i in q) for q in f]; C += [lin(col) if isinstance(col, int) else col]*len(f)
    def caja(s, x0, y0, z0, x1, y1, z1, col, mat='pintado', giro=0):
        v = np.array([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], float)
        if giro: c = np.array([(x0+x1)/2, (y0+y1)/2]); a = math.cos(giro), math.sin(giro); q = v[:, :2]-c; v[:, 0] = c[0]+q[:, 0]*a[0]-q[:, 1]*a[1]; v[:, 1] = c[1]+q[:, 0]*a[1]+q[:, 1]*a[0]
        s.add(mat, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], col)
    def torno(s, x, y, z, perfil, col, mat='pintado', n=14, sx=1, sy=1):
        """Cuerpo de revolución: `perfil` es una lista de (radio, altura)."""
        v = [(x+math.cos(a*2*math.pi/n)*r*sx, y+math.sin(a*2*math.pi/n)*r*sy, z+h) for r, h in perfil for a in range(n)]; f = [(i*n+a, i*n+(a+1) % n, (i+1)*n+(a+1) % n, (i+1)*n+a) for i in range(len(perfil)-1) for a in range(n)]; f += [tuple(range(n))[::-1], tuple((len(perfil)-1)*n+a for a in range(n))]; s.add(mat, v, f, col)
    def bola(s, x, y, z, r, col, mat='pintado', sx=1, sy=1, sz=1, n=10): s.torno(x, y, z, [(max(r*math.sin(math.pi*i/n), .0005), -r*sz*math.cos(math.pi*i/n)) for i in range(n+1)], col, mat, n+2, sx, sy)
    def tubo(s, a, b, r, col, mat='metal', n=8):
        a, b = np.array(a, float), np.array(b, float); d = b-a; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(d, u); v = [p+(u*math.cos(k*2*math.pi/n)+w*math.sin(k*2*math.pi/n))*r for p in (a, b) for k in range(n)]; s.add(mat, v, [(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)], col)
def material(nombre, **k):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; at = t.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'col'
    if k.get('luz'): e = t.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = k['luz']; t.links.new(at.outputs['Color'], e.inputs['Color']); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0]); return m
    ru = t.nodes.new('ShaderNodeTexNoise'); ru.inputs['Scale'].default_value = k.get('grano', 9); ru.inputs['Detail'].default_value = 6; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = k.get('mancha', .35); t.links.new(at.outputs['Color'], mx.inputs[6]); t.links.new(ru.outputs['Color' if 'Color' in ru.outputs else 0], mx.inputs[7]); bw = t.nodes.new('ShaderNodeRGBToBW'); t.links.new(ru.outputs[1], bw.inputs[0]); ra = t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .25; ra.color_ramp.elements[0].color = (.35, .35, .35, 1); ra.color_ramp.elements[1].position = .7; t.links.new(bw.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = k.get('ru', .55); p.inputs['Metallic'].default_value = k.get('me', 0); return m
TIPO = bpy.data.fonts.load(os.environ['LETRA']) if os.environ.get('LETRA') else None
def texto(t, x, y, z, alto, col, mate, ancho=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = alto*1.35; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .002
    if TIPO: c.font = TIPO
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (math.pi/2, 0, 0); m = material('tx'+t, ru=.5, mancha=.05); m.node_tree.nodes.remove(next(n for n in m.node_tree.nodes if n.type == 'MIX')); m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*lin(col), 1); c.materials.append(m); bpy.context.view_layer.update()
    if ancho and o.dimensions.x > ancho: o.scale = (ancho/o.dimensions.x,)*3
    return o

R = random.Random(); VIVOS = [0xb8453c, 0xd9a93f, 0x3f6fa3, 0x4b8a58, 0xe6e0d0, 0xc8743f, 0x6b4a7c, 0x26282d, 0xbe6a86, 0x6aa3ae, 0xdcc766, 0x7a4c30, 0xf0ede6, 0x8f9aa0]
def envases(M, x0, x1, y, z, prof, colores, altos=(.12, .28), botellas=.3):
    """Llena un estante con cajas, frascos y botellas."""
    x = x0+.02
    while x < x1-.08:
        w = R.uniform(.06, .17); h = R.uniform(*altos); c = R.choice(colores); n = R.randint(1, 4)
        for _ in range(n):
            if x+w > x1-.02: break
            if R.random() < botellas: r = min(w*.42, .045); M.torno(x+w/2, y+.10, z, [(r, 0), (r, h*.62), (r*.42, h*.8), (r*.42, h)], c, 'brillo', 12); M.torno(x+w/2, y+.10, z+h*.16, [(r*1.03, 0), (r*1.03, h*.3)], R.choice([0xe9e2d0, 0xd9cba8, 0xb8453c, 0x2c4a6b]), 'pintado', 12)
            else:
                M.caja(x, y+R.uniform(.0, .03), z, x+w-.008, y+prof-.04, z+h, c, 'brillo', R.uniform(-.06, .06)); k = R.choice(VIVOS); M.caja(x+.008, y-.002+.0, z+h*.35, x+w-.016, y+.03, z+h*.68, k, 'brillo')
            x += w
        x += R.choice([0, 0, .01, .04])
def gondola(M, x0, x1, y, z0, z1, n, lleno, prof=.35, col=0xe9e6de, fondo=0xcfcac0):
    M.caja(x0, y+prof, z0, x1, y+prof+.03, z1, fondo); M.caja(x0-.03, y, z0, x0, y+prof, z1, col); M.caja(x1, y, z0, x1+.03, y+prof, z1, col)
    for i in range(n): z = z0+(z1-z0)*i/n; M.caja(x0, y, z, x1, y+prof, z+.025, col); M.caja(x0, y-.008, z-.01, x1, y, z+.03, R.choice([0xf4d33c, col, col])); lleno(x0, x1, y, z+.025, (z1-z0)/n-.05)
def maniqui(M, x, y, z, ropa, baja, piel=0xe9e2d6):
    M.torno(x, y, z, [(.15, 0), (.15, .02)], 0xb9bcc0, 'metal'); M.tubo((x, y, z), (x, y, z+.5), .012, 0xb9bcc0); g = R.random() < .5
    if g: M.torno(x, y, z+.42, [(.25, 0), (.20, .22), (.145, .46)], baja, 'tela', 18, 1, .7)
    else:
        for d in (-.075, .075): M.torno(x+d, y, z+.08, [(.055, 0), (.07, .4), (.09, .78)], baja, 'tela', 12)
    M.torno(x, y, z+.84, [(.155, 0), (.125, .14), (.16, .34), (.18, .46), (.10, .53), (.05, .56)], ropa, 'tela', 18, 1, .62); M.torno(x, y, z+1.38, [(.045, 0), (.045, .09)], piel, 'brillo'); M.bola(x, y, z+1.57, .10, piel, 'brillo', .8, .95, 1.25)
    for d in (-1, 1): M.tubo((x+d*.17, y, z+1.27), (x+d*.25, y-.05, z+.98), .042, ropa, 'tela', 10); M.tubo((x+d*.25, y-.05, z+.98), (x+d*.20, y-.16, z+.78), .034, ropa, 'tela', 10); M.bola(x+d*.20, y-.17, z+.75, .035, piel, 'brillo')
def mesita(M, x, y, silla=0x5a3216):
    M.torno(x, y, 0, [(.2, 0), (.03, .03), (.03, .72), (.33, .73), (.33, .76)], 0xded6c6, 'brillo', 22); M.torno(x+.1, y-.05, .76, [(.045, 0), (.03, .05)], 0xffffff, 'brillo'); M.caja(x-.16, y-.08, .76, x-.04, y+.02, .80, 0xb9793a)
    for d in (-1, 1):
        X = x+d*.58; M.caja(X-.2, y-.2, .43, X+.2, y+.2, .47, silla, 'madera'); M.caja(X+d*.18-.02, y-.2, .47, X+d*.18+.02, y+.2, .92, silla, 'madera')
        for a in (-.17, .17):
            for b in (-.17, .17): M.tubo((X+a, y+b, 0), (X+a, y+b, .43), .017, silla, 'madera')
def colgante(M, x, y, z=3.0, baja=.75, col=0x1b1c1f): M.tubo((x, y, z), (x, y, z-baja), .006, 0x111111); M.torno(x, y, z-baja-.16, [(.17, 0), (.15, .05), (.04, .15), (.02, .17)], col, 'brillo', 18); M.bola(x, y, z-baja-.14, .06, (1., .78, .48), 'foco')
def mostrador(M, x0, x1, y, col, tapa=0xe8e4da, vidrio=False, alto=1.05):
    M.caja(x0, y, 0, x1, y+.6, alto, col, 'madera'); M.caja(x0-.03, y-.04, alto, x1+.03, y+.63, alto+.04, tapa, 'brillo')

# ── Interiores ──
def kiosco(M):
    gondola(M, .5, 3.3, 1.5, .5, 2.7, 6, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, VIVOS, (.08, min(.24, h)))); gondola(M, 3.45, 5.6, 2.1, .2, 2.6, 6, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, VIVOS, (.1, min(.3, h)), .7)); M.caja(.55, .42, 0, 3.2, .95, .95, 0xc9232b, 'brillo'); M.caja(.5, .38, .95, 3.25, 1.0, 1.0, 0xe9e6de, 'brillo')
    for i in range(9): M.caja(.62+i*.29, .46, 1.0, .86+i*.29, .8, 1.06, R.choice(VIVOS), 'brillo'); envases(M, .62+i*.29, .88+i*.29, .5, 1.06, .2, [R.choice(VIVOS)], (.04, .09), 0)
    for i in range(3): X = 4.0+i*.5; M.caja(X, .55, 0, X+.46, 1.1, 1.95, 0xf3f4f4, 'brillo'); M.caja(X+.03, .53, .12, X+.43, .56, 1.6, 0x11161c, 'brillo'); [envases(M, X+.04, X+.42, .50, .18+k*.28, .1, VIVOS, (.16, .22), 1) for k in range(5)]
    for i in range(7): M.tubo((.7+i*.38, .6, 2.55), (.7+i*.38, .6, 2.35), .004, 0x888888); M.caja(.62+i*.38, .58, 2.02, .78+i*.38, .62, 2.36, R.choice(VIVOS), 'brillo')
def panaderia(M):
    def panes(a, b, y, z, h):
        x = a+.1
        while x < b-.1:
            c = R.choice([0xc98a45, 0xb87333, 0xd9a25c, 0xa8642a]); t = R.random()
            if t < .4: M.bola(x, y+.12, z+.055, .075, c, 'pan', 1.7, 1, .8); x += .2
            elif t < .75: [M.bola(x+R.uniform(-.05, .05), y+.08+k*.05, z+.04+k*.02, .05, c, 'pan', 1.1, 1, .8) for k in range(4)]; x += .15
            else: M.bola(x+.06, y+.14, z+.09, .11, c, 'pan', 1.1, 1, .9); x += .26
    for X in (.5, 3.7): gondola(M, X, X+1.75, .55, .55, 2.0, 4, panes, .45, 0xb98a55, 0x8b5f33)
    gondola(M, .4, 5.6, 2.9, .9, 2.7, 4, panes, .4, 0xa87444, 0x6f4623); mostrador(M, 2.2, 5.5, 2.0, 0xe4d2b2, 0xf5efe3)
    for i in range(3): X = 2.5+i*.95; M.torno(X, 2.3, 1.09, [(.14, 0), (.03, .02), (.03, .1), (.19, .11), (.19, .13)], 0xf4f4f2, 'brillo', 20); M.torno(X, 2.3, 1.22, [(.16, 0), (.16, .1), (.02, .13)], [0xf3e3c8, 0x5b2c16, 0xe7a3b2][i], 'pan', 20); [M.bola(X+math.cos(k)*.12, 2.3+math.sin(k)*.12, 1.35, .02, 0xc01f2c, 'brillo') for k in range(6)]
    for X in (1.4, 3.0, 4.6): colgante(M, X, 1.5, col=0xb98a3a)
def farmacia(M):
    c = [0xf4f6f6, 0xffffff, 0x3f9ad6, 0x2f9a62, 0xe7eef0, 0xd94f4f, 0xf1c94a, 0x8cc9d9]; gondola(M, .4, 5.6, 3.0, .3, 2.75, 7, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, c, (.09, min(.22, h)), .35), col=0xffffff, fondo=0xdfeaea)
    for X in (.45, 4.05): gondola(M, X, X+1.5, .55, .45, 1.7, 4, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, c, (.1, min(.24, h)), .5), col=0xffffff, fondo=0xe8f0f0)
    mostrador(M, 1.2, 4.8, 2.0, 0xffffff, 0x2f9a62); M.caja(2.2, 2.1, 1.09, 2.6, 2.3, 1.42, 0x22262b, 'brillo'); M.caja(2.55, 2.98, 2.45, 3.45, 3.0, 2.72, 0x1d8a4d, 'brillo')
def verduleria(M):
    F = [(0xd7261e, .045), (0xf08a1d, .048), (0x4f9a2e, .05), (0xf2d33b, .05), (0x6b2a6b, .045), (0xb4c93a, .045), (0x8a5a2c, .05), (0xe9d6b0, .05)]
    for fila in range(3):
        for i in range(8):
            x, y, z = .42+i*.66, .45+fila*.52, .42+fila*.33; c, r = R.choice(F); M.caja(x, y, z-.16, x+.6, y+.46, z, 0xb58a52, 'madera'); M.caja(x, y-.02, z-.16, x+.6, y, z+.05, 0xa87c46, 'madera')
            for a in range(6):
                for b in range(4): M.bola(x+.06+a*.095+R.uniform(-.015, .015), y+.06+b*.1, z+.03+R.uniform(0, .05), r*R.uniform(.9, 1.12), c if R.random() < .85 else R.choice(F)[0], 'fruta', n=7)
    for i in range(7): X = .7+i*.75; M.tubo((X, 1.9, 2.9), (X, 1.9, 2.35), .004, 0x666666); [M.bola(X+math.sin(k)*.05, 1.9+math.cos(k)*.04, 2.3-k*.028, .03, 0xf0cf36 if i % 2 else 0x7d3a86, 'fruta', .7, .7, 2.0 if i % 2 else 1, 7) for k in range(7)]
    gondola(M, .4, 5.6, 2.9, 1.0, 2.7, 4, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, [0x4f7a34, 0xd7a13c, 0xb5402b, 0xe9dfc2], (.12, .26), .7)); M.caja(4.9, 2.2, 1.1, 5.25, 2.45, 1.3, 0xd6d9da, 'metal')
def libreria(M):
    c = [0x7a2020, 0x1f3f6b, 0x2e5a3a, 0xd9cfae, 0xb5812d, 0x33261c, 0xe9e2d2, 0xa33a2a, 0x556b7a, 0x8c6a9a, 0xd8622c]
    def libros(a, b, y, z, h):
        x = a+.01
        while x < b-.04:
            w = R.uniform(.018, .05); t = R.uniform(.62, .96)*h
            if R.random() < .07: [M.caja(x, y+.03, z+k*.035, x+.22, y+.28, z+k*.035+.03, R.choice(c)) for k in range(R.randint(2, 5))]; x += .25; continue
            M.caja(x, y+R.uniform(.01, .06), z, x+w-.003, y+.27, z+t, R.choice(c)); x += w
    gondola(M, .3, 5.7, 2.9, .1, 2.9, 8, libros, .3, 0x6b4424, 0x3a2413); gondola(M, .3, 2.1, 1.7, .1, 1.5, 4, libros, .3, 0x6b4424, 0x3a2413)
    for X in (.45, 3.9): M.caja(X, .45, 0, X+1.6, 1.15, .78, 0x7d522c, 'madera'); [M.caja(X+.06+i*.25, .5+j*.3, .78, X+.24+i*.25, .74+j*.3, .78+R.uniform(.03, .16), R.choice(c), 'brillo', R.uniform(-.1, .1)) for i in range(6) for j in range(2)]
    for X in (1.3, 3, 4.7): colgante(M, X, 1.6, col=0x1f4d3a)
def ferreteria(M):
    M.caja(.35, 2.9, .9, 5.65, 2.95, 2.9, 0xb89a63, 'madera')
    for i in range(70):
        x, z, t = R.uniform(.5, 5.4), R.uniform(1.05, 2.7), R.random()
        if t < .4: M.tubo((x, 2.86, z), (x, 2.86, z-.26), .012, R.choice([0xb5402b, 0x8a5a2c, 0x222222]), 'pintado'); M.caja(x-.07, 2.83, z, x+.07, 2.88, z+.05, 0x9aa0a4, 'metal')
        elif t < .7: M.tubo((x, 2.86, z), (x+.02, 2.86, z-.22), .009, 0xb9bec2); M.tubo((x, 2.86, z-.22), (x, 2.86, z-.36), .016, R.choice([0xd8322c, 0xf2b81f, 0x2a6fc0]), 'brillo')
        else: [M.tubo((x+math.cos(k*.7)*.09, 2.85, z+math.sin(k*.7)*.09), (x+math.cos(k*.7+.7)*.09, 2.85, z+math.sin(k*.7+.7)*.09), .016, R.choice([0xe8722a, 0x2f9a4a, 0x1c1d22]), 'brillo') for k in range(9)]
    gondola(M, .45, 2.3, .6, .2, 2.0, 5, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, [0xd8322c, 0xf2b81f, 0x2a6fc0, 0x9aa0a4, 0x3a3d40], (.1, .26), .35), col=0x8d9398, fondo=0x6a6f73); mostrador(M, 2.9, 5.5, 1.7, 0x8a6a3e, 0xa88a58)
    for i in range(9): r = .1; M.torno(3.1+i % 5*.26, .62+i//5*.28, 0 if i < 5 else 0, [(r, 0), (r, .24), (r*.98, .25)], R.choice([0xf3f4f4, 0xd8322c, 0x2a6fc0, 0xf2b81f]), 'brillo', 18)
    for i in range(5): M.tubo((5.2+i*.08, .7, 0), (5.25+i*.07, .95, 1.5), .016, 0x9a6a36, 'madera')
def ropa(M):
    for i, x in enumerate((.75, 1.45, 4.15, 4.8, 5.35)): maniqui(M, x, .75+R.uniform(0, .2), .18, R.choice([0xb5302f, 0xf0ece2, 0x2b5d57, 0xe3b23c, 0x33548c, 0xd98aa0]), R.choice([0x1e2430, 0x3c4a6b, 0x6a4a36, 0xd9d2c2, 0x222222]))
    M.caja(.3, .35, 0, 2.05, 1.25, .18, 0xe9e4da, 'brillo'); M.caja(3.8, .35, 0, 5.7, 1.25, .18, 0xe9e4da, 'brillo')
    for X, Y in ((.5, 2.9), (2.2, 2.9), (3.9, 2.9), (4.2, 1.9)):
        M.tubo((X, Y, 1.62), (X+1.4, Y, 1.62), .014, 0xc9ced2); x = X+.05
        while x < X+1.35: c = R.choice([0xb5302f, 0xf0ece2, 0x2b5d57, 0xe3b23c, 0x33548c, 0x1e2430, 0xd98aa0, 0x8a9a7a]); M.caja(x, Y-.2, R.uniform(.7, .95), x+.035, Y+.2, 1.55, c, 'tela', R.uniform(-.12, .12)); x += R.uniform(.045, .075)
    M.caja(2.5, 3.5, .2, 3.4, 3.55, 2.4, 0x9fb0b8, 'espejo')
    for X in (1.1, 2.9, 4.8): colgante(M, X, 1.5, baja=.5, col=0xe9e4da)
def pizzeria(M):
    M.torno(4.5, 2.9, 0, [(1.0, 0), (1.0, 1.0), (.98, 1.5), (.72, 2.1), (.3, 2.45), (.25, 3.1)], 0x9a4a30, 'ladrillo', 26); M.caja(4.12, 1.86, 1.0, 4.88, 2.1, 1.48, 0x120a06); M.bola(4.5, 2.1, 1.12, .2, (1., .35, .06), 'foco', 1.5, .4, .7); mostrador(M, .5, 3.4, 2.2, 0xb5302f, 0xe9e4da)
    for i in range(4): X = .9+i*.7; M.torno(X, 2.45, 1.09, [(.21, 0), (.21, .02)], 0xc9ced2, 'metal', 22); M.torno(X, 2.45, 1.11, [(.19, 0), (.2, .02), (.17, .03)], 0xe2b04a, 'pan', 22); [M.bola(X+math.cos(k*1.1)*.11, 2.45+math.sin(k*1.1)*.11, 1.145, .022, 0xa82018 if k % 2 else 0x2f5a22, 'brillo', n=6) for k in range(6)]
    for x, y in ((1.05, .95), (2.7, 1.05), (4.6, .95)): mesita(M, x, y, 0x8a5a2c)
    for i in range(5): M.caja(.5+i*.62, 3.9, 1.7, .95+i*.62, 3.93, 2.3, R.choice(VIVOS)); M.caja(.53+i*.62, 3.88, 1.73, .92+i*.62, 3.91, 2.27, 0xe9dfc6)
    for X in (1.05, 2.7, 4.6): colgante(M, X, .95, col=0xa82018)
def cafe(M):
    gondola(M, .4, 5.6, 3.3, 1.1, 2.8, 4, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, [0x3d5a2a, 0x7a3a12, 0xc9a04a, 0x2a1a12, 0xe9e2d2, 0xa82018], (.2, .32), .95), .3, 0x4a2a16, 0x8a6a4a); mostrador(M, .8, 5.2, 2.5, 0x4a2814, 0x7a4a26); M.caja(3.4, 2.6, 1.09, 4.2, 2.95, 1.52, 0xb9bec2, 'metal'); [M.torno(3.5+i*.12, 2.75, 1.52, [(.04, 0), (.03, .05)], 0xffffff, 'brillo', 10) for i in range(6)]
    for x, y in ((.95, .85), (2.6, 1.1), (4.7, .85), (3.6, 1.75)): mesita(M, x, y)
    for X in (.95, 2.1, 3.3, 4.7): colgante(M, X, 1.0, col=0x1b1c1f)
def heladeria(M):
    mostrador(M, .6, 4.2, 1.6, 0xf5b8cb, 0xffffff, alto=.85); S = [0xf7e3b5, 0x5a2c16, 0xf3a6b8, 0x9fd8b0, 0xfaf7ef, 0xe9b04a, 0xb8324a, 0x8a5a3c, 0xbfe0ea, 0xd9c2e4]
    for i in range(12):
        for j in range(2): x, y = .75+i*.28, 1.66+j*.26; M.caja(x, y, .89, x+.25, y+.23, .97, 0xc9ced2, 'metal'); c = S[(i+j*5) % 10]; [M.bola(x+.07+a*.055, y+.07+b*.08, 1.0+R.uniform(0, .05), .06, c, 'pan', n=7) for a in range(3) for b in range(2)]
    for i in range(6): M.caja(.7+i*.8, 3.9, 1.5, 1.35+i*.8, 3.93, 2.6, S[i], 'brillo')
    for X, Y in ((1.0, .7), (2.6, .75), (5.1, .9)): mesita(M, X, Y, 0xe86a92)
    M.torno(5.35, .6, 0, [(.05, 0), (.17, .9), (.19, .95)], 0xd99a4e, 'pan', 18); [M.bola(5.35+a, .6, 1.02+b, .17, c, 'pan') for a, b, c in ((-.08, 0, 0xf3a6b8), (.09, .03, 0xfaf7ef), (0, .2, 0x5a2c16))]
    for X in (1.2, 2.9, 4.6): colgante(M, X, 1.4, baja=.55, col=0xf3a6b8)
def peluqueria(M):
    for i in range(3):
        x = .95+i*1.75; M.caja(x-.5, 3.3, 1.05, x+.5, 3.33, 2.3, 0xa9bac2, 'espejo'); M.caja(x-.6, 2.95, .85, x+.6, 3.3, .9, 0xe9e4da, 'brillo'); envases(M, x-.5, x+.5, 3.0, .9, .25, VIVOS, (.08, .2), .8); [M.bola(x-.45+k*.225, 3.3, 2.42, .035, (1., .85, .6), 'foco') for k in range(5)]
        M.torno(x, 1.9, 0, [(.28, 0), (.28, .04), (.05, .06), (.05, .42)], 0xb9bec2, 'metal', 20); M.caja(x-.28, 1.65, .44, x+.28, 2.2, .58, 0x8a1f28, 'cuero'); M.caja(x-.28, 1.58, .58, x+.28, 1.70, 1.25, 0x8a1f28, 'cuero'); M.caja(x-.14, 1.56, 1.27, x+.14, 1.66, 1.45, 0x8a1f28, 'cuero'); [M.caja(x+d-.04, 1.65, .7, x+d+.04, 2.15, .76, 0x1c1d22, 'cuero') for d in (-.33, .33)]
    for i in range(3): M.caja(4.2+i*.48, .6, .4, 4.62+i*.48, 1.0, .46, 0x1c1d22, 'cuero'); M.caja(4.2+i*.48, .98, .46, 4.62+i*.48, 1.03, .9, 0x1c1d22, 'cuero')
    M.caja(.45, .5, 0, 1.1, 1.0, .5, 0x7a5230, 'madera'); [M.caja(.5+k*.12, .55, .5+k*.012, .75+k*.12, .9, .512+k*.012, R.choice(VIVOS), 'brillo') for k in range(4)]
def almacen(M):
    for X in (.35, 2.35, 4.2): gondola(M, X, X+1.45, 1.5, .15, 1.95, 5, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, VIVOS, (.12, min(.3, h)), .4), col=0xf1f1ee)
    gondola(M, .3, 5.7, 3.1, .15, 2.85, 7, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, VIVOS, (.12, min(.3, h)), .5), col=0xf1f1ee)
    for i in range(5): X = .55+i*.5; [M.torno(X+k % 2*.2, .6+k//2*.2, 0, [(.09, 0), (.09, .3), (.03, .38), (.03, .42)], R.choice([0x7fb8d8, 0x2f7a3d, 0x111111]), 'brillo', 12) for k in range(4)]
    for i in range(4): M.caja(3.9+i*.44, .5, 0, 4.3+i*.44, .9, .28*R.randint(2, 4), R.choice([0xd8322c, 0x2a6fc0, 0xc9a26a]), 'brillo')
def celulares(M):
    for X in (.35, 3.95): M.caja(X, .45, 0, X+1.7, 1.0, .9, 0x1b1e24, 'brillo'); [M.caja(X+.08+i*.2, .5+j*.15, .9, X+.18+i*.2, .53+j*.15, 1.08, 0x0c0e12, 'brillo') for i in range(8) for j in range(3)]; [M.caja(X+.088+i*.2, .495+j*.15, .91, X+.172+i*.2, .5+j*.15, 1.07, tuple(np.array(lin(R.choice(VIVOS)))*.9), 'pantalla') for i in range(8) for j in range(3)]
    for i in range(18):
        for j in range(6): x, z = .45+i*.29, 1.0+j*.3; M.caja(x, 3.0, z, x+.13, 3.03, z+.24, R.choice(VIVOS), 'brillo')
    M.caja(.3, 3.05, .9, 5.7, 3.08, 2.85, 0x22262e); mostrador(M, 1.2, 4.8, 2.0, 0x22262e, 0x46b6c8); M.caja(2.0, 3.6, 1.9, 4.0, 3.65, 2.8, tuple(np.array((.1, .5, .9))), 'pantalla'); [M.caja(.35, 1.2+i*.0, 2.92, 5.65, 1.24, 2.95, (.2, .7, 1.), 'pantalla') for i in range(1)]
def jugueteria(M):
    c = VIVOS
    gondola(M, .35, 5.65, 2.9, .1, 2.8, 6, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, c, (.14, min(.34, h)), .05), col=0xf7d84a, fondo=0x46b6c8); M.caja(.3, .35, 0, 2.3, 1.3, .3, 0xd94f86, 'brillo'); M.caja(3.7, .35, 0, 5.7, 1.3, .3, 0x2a6fc0, 'brillo')
    for x, y, k in ((.8, .8, 0xa8703c), (1.5, .7, 0xe9d2a8), (4.2, .8, 0x6a4326)): M.bola(x, y, .58, .22, k, 'tela', 1, .85, 1.1); M.bola(x, y-.03, .95, .16, k, 'tela'); [M.bola(x+d*.12, y, 1.08, .06, k, 'tela') for d in (-1, 1)]; [M.bola(x+d*.22, y-.06, .62, .08, k, 'tela', 1, 1, 1.5) for d in (-1, 1)]; M.bola(x, y-.18, .92, .06, 0xf3e6cf, 'tela'); M.bola(x, y-.24, .94, .018, 0x111111, 'brillo'); [M.bola(x+d*.055, y-.17, 1.0, .015, 0x111111, 'brillo') for d in (-1, 1)]
    for i in range(7): M.bola(R.uniform(2.0, 2.3) if i < 3 else R.uniform(4.7, 5.5), R.uniform(.5, 1.1), .3+.12, .12, R.choice(c), 'brillo', n=14)
    for i in range(4): M.tubo((1+i*1.3, 1.5, 3), (1+i*1.3, 1.5, 2.4), .003, 0x666666); M.caja(.8+i*1.3, 1.2, 2.3, 1.2+i*1.3, 1.9, 2.34, R.choice(c), 'brillo', .5); M.caja(.55+i*1.3, 1.5, 2.34, 1.45+i*1.3, 1.64, 2.36, R.choice(c), 'brillo', .5)
def carniceria(M):
    M.caja(.35, 1.0, 0, 5.3, 1.9, .5, 0xf3f4f4, 'brillo'); M.caja(.35, 1.05, .5, 5.3, 1.85, .56, 0xd9dcdd, 'metal'); M.caja(.35, 1.75, .56, 5.3, 1.9, 1.3, 0xf3f4f4, 'brillo'); M.caja(.35, 1.0, 1.27, 5.3, 1.9, 1.33, 0xe2e5e6, 'metal')
    for i in range(6):
        for j in range(2):
            x, y, c = .42+i*.81, 1.1+j*.32, R.choice([0xb23a36, 0x9c2c2c, 0xc9605a, 0xe0a79a, 0xa8433a]); M.caja(x, y, .56, x+.74, y+.28, .60, 0xeef0f0, 'brillo'); k = R.random()
            if k < .45: [M.bola(x+.1+a*.135, y+.14, .65, .075, c, 'pan', .8, 1.5, .55, 8) for a in range(5)]
            elif k < .75: [M.tubo((x+.05, y+.04+a*.045, .64), (x+.68, y+.05+a*.045, .64), .024, 0xb5594a, 'pan') for a in range(5)]
            else: [M.caja(x+.06+a*.22, y+.04, .60, x+.25+a*.22, y+.24, .70, c, 'pan', R.uniform(-.1, .1)) for a in range(3)]
        M.caja(.6+i*.81, 1.02, .62, .78+i*.81, 1.03, .74, 0xffffff, 'brillo')
    M.tubo((.5, 3.2, 2.65), (5.5, 3.2, 2.65), .02, 0xc9ced2)
    for i in range(6):
        x = .8+i*.86; M.tubo((x, 3.2, 2.65), (x, 3.2, 2.45), .01, 0xc9ced2); t = i % 3
        if t == 0: M.bola(x, 3.2, 2.02, .24, 0x9c3a34, 'pan', .8, .55, 1.8, 12); M.bola(x+.05, 3.02, 2.1, .16, 0xe6c3b2, 'pan', .6, .4, 1.9, 10)
        elif t == 1: [M.tubo((x-.1+a*.05, 3.2, 2.45), (x-.1+a*.05, 3.2, 1.9+R.uniform(0, .12)), .024, 0xa8503f, 'pan') for a in range(5)]
        else: M.bola(x, 3.2, 2.1, .17, 0xe2b49a, 'pan', .8, .6, 2.0, 12)
    M.caja(.2, 3.9, .0, 5.8, 3.95, 1.9, 0xf2f6f6, 'brillo'); [M.caja(.2, 3.885, k*.24, 5.8, 3.9, k*.24+.012, 0xc4cccc) for k in range(8)]
    M.caja(2.5, 1.35, 1.33, 2.95, 1.7, 1.62, 0xd9dcdd, 'metal'); M.caja(4.9, 2.6, 0, 5.6, 3.3, .85, 0x9a6b3c, 'madera'); M.caja(3.9, 3.86, 2.0, 5.5, 3.9, 2.75, 0xb0202a, 'brillo')
def zapateria(M):
    def zapas(a, b, y, z, h):
        x = a+.06
        while x < b-.22:
            c = R.choice([0x1c1c20, 0x6b3a1e, 0x8a5a2c, 0xf0ece2, 0xb5302f, 0x2b3f6a, 0x3a5a3a]); t = R.random()
            for d in (0, .1):
                M.bola(x+d, y+.10, z+.045, .045, c, 'cuero', 1, 2.1, .8, 9); M.caja(x+d-.042, y+.0, z, x+d+.042, y+.24, z+.02, 0xe9e2d2 if t < .5 else 0x221a14)
                if t > .25: M.torno(x+d, y+.17, z+.03, [(.042, 0), (.04, .09 if t < .7 else .2), (.03, .09 if t < .7 else .2)], c, 'cuero', 10)
            x += .27
    gondola(M, .4, 5.6, 2.9, .35, 2.85, 7, zapas, .33, 0xcaa06a, 0xa87c4c)
    for X in (.45, 4.0): gondola(M, X, X+1.55, .6, .25, 1.5, 4, zapas, .35, 0xe9e4da, 0xcaa06a)
    M.caja(2.3, 1.7, .0, 3.9, 2.15, .42, 0x7a2a2a, 'cuero')
    for i in range(26): x = .45+(i % 13)*.4; M.caja(x, 3.5, 2.9-.17*(i//13), x+.36, 3.85, 3.05-.17*(i//13), R.choice([0xd9a93f, 0xe9e2d2, 0xb8453c, 0x3f6fa3]), 'pintado')
    for X in (1.2, 3.0, 4.8): colgante(M, X, 1.5, baja=.5, col=0x8a5a2c)
def optica(M):
    def anteojos(a, b, y, z, h):
        x = a+.06
        while x < b-.16:
            c = R.choice([0x16171b, 0x6b2f1a, 0x9a1f2a, 0x2a4a7a, 0xc9a04a, 0x3a3a3e])
            for d in (0, .075): M.torno(x+d, y+.06, z+.05, [(.03, -.008), (.034, 0), (.03, .008)], c, 'brillo', 12); M.bola(x+d, y+.055, z+.06, .027, 0x26343c if R.random() < .4 else 0xa9c4cc, 'espejo', 1, .2, 1, 8)
            M.caja(x+.02, y+.05, z+.06, x+.055, y+.06, z+.07, c, 'brillo'); x += .21
    gondola(M, .4, 5.6, 2.9, .5, 2.8, 12, anteojos, .2, 0xf6f8f8, 0xe6edf0)
    for X in (.45, 4.1): M.caja(X, .5, 0, X+1.45, 1.05, .8, 0xf4f6f7, 'brillo'); gondola(M, X+.05, X+1.4, .55, .82, 1.5, 4, anteojos, .2, 0xffffff, 0x2a8aa0)
    mostrador(M, 2.2, 4.0, 1.9, 0xf4f6f7, 0x2a8aa0); M.caja(2.45, 2.0, 1.09, 2.8, 2.05, 1.5, 0xa9bac2, 'espejo'); M.caja(4.5, 3.84, 1.0, 5.3, 3.9, 2.4, (.9, .95, 1.), 'pantalla')
    for k, n in enumerate((1, 2, 3, 4, 5)): [M.caja(4.9-n*.065+a*.13+.02, 3.82, 2.15-k*.24, 4.9-n*.065+a*.13+.10, 3.84, 2.28-k*.24-(k*.012), 0x111111) for a in range(n)]
def floreria(M):
    H = [0x2f6a2a, 0x3f7f35, 0x1f5526, 0x5a8f3a]; P = [0xd9304a, 0xf2b63a, 0xf3a6c8, 0xffffff, 0x8a4ab0, 0xe8642a, 0xf6e26a]
    def ramo(x, y, z, r, c, n=16):
        for k in range(n): a, q = R.uniform(0, 6.28), r*math.sqrt(R.random()); X, Y, Z = x+math.cos(a)*q, y+math.sin(a)*q, z+.38+R.uniform(-.06, .08)-(q/r)**2*.09; M.tubo((x+math.cos(a)*q*.3, y+math.sin(a)*q*.3, z+.1), (X, Y, Z), .005, R.choice(H), 'pintado', 4); M.bola(X, Y, Z, R.uniform(.035, .052), c if R.random() < .8 else R.choice(P), 'fruta', 1, 1, .8, 6)
        for k in range(8): a = R.uniform(0, 6.28); M.bola(x+math.cos(a)*r*.9, y+math.sin(a)*r*.9, z+.27, .07, R.choice(H), 'fruta', .6, 1.2, .35, 6)
    for f in range(3):
        M.caja(.35, .5+f*.55, 0, 5.65, 1.0+f*.55, .12+f*.34, 0x8a6a42, 'madera')
        for i in range(9): x = .65+i*.58; z = .12+f*.34; M.torno(x, .75+f*.55, z, [(.10, 0), (.14, .28), (.13, .28)], R.choice([0x9aa0a4, 0x2a2c30, 0xd9d2c2, 0x3f6f52]), 'metal', 14); ramo(x, .75+f*.55, z+.12, .19, R.choice(P))
    gondola(M, .5, 5.5, 3.1, 1.2, 2.8, 3, lambda a, b, y, z, h: [(M.torno(x, y+.15, z, [(.07, 0), (.1, .16), (.09, .16)], 0xb5623a, 'pintado', 12), [M.bola(x+R.uniform(-.09, .09), y+.15+R.uniform(-.07, .07), z+.22+R.uniform(0, .14), .07, R.choice(H), 'fruta', .7, .7, 1.3, 6) for _ in range(7)]) for x in np.arange(a+.2, b-.1, .36)], .33, 0x6b4a2a, 0x3a4a34)
    for X in (1.2, 3.0, 4.8): colgante(M, X, 1.8, baja=.45, col=0x2c5a3a)
def parrilla(M):
    M.caja(3.3, 2.6, 0, 5.7, 3.9, .95, 0x8a4a34, 'ladrillo'); M.caja(3.3, 2.6, 1.9, 5.7, 3.9, 3.1, 0x8a4a34, 'ladrillo'); M.caja(3.3, 3.8, .95, 5.7, 3.9, 1.9, 0x1a0f0a); M.caja(3.45, 2.75, .95, 5.55, 3.7, .99, (1., .28, .05), 'pantalla')
    for i in range(22): M.tubo((3.45+i*.1, 2.7, 1.16), (3.45+i*.1, 3.7, 1.2), .008, 0x55585c)
    for i in range(13): x, y = R.uniform(3.6, 5.4), R.uniform(2.8, 3.4); c = R.choice([0x7a2f1c, 0x5a2414, 0x9a4a2a]); M.bola(x, y, 1.24, .11, c, 'pan', 1.5, .9, .5, 8) if R.random() < .5 else [M.tubo((x-.16, y+k*.06, 1.23), (x+.16, y+k*.06, 1.23), .025, 0x8a3a22, 'pan') for k in range(3)]
    gondola(M, .35, 2.9, 3.4, 1.0, 2.8, 4, lambda a, b, y, z, h: envases(M, a, b, y, z, .33, [0x2a0f14, 0x1f3a22, 0x3a1a10, 0x5a1a22], (.26, .33), 1), .33, 0x5a3216, 0x3a2012); mostrador(M, .6, 3.0, 2.5, 0x5a3216, 0x8a5a2c)
    for x, y in ((1.05, .9), (2.8, 1.2), (4.7, .95)):
        mesita(M, x, y, 0x3a2012); M.torno(x, y, .765, [(.335, 0), (.34, .012), (0.001, .013)], 0xf2eee4, 'tela', 22); M.torno(x-.1, y+.1, .775, [(.035, 0), (.035, .17), (.013, .23), (.013, .29)], 0x1f2a1a, 'brillo', 12)
    for i in range(5): M.caja(.5+i*.5, 3.92, .2, .85+i*.5, 3.95, .8, R.choice(VIVOS))
    for X in (1.05, 2.8, 4.7): colgante(M, X, .95, col=0x6a1a14)
    M.tubo((.5, 1.6, 2.85), (3.0, 1.6, 2.85), .014, 0x3a2a1a, 'madera'); [M.bola(.8+i*.5, 1.6, 2.62, .11, 0xb5623a, 'pan', .7, .7, 1.5, 8) for i in range(5)]
def loteria(M):
    M.caja(.3, 3.2, 0, 5.7, 3.25, 2.95, 0x1f4f9a); mostrador(M, .6, 5.4, 2.4, 0xf2c31f, 0xf4f4f2)
    for i in range(3): x = 1.1+i*1.45; M.caja(x, 2.5, 1.09, x+.5, 2.8, 1.5, 0x22262b, 'brillo'); M.caja(x+.04, 2.49, 1.14, x+.46, 2.5, 1.44, (.3, .6, 1.), 'pantalla')
    for j in range(2):
        for i in range(10): x = .55+i*.5; M.caja(x, 3.17, 1.95+j*.45, x+.42, 3.2, 2.32+j*.45, 0xf4f4f2, 'brillo'); [M.caja(x+.05, 3.155, 2.0+j*.45+k*.09, x+.05+R.uniform(.15, .3), 3.17, 2.05+j*.45+k*.09, R.choice([0x15171a, 0xc9232b])) for k in range(3)]
    for X in (.4, 4.05):
        M.caja(X, .5, .5, X+1.6, .54, 2.3, 0xf4f4f2)
        for a in range(6):
            for b in range(5): c = R.choice(VIVOS); M.caja(X+.05+a*.255, .485, .56+b*.345, X+.28+a*.255, .5, .86+b*.345, c, 'brillo'); M.bola(X+.165+a*.255, .48, .73+b*.345, .06, 0xffffff, 'brillo', 1, .2, 1, 10)
    for i in range(8): M.bola(.75+i*.65, 1.6, 2.72, .15, VIVOS[i], 'brillo', n=14)
    M.caja(2.3, 1.2, 0, 2.35, 1.6, 1.1, 0xc9ced2, 'metal'); M.caja(2.1, 1.1, 1.1, 3.1, 1.7, 1.14, 0xe9e4da, 'madera')
# nombre: (dibujo, pared, marco, zócalo, puerta (x), luz, piso, textos del vidrio)
LOC = {
 'kiosco': (kiosco, 0xd9d2c2, 0xb9bec2, 0x8a1f28, 3.55, (1, .97, .9), 0xb9ada0, [('ABIERTO 24 HS', 2.0, 2.55, .11, 0xd8322c)]),
 'panaderia': (panaderia, 0xe9dcc2, 0x6b4424, 0x6f5136, 2.55, (1, .82, .58), 0xa98e6a, [('FACTURAS · PAN · TORTAS', 1.35, 2.55, .10, 0xf7e9c8)]),
 'farmacia': (farmacia, 0xe7ecec, 0xf2f4f4, 0x2f7a55, 2.55, (.93, 1, 1), 0xd9dedd, [('PRESIÓN · INYECCIONES', 4.75, 2.55, .09, 0x1d8a4d)]),
 'verduleria': (verduleria, 0xdfe3d2, 0x3c6b3a, 0x4a5a42, None, (1, .95, .82), 0x9a958a, []),
 'libreria': (libreria, 0x7f8f88, 0x2e3a34, 0x252f2a, 2.55, (1, .80, .52), 0x7a5230, [('USADOS Y NUEVOS', 4.75, 2.55, .11, 0xe9d9a8)]),
 'ferreteria': (ferreteria, 0xcfc6b2, 0x35506b, 0x35506b, 2.55, (1, .96, .88), 0x8f8a80, [('COPIAS DE LLAVES', 1.35, 2.55, .11, 0xf2d33b)]),
 'ropa': (ropa, 0x2a2b30, 0x1b1c20, 0x1b1c20, 2.35, (1, .93, .82), 0xcfc4b0, [('LIQUIDACIÓN', 4.7, 2.5, .17, 0xe0323f)]),
 'pizzeria': (pizzeria, 0xe9e0cc, 0x2f6b3c, 0xa82018, 2.9, (1, .80, .52), 0xb5a58a, [('MUZZA · FAINÁ · MOSCATO', 1.45, 2.55, .10, 0xf7e9c8)]),
 'cafe': (cafe, 0x3a2418, 0x3a2212, 0x1e120b, 2.55, (1, .76, .46), 0xe9e2d2, [('CAFÉ · BILLARES', 1.35, 2.5, .12, 0xe9c46a), ('MINUTAS', 4.75, 2.5, .12, 0xe9c46a)]),
 'heladeria': (heladeria, 0xfbe9ee, 0xffffff, 0xe86a92, 4.0, (1, .95, .92), 0xf3e9e2, [('1/4 · 1/2 · 1 KILO', 1.6, 2.55, .11, 0xd94f86)]),
 'peluqueria': (peluqueria, 0xd8dde2, 0x8a1f28, 0x8a1f28, 2.9, (1, .95, .88), 0xd9d6cf, [('CORTE Y BARBA', 4.8, 2.5, .12, 0x8a1f28)]),
 'almacen': (almacen, 0xe3ddd0, 0xa82018, 0x6a6f73, 2.55, (.95, 1, .98), 0xbfbab0, [('OFERTA DEL DÍA', 1.35, 2.55, .13, 0xf2c31f)]),
 'celulares': (celulares, 0x2c313a, 0x46b6c8, 0x14171c, 2.35, (.85, .95, 1), 0x6a7078, [('SE REPARA EN EL ACTO', 4.75, 2.5, .09, 0x7fe3f2)]),
 'jugueteria': (jugueteria, 0xf4ecd2, 0xe8722a, 0x2a6fc0, 2.55, (1, .96, .88), 0xe2d6c0, [('COTILLÓN', 4.75, 2.55, .14, 0xd94f86)]),
 'carniceria': (carniceria, 0xf0efe9, 0xb9bec2, 0x9a1f26, 2.55, (1, .96, .93), 0xd9d6cf, [('NOVILLITO · POLLO · CERDO', 1.35, 2.55, .09, 0xb0202a)]),
 'zapateria': (zapateria, 0x6a4a34, 0x2c1d14, 0x2c1d14, 2.55, (1, .86, .64), 0xa98e6a, [('CUERO VACUNO', 4.75, 2.55, .11, 0xf0dca6)]),
 'optica': (optica, 0xdfe7ea, 0x2a8aa0, 0x2a8aa0, 2.55, (.94, .98, 1), 0xd9dedd, [('RECETAS EN EL DÍA', 1.35, 2.55, .09, 0x14586a)]),
 'floreria': (floreria, 0x4a6a52, 0x22382a, 0x22382a, None, (1, .94, .82), 0x8f8a80, []),
 'parrilla': (parrilla, 0xa8603f, 0x3a2012, 0x3a2012, 2.4, (1, .72, .42), 0x8a5a3c, [('VACÍO · ASADO · ACHURAS', 1.3, 2.55, .09, 0xf7e9c8)]),
 'loteria': (loteria, 0xe9e6dc, 0x1f4f9a, 0xd8a012, 2.55, (1, 1, .97), 0xbfbab0, [('HOY PUEDE SER', 4.75, 2.5, .12, 0x1f4f9a)]),
}
def hacer(nombre):
    R.seed(nombre); bpy.ops.wm.read_factory_settings(use_empty=True); global TIPO; TIPO = bpy.data.fonts.load(os.environ['LETRA']) if os.environ.get('LETRA') else None; f, pared, marco, zoc, px, luz, piso, letras = LOC[nombre]; M = Malla(); f(M); F = Malla()
    # Caja del local: piso, paredes y techo.
    M.caja(.2, .2, -.02, 5.8, FO+.05, 0, piso, 'piso'); M.caja(.2, FO, 0, 5.8, FO+.05, 3.1, 0xe3ddd0); M.caja(.15, .2, 0, .2, FO, 3.1, 0xd9d3c6); M.caja(5.8, .2, 0, 5.85, FO, 3.1, 0xd9d3c6); M.caja(.2, .2, 3.1, 5.8, FO, 3.15, 0xe9e6de)
    for X in (1.3, 3.0, 4.7):
        for Y in (1.0, 2.4): M.caja(X-.5, Y-.05, 3.07, X+.5, Y+.05, 3.1, tuple(luz), 'tubo')
    # Frente: pilares, dintel, zócalo, marcos y puerta con volumen.
    F.caja(0, 0, 0, .25, .25, AL, pared, 'pared'); F.caja(5.75, 0, 0, 6, .25, AL, pared, 'pared'); F.caja(.25, 0, 2.95, 5.75, .25, AL, pared, 'pared'); F.caja(0, -.05, 4.0, 6, .1, AL, 0xd9d2c2, 'pared'); F.caja(0, -.02, 0, .26, .0, .55, zoc, 'pared'); F.caja(5.74, -.02, 0, 6, .0, .55, zoc, 'pared'); F.caja(.25, -.03, 2.86, 5.75, .1, 3.02, 0x8d9398, 'metal')
    z0 = .42 if px is not None else .0; cortes = [.25, 5.75] if px is None else [.25, px, px+.95, 5.75]
    for a, b in (((.25, 5.75),) if px is None else ((.25, px), (px+.95, 5.75))):
        if z0: F.caja(a, .02, 0, b, .2, z0, zoc, 'pared')
        if px is not None:
            n = max(1, round((b-a)/1.45))
            for i in range(n+1): x = a+(b-a)*i/n; F.caja(x-.025, .04, z0, x+.025, .11, 2.9, marco, 'brillo')
            F.caja(a, .04, z0, b, .11, z0+.06, marco, 'brillo'); F.caja(a, .04, 2.82, b, .11, 2.88, marco, 'brillo'); F.caja(a, .04, 2.32, b, .10, 2.36, marco, 'brillo')
    if px is not None:
        for x in (px+.03, px+.89): F.caja(x-.035, .05, 0, x+.035, .13, 2.3, marco, 'brillo')
        for z in (.0, 2.26): F.caja(px, .05, z, px+.95, .13, z+.1, marco, 'brillo')
        F.tubo((px+.78, .0, .9), (px+.78, .0, 1.35), .016, 0xd9b45a)
    for t, x, z, a, c in letras: texto(t, x, .09, z, a, c, None, 2.2)
    for k, B in (('m', M), ('f', F)):
        for mat, v in B.v.items():
            me = bpy.data.meshes.new(mat); me.from_pydata(v, [], B.f[mat]); at = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER'); n = 0
            for p, c in zip(me.polygons, B.c[mat]):
                for li in p.loop_indices: at.data[li].color = (*c, 1)
            me.update(); o = bpy.data.objects.new(k+mat, me); bpy.context.collection.objects.link(o)
            P = {'pintado': dict(ru=.6), 'brillo': dict(ru=.28, mancha=.12), 'metal': dict(ru=.3, me=.9), 'madera': dict(ru=.5, mancha=.6, grano=5), 'tela': dict(ru=.95, mancha=.3, grano=40), 'pan': dict(ru=.7, mancha=.55, grano=25), 'fruta': dict(ru=.35, mancha=.3, grano=30), 'cuero': dict(ru=.35), 'piso': dict(ru=.3, mancha=.3, grano=3), 'pared': dict(ru=.85, mancha=.45, grano=4), 'ladrillo': dict(ru=.9, mancha=.8, grano=14), 'espejo': dict(ru=.03, me=1), 'foco': dict(luz=14), 'tubo': dict(luz=9), 'pantalla': dict(luz=2.2)}[mat]; me.materials.append(material(k+mat, **P))
            if mat in ('fruta', 'pan', 'tela', 'cuero') : [setattr(p, 'use_smooth', True) for p in me.polygons]
    s = bpy.context.scene
    for X in (1.3, 3.0, 4.7):
        for Y in (1.0, 2.6): l = bpy.data.lights.new('a', 'AREA'); l.energy = 34; l.size = 1.1; l.color = luz; o = bpy.data.objects.new('a', l); o.location = (X, Y, 3.0); bpy.context.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.75, .85, 1, 1); bg.inputs[1].default_value = .55
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = AN; c.clip_end = 40; o = bpy.data.objects.new('c', c); o.location = (AN/2, -8, AL/2); o.rotation_euler = (math.pi/2, 0, 0); bpy.context.collection.objects.link(o); s.camera = o
    r = s.render; r.engine = 'CYCLES'; r.resolution_x = W; r.resolution_y = round(W*AL/AN); s.cycles.samples = MUE; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; r.threads_mode = 'FIXED'; r.threads = 2; s.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if hasattr(r.image_settings, 'media_type') is False else r.image_settings.file_format
    try: r.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; L = s.view_layers[0]; L.use_pass_z = True; L.use_pass_normal = True; L.use_pass_diffuse_color = True; L.use_pass_ambient_occlusion = True; r.filepath = f'{SAL}/{nombre}.exr'; bpy.ops.render.render(write_still=True)
import time
for n in (sys.argv[2].split(',') if len(sys.argv) > 2 else LOC): t = time.time(); hacer(n); print('LISTO', n, round(time.time()-t), 's', flush=True)
