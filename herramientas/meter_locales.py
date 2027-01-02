"""Convierte los renders de locales.py en capas de fachada: color, relieve con rugosidad, máscara de vidrio y profundidad.
Uso: python meter_locales.py CARPETA_EXR web/datos   (necesita OpenEXR, pillow y numpy)"""
import sys, json, os, numpy as np, OpenEXR
from PIL import Image
from scipy.ndimage import binary_erosion, distance_transform_edt, median_filter
ENT, SAL = sys.argv[1:3]; NOM = ['kiosco','panaderia','farmacia','verduleria','libreria','ferreteria','ropa','pizzeria','cafe','heladeria','peluqueria','almacen','celulares','jugueteria','carniceria','zapateria','optica','floreria','parrilla','loteria']
S = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c, 1e-9, None)**(1/2.4)-.055)
def talle(a, n, r=Image.LANCZOS):
    a = np.clip(a*255, 0, 255).astype('uint8'); return Image.fromarray(a).resize((n, n), r)
F = json.load(open(f'{SAL}/fachadas.json')); VIEJAS = {'kiosco_y_cerrajeria','cafe_y_pizzeria','farmacia_y_ropa','heladeria_y_libreria','parrilla_y_verduleria'}
for f in F:
    if f['nombre'] in VIEJAS: [os.remove(p) for p in (f"{SAL}/{f[k]}" for k in ('archivo','normal','noche','mascara_vidrio') if f.get(k)) if os.path.exists(p)]
HAY = {k for k, n in enumerate(NOM) if os.path.exists(f'{ENT}/{n}.exr')}  # los que no se rendericen de nuevo quedan como están
F = [f for f in F if f['nombre'] not in VIEJAS and f.get('local') not in HAY]
for f in F:
    if f['nombre'] in ('persianas_grafitis','entrada_francesa','hall_moderno','garage_y_casa','casa_baja'): f['vivienda'] = True
tot = 0
for k, n in enumerate(NOM):
    if k not in HAY: continue
    e = OpenEXR.File(f'{ENT}/{n}.exr'); c = {q.split('.', 1)[1]: v.pixels.astype(float) for p in e.parts for q, v in p.channels.items()}; z = c['Depth.Z']-8; vid = z > .19; ad = np.clip(c['Ambient Occlusion'][..., :1], .2, 1)
    lu = c['Combined'][..., :3]; m = lu[vid]; g = np.percentile(m.max(1), 88); lu = lu*(.62/g); lu = np.where(lu > .6, .6+.4*(1-np.exp(-(lu-.6)/.4)), lu); gr = lu.mean(2, keepdims=True); lu = gr+(lu-gr)*.92
    al = np.clip(c['Diffuse Color'][..., :3], 0, 1)*(ad**1.2); metal = al.max(2) < .004; al[metal] = np.clip(c['Combined'][..., :3][metal]*.7, 0, 1); col = np.where(vid[..., None], lu, al)
    nx, ny = c['Normal.X'], c['Normal.Z']; no = np.stack([np.where(vid, .5, nx*.5+.5), np.where(vid, .5, ny*.5+.5), np.full(nx.shape, .78)], 2); no[..., 2][vid] = .1
    b = f'fachadas/l{k:02d}'; talle(S(col), 1024).save(f'{SAL}/{b}_color.webp', quality=80, method=6); talle(no, 512).save(f'{SAL}/{b}_normal.webp', quality=70, method=6); Image.fromarray((vid*255).astype('uint8')).resize((512, 512), Image.BILINEAR).save(f'{SAL}/{b}_mascara.webp', quality=70, method=6); lejos = binary_erosion(vid, iterations=7); j = distance_transform_edt(~lejos, return_distances=False, return_indices=True); h = median_filter(np.clip((z-.05)/4, .03, 1)[tuple(j)], size=11); Image.fromarray((h*255).astype('uint8')).resize((512, 512), Image.NEAREST).save(f'{SAL}/{b}_hondo.webp', lossless=True, method=6)
    tot += sum(os.path.getsize(f'{SAL}/{b}_{q}.webp') for q in ('color','normal','mascara','hondo')); F.append({'capa': f'l{k:02d}', 'nombre': 'local_'+n, 'local': k, 'archivo': b+'_color.webp', 'normal': b+'_normal.webp', 'mascara_vidrio': b+'_mascara.webp', 'hondo': b+'_hondo.webp', 'tipo': 'baja', 'estilos': [0, 1, 2, 3, 4, 5, 6, 7], 'ancho_m': 6, 'alto_m': 4.2, 'pisos': 1, 'vanos': 1, 'repite_v': False, 'tenible': False})
F.sort(key=lambda f: f['local'] if f.get('local') is not None else -1); json.dump(F, open(f'{SAL}/fachadas.json', 'w'), ensure_ascii=False, indent=1); print('capas', len(F), 'locales', round(tot/1024), 'KB')
