// Nombres de los locales, dibujados una sola vez al cargar. Todos son inventados.
// Seis por rubro, en el mismo orden que herramientas/locales.py: así no hay que bajar ninguna imagen.
export const RUBROS = [
  ['#c9232b', '#fff', ['KIOSCO EL TANO', 'DRUGSTORE 25 HORAS', 'KIOSCO LO DE MIRTA', 'MAXIKIOSCO EL VUELTO', 'KIOSCO SIN CAMBIO', 'POLIRRUBRO TITO'], 'golosinas · hielo · sube'],
  ['#6b3a17', '#f7e3b8', ['PANADERÍA LA ESPIGA', 'CONFITERÍA DOÑA PETRONA', 'LA MEDIALUNA DE ORO', 'PANADERÍA EL MIÑÓN', 'FACTURAS DON BRUNO', 'LA FLOR DEL HORNO'], 'pan caliente todo el día'],
  ['#e9f3ee', '#137a43', ['FARMACIA DEL BUEN SUEGRO', 'FARMACIA SAN IBUPROFENO', 'FARMACIA LA CURITA', 'FARMACIA DEL PUEBLO', 'FARMACIA NONA', 'FARMACIA LA RECETA'], 'perfumería · presión'],
  ['#2c7a3a', '#fff', ['VERDULERÍA DOÑA COCA', 'LA PAPA FELIZ', 'VERDULERÍA EL ZAPALLO', 'FRUTAS DON ROQUE', 'LO DE LA BATATA', 'EL REY DEL TOMATE'], 'fruta fresca todos los días'],
  ['#1f4a3a', '#f0dca6', ['LIBRERÍA EL ALEPH ROTO', 'LIBROS DE PASO', 'LA TAPA DURA', 'LIBRERÍA EL SEÑALADOR', 'EL ÚLTIMO CAPÍTULO', 'LIBRERÍA PUNTO Y COMA'], 'usados · nuevos · imposibles'],
  ['#1d4f86', '#ffe14a', ['FERRETERÍA EL TORNILLO', 'CERRAJERÍA DON BETO', 'BULONERA LA TUERCA', 'FERRETERÍA EL CLAVO', 'SANITARIOS LA CANILLA', 'PINTURERÍA BROCHA GORDA'], 'copias de llaves en el acto'],
  ['#17181c', '#f4efe4', ['LA PERCHA LOCA', 'MODAS SUSANITA', 'TIENDA EL OVILLO', 'CASA PIRULA', 'JEANS EL PARCHE', 'BOUTIQUE LA NOVENA'], 'moda · arreglos'],
  ['#a51d1d', '#fff3c9', ['PIZZERÍA LOS 3 PRIMOS', 'PIZZERÍA LA FUGAZZA', 'EL PALACIO DE LA MUZZA', 'PIZZERÍA DON CICHILO', 'LA PORCIÓN GIGANTE', 'PIZZERÍA EL FAINÁ'], 'de parado o sentado'],
  ['#3a1d10', '#efc873', ['CAFÉ EL ZORZAL DISTRAÍDO', 'BAR LOS ANGELITOS DE ATRÁS', 'CAFÉ EL CORTADITO', 'BAR LA LÁGRIMA', 'CAFÉ TRES MESAS', 'BAR EL TIEMPO PERDIDO'], 'café · bar · billares'],
  ['#e0618f', '#fff', ['HELADERÍA LA NONA', 'HELADOS EL CUCURUCHO', 'HELADERÍA POLO SUR', 'GELATO DI BARRIO', 'HELADOS DULCE DE LECHE', 'HELADERÍA EL SAMBAYÓN'], 'más de 40 gustos'],
  ['#f2f2ee', '#a11a28', ['PELUQUERÍA ROBERTO', 'BARBERÍA EL JOPO', 'PELUQUERÍA UNISEX MABEL', 'BARBERÍA LA PATILLA', 'PELOS Y SEÑALES', 'PELUQUERÍA EL FLEQUILLO'], 'corte · barba · chisme'],
  ['#d8a012', '#7a1414', ['AUTOSERVICIO LA MURALLA', 'ALMACÉN DON JACINTO', 'AUTOSERVICIO EL DRAGÓN', 'ALMACÉN LA ESQUINA', 'FIAMBRERÍA EL SALAMÍN', 'AUTOSERVICIO 9 DE OROS'], 'ofertas todos los días'],
  ['#14212c', '#62e0f5', ['CELULARES EL CARGADOR', 'TECNO ONCE', 'REPARO TU CELU', 'CASA SEÑAL', 'FUNDAS Y FUNDITAS', 'EL REY DEL CABLE'], 'se repara en el acto'],
  ['#2a63b0', '#ffe14a', ['JUGUETERÍA EL TROMPO', 'COTILLÓN LA MATRACA', 'JUGUETERÍA PITUFÓN', 'COTILLÓN FELIZ DÍA', 'JUGUETERÍA LA BOLITA', 'PAPELERA LA SERPENTINA'], 'cotillón · disfraces'],
].map(([c, l, n, b]) => ({ c, l, n, b: b.toUpperCase() }));
const TOLDOS = [['#b3202c', '#f5efe0'], ['#1f6b3c', '#f5efe0'], ['#1d4f86', '#f5efe0'], ['#c25a12', '#f5efe0'], ['#5c1220', '#5c1220'], ['#22443a', '#22443a'], ['#d9a62a', '#7a1414'], ['#3a3d42', '#55595f']];

/** Láminas de carteles y de toldos, en el mismo formato que las fachadas bajadas. */
export function laminas(lado) {
  const hoja = f => { const c = document.createElement('canvas'); c.width = c.height = lado; const x = c.getContext('2d'); x.scale(lado / 1024, lado / 1024); f(x); return c; }, total = RUBROS.length * 6, L = [];
  for (let h = 0; h * 32 < total; h++) L.push(hoja(x => { for (let k = 0; k < 32 && h * 32 + k < total; k++) { const s = h * 32 + k, r = RUBROS[s / 6 | 0], v = s % 6, X = (k % 2) * 512, Y = (k >> 1) * 64, otro = v % 3 === 2, fondo = otro ? r.l : r.c, tinta = otro ? r.c : r.l; x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, 512, 64); x.clip(); x.fillStyle = fondo; x.fillRect(0, 0, 512, 64); const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#ffffff2a'); g.addColorStop(.5, '#0000'); g.addColorStop(1, '#00000038'); x.fillStyle = g; x.fillRect(0, 0, 512, 64); x.strokeStyle = tinta; x.globalAlpha = .75; x.lineWidth = v % 2 ? 3 : 1.5; x.strokeRect(5, 5, 502, 54); x.globalAlpha = 1; x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = ['900 {}px Archivo,sans-serif', '400 {}px Chango,sans-serif', '800 {}px Archivo,sans-serif'][v % 3], dos = v % 2 === 0; let t = dos ? 33 : 40; do x.font = f.replace('{}', t--); while (x.measureText(r.n[v]).width > 470); x.fillText(r.n[v], 256, dos ? 27 : 34); if (dos) { x.font = '600 13px Archivo,sans-serif'; x.fillText(r.b, 256, 49); } x.restore(); } }));
  L.push(hoja(x => TOLDOS.forEach(([a, b], i) => { const Y = 1024 - (i + 1) * 128; for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? b : a; x.fillRect(k * 64, Y, 65, 128); } x.fillStyle = '#00000014'; for (let k = 0; k < 64; k++) x.fillRect(k * 16, Y, 5, 128); x.fillStyle = '#0003'; x.fillRect(0, Y + 93, 1024, 3); }))); return L;
}
