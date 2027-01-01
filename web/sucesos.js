// Qué pasa hoy en la calle: obras, marchas, choques, peleas, bares y fiestas. Acá se decide y se reparte; el dibujo está en escena.js.
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const RADIO = { cesto: [.3, 0], bolardo: [.16, 2], diarios: [1.5, 2], contenedor: [1.0, 1], cable_poste: [.2, 2], banco: [.7, 1], kiosco_flores: [1.1, 1], cono: [.25, 0], valla: [.75, 0], monton: [1.3, 2], aplanadora: [1.5, 2], caño: [.6, 1], cartel: [.35, 0], auto: [1.1, 2], motor: [1.0, 2], mesa: [.55, 0], silla: [.3, 0], bombo: [.4, 0], maceta: [.35, 1] };

/** Punto y rumbo del recorrido a `s` metros. `p` es x, y, metros. */
export function punto(p, s) { let a = 0, b = p.length / 3 - 1; while (b - a > 1) { const m = a + b >> 1; p[m * 3 + 2] <= s ? a = m : b = m; } const i = a * 3, j = b * 3, l = Math.max(p[j + 2] - p[i + 2], .001), t = Math.max(0, Math.min(1, (s - p[i + 2]) / l)); return { x: p[i] + (p[j] - p[i]) * t, y: p[i + 1] + (p[j + 1] - p[i + 1]) * t, a: Math.atan2(p[j + 1] - p[i + 1], p[j] - p[i]) }; }

/** Cambia un tramo del recorrido por un desvío y corre paradas y cruces. */
function desviar(R, D) {
  const P = [], de = R.p; let s = 0; const va = (x, y) => { const n = P.length; if (n) { const d = Math.hypot(x - P[n - 3], y - P[n - 2]); if (d < .05) return; s += d; } P.push(x, y, s); };
  for (let i = 0; i < de.length; i += 3) if (de[i + 2] <= D.s0) va(de[i], de[i + 1]); const ini = s; for (let i = 0; i < D.p.length; i += 2) va(D.p[i], D.p[i + 1]); const fin = s; let vuelve = null; for (let i = 0; i < de.length; i += 3) if (de[i + 2] > D.s1) { va(de[i], de[i + 1]); vuelve ??= s - de[i + 2]; } const mas = vuelve ?? 0;
  const pasa = l => l.map((c, i) => [c, i]).filter(([c]) => (c.s ?? c[0]) < D.s0 - 1 || (c.s ?? c[0]) > D.s1 + 1), corre = v => v > D.s0 ? v + mas : v;
  return { ...R, p: P, paradas: R.paradas.filter((q, i) => !D.saltea.includes(i)).map(q => ({ ...q, s: corre(q.s) })), cruces: [...pasa(R.cruces).map(([c]) => [corre(c[0]), c[1], c[2]]), ...D.cruces.map(c => [ini + c[0], c[1], c[2]])].sort((a, b) => a[0] - b[0]), lugares: (R.lugares ?? []).filter(l => l[0] < D.s0 - 60 || l[0] > D.s1 + 60).map(l => [corre(l[0]), l[1], l[2]]), desvio: { s0: ini, s1: fin, salteadas: D.saltea.map(i => R.paradas[i].n), viejo: de } };
}

/** Arma lo que pasa en un viaje. Con la misma semilla sale siempre lo mismo. `siempre` fuerza eventos, para probar. */
export function armarSucesos(d, R, { semilla = 1, noche = false, siempre = false, cuantos = 1 } = {}) {
  const r = azar(semilla ^ 0x5bd1e995), de = l => l[r() * l.length | 0], lista = [], cosas = [], gente = [], obst = [], cerrar = []; let rec = { ...R, lugares: R.lugares ?? [] };
  const cosa = (k, x, y, a, extra) => { const [ra, m] = RADIO[k]; cosas.push({ k, x, y, a, r: ra, m, ...extra }); }, persona = (x, y, a, clip, quien = [0, 1, 2, 4, 5, 6, 7, 8, 9][r() * 9 | 0], mas) => gente.push({ x, y, a, clip, quien, f: r() * 9, ...mas });
  // Uno de cada tres viajes, si se puede, tiene una calle cortada y un desvío.
  const DS = R.desvios ?? []; if (DS.length && cuantos > 0 && (siempre || r() < .36)) {
    const D = de(DS), tipo = de(['marcha', 'marcha', 'caños', 'asfalto']), [x, y, a, w] = D.corte, c = Math.cos(a), s = Math.sin(a), en = (f, l) => [x + c * f - s * l, y + s * f + c * l]; rec = desviar(rec, D); cerrar.push(D.cuadra); const n = Math.max(3, Math.round(w / 1.55));
    for (let i = 0; i < n; i++) cosa('valla', ...en(-5, (i - (n - 1) / 2) * 1.55), a); cosa('cartel', ...en(-6.6, w / 2 - .8), a, { texto: 'DESVÍO' }); cosa('cartel', ...en(-6.6, -w / 2 + .8), a, { texto: tipo === 'marcha' ? 'CORTADO' : 'EN OBRA' });
    const S = { tipo, x: en(8, 0)[0], y: en(8, 0)[1], a, s: rec.desvio.s0, w, corta: true, salteadas: rec.desvio.salteadas }; lista.push(S);
    if (tipo === 'marcha') { const filas = Math.min(9, D.fondo / 2.2 | 0); S.pancartas = []; for (let f = 0; f < filas; f++) for (let k = 0; k < Math.min(7, w / 1.25 | 0); k++) { const q = en(1 + f * 2.1 + r() * .7, (k - (Math.min(7, w / 1.25 | 0) - 1) / 2) * 1.25 + (r() - .5) * .4); persona(...q, a + Math.PI + (r() - .5) * .5, f === 0 ? 1 : de([4, 4, 1, 0]), undefined, { salta: r() < .5, marcha: true }); } for (let f = 0; f < 3; f++) S.pancartas.push([...en(.3 + f * 6, 0), a, Math.min(w - 1, 6), f]); for (let k = 0; k < 3; k++) cosa('bombo', ...en(3.4, (k - 1) * 2.2), a); }
    else obra(tipo, en, a, Math.min(26, D.fondo - 8), w, 0);
  }
  /** Una obra en la zona de `largo` por `ancho`, corrida `lat` metros del eje. */
  function obra(tipo, en, a, largo, ancho, lat) {
    const P = (f, l) => en(f, l + lat); if (tipo === 'caños') { lista.at(-1).zanja = [...P(largo / 2, 0), a, largo - 7, Math.min(ancho - 1.2, 1.7)]; cosa('monton', ...P(largo - 2.6, 0), a); cosa('caño', ...P(3, .2), a); persona(...P(largo / 2 - 2, ancho / 2 - .3), a - 1.6, 1, 3); persona(...P(largo / 2 + 1, ancho / 2 - .2), a - 1.5, 4, 3, { pica: true }); }
    else if (tipo === 'asfalto') { lista.at(-1).brea = [...P(largo / 2, 0), a, largo - 4, ancho - .6]; cosa('aplanadora', ...P(largo * .62, 0), a); persona(...P(largo * .3, .3), a, 4, 3, { pica: true }); persona(...P(largo * .36, -.6), a + 2, 1, 3); }
    else { lista.at(-1).pozo = [...P(largo / 2, 0), a, largo - 6, ancho - .8]; cosa('monton', ...P(largo - 3, .1), a); persona(...P(largo / 2 - 1.4, 0), a, 4, 3, { pica: true, martillo: true }); persona(...P(3.4, .4), a + 1, 1, 3); persona(...P(4.2, -.5), a - 2, 1, 3); }
  }
  // Y de una a tres cosas más, lejos una de otra.
  const puestos = []; let q = siempre ? 3 : r() < .2 ? 0 : 1 + (r() * 2.4 | 0); const L = rec.lugares.filter(l => l[1] + l[2] > 7.4); for (let i = 0; i < 40 && q > 0 && L.length; i++) {
    const l = de(L); if (puestos.some(s => Math.abs(s - l[0]) < 260) || rec.desvio && l[0] > rec.desvio.s0 - 90 && l[0] < rec.desvio.s1 + 90) continue; const tipo = de(['pozo', 'caños', 'asfalto', 'choque', 'choque', 'moto', 'pelea']), { x, y, a } = punto(rec.p, l[0]), c = Math.cos(a), s = Math.sin(a), en = (f, k) => [x + c * f - s * k, y + s * f + c * k]; puestos.push(l[0]); q--;
    // Va contra un cordón que deje pasar; si entra en los dos, casi siempre del que queda más cerca.
    const cabe = [1, 2].map(i => l[i] >= 4.3), lado = cabe[0] && cabe[1] ? (r() < .65) === (l[1] < l[2]) ? 1 : -1 : l[1] >= l[2] ? 1 : -1, borde = lado > 0 ? l[1] : l[2], an = Math.min(2.7, borde - 1.95); const S = { tipo, x, y, a, s: l[0], corta: false }; lista.push(S);
    if (tipo === 'pelea' || an < 1.5) { S.tipo = 'pelea'; const v = l[1] + 1.5, p = en(0, v); S.x = p[0]; S.y = p[1]; persona(...en(-.5, v), a, 4, de([0, 3, 5, 6]), { pelea: 1 }); persona(...en(.5, v), a + Math.PI, 4, de([2, 3, 6]), { pelea: 2 }); for (let k = 0; k < 7; k++) { const t = k / 7 * 6.28 + .4, rr = 1.9 + r() * .5, e = en(Math.cos(t) * rr, v + Math.sin(t) * Math.min(rr, 1.35)); persona(...e, a + t + Math.PI, de([1, 1, 5, 4])); } continue; }
    const cen = lado * (borde - an / 2), la = tipo === 'choque' || tipo === 'moto' ? 11 : 15, e0 = (f, k) => en(f - la / 2, k); S.x = en(0, cen)[0]; S.y = en(0, cen)[1];
    for (let f = 0; f <= la; f += 2.4) { cosa('cono', ...e0(f, lado * (borde - an - .15)), a); obst.push([...e0(f, cen), an / 2 + .1]); } for (let k = 0; k < 3; k++) cosa('cono', ...e0(-3 - k * 2.2, lado * (borde - an * (.25 + k * .25))), a);
    if (tipo === 'choque' || tipo === 'moto') { const a1 = a + (r() - .5) * .5; S.autos = [[...e0(3.2, cen), a1, 1 + (r() * 4 | 0), de([0xe9e9e6, 0x27466f, 0x7d1f22, 0x9a9ea3])]]; cosa('auto', ...e0(3.2, cen), a1, { invisible: true }); if (tipo === 'moto') { S.autos.push([...e0(7.2, cen), a + 1.9, 6, 0xb02020, 1.35]); cosa('motor', ...e0(7.2, cen), a, { invisible: true }); } else { S.autos.push([...e0(7.6, cen), a + Math.PI * .88, 2, 0x33363b]); cosa('auto', ...e0(7.6, cen), a, { invisible: true }); } const v = lado * borde + lado * 1.1; for (let k = 0; k < 5; k++) persona(...e0(2 + k * 1.5, v + (r() - .5) * .4), a - lado * 1.57, de([1, 1, 4, 5])); persona(...e0(5.5, lado * (borde - .4)), a + 1, 4); persona(...e0(5.5, lado * (borde - 1.3)), a - 2, 4); }
    else { cosa('valla', ...e0(-.9, cen), a); cosa('valla', ...e0(la + .9, cen), a); cosa('cartel', ...e0(-9, lado * (borde - .5)), a, { texto: 'OBRA' }); obra(tipo, e0, a, la, an, cen); }
  }
  // Pasacalles colgados de vereda a vereda, solo en el barrio que los tiene.
  const PASA = /Almagro/.test(d.meta?.nombre ?? '') ? ['MARIANO|LA PANADERA TE EXTRAÑA'] : [], telas = []; if (PASA.length) { const fin = rec.p.at(-1), ll = rec.lugares.filter(l => l[1] + l[2] < 24 && !(rec.desvio && l[0] > rec.desvio.s0 - 20 && l[0] < rec.desvio.s1 + 20)); for (const q of [.1, .47, .78]) { const l = ll.filter(l => !telas.some(t => Math.abs(t.s - l[0]) < 200)).sort((m, n) => Math.abs(m[0] - q * fin) - Math.abs(n[0] - q * fin))[0]; if (l) telas.push({ ...punto(rec.p, l[0]), s: l[0], der: l[1], izq: l[2], texto: PASA[0] }); } }
  // Bares y boliches del barrio. De noche hay más gente y fiesta.
  const bares = d.bares ?? [], fiestas = noche ? d.fiestas ?? [] : []; for (const b of bares) { const c = Math.cos(b.a), s = Math.sin(b.a), en = (f, l) => [b.x + c * f - s * l, b.y + s * f + c * l], n = Math.max(2, b.w / 2.25 | 0); b.mesas = []; for (let i = 0; i < n; i++) { const l = (i - (n - 1) / 2) * 2.25, p = en(1.75, l); b.mesas.push([...p, b.a, i]); cosa('mesa', ...p, b.a); for (const g of [-1, 1]) { const e = en(1.75, l + g * .68), m = b.a - g * Math.PI / 2; cosa('silla', ...e, m); if (r() < (noche ? .85 : .6)) persona(...en(1.75, l + g * .62), m, 2, undefined, { bar: true, z: .225 }); } } if (r() < .7) persona(...en(.7, b.w / 2 - .5), b.a, 1, 5, { bar: true }); }
  for (const b of fiestas) { const c = Math.cos(b.a), s = Math.sin(b.a), en = (f, l) => [b.x + c * f - s * l, b.y + s * f + c * l]; for (let i = 0; i < 9; i++) persona(...en(.9 + r() * 1.5, (r() - .5) * 4.2), r() * 6.28, 4, undefined, { baila: true }); for (let i = 0; i < 6; i++) persona(...en(.75, 2.9 + i * .62), b.a + Math.PI / 2 * -1, de([1, 1, 4]), undefined); persona(...en(.6, 2.3), b.a, 1, 5); }
  // Muebles fijos del mapa.
  const muebles = (d.muebles ?? []).map(([k, x, y, a]) => ({ k, x, y, a, r: RADIO[k][0], m: RADIO[k][1], fijo: true }));
  return { rec, lista, cosas: [...muebles, ...cosas].slice(0, 6000), gente, obst: obst.slice(0, 48), cerrar: cerrar.slice(0, 8), bares, fiestas, telas };
}

/** Copia las cosas y los obstáculos a la memoria de Blood. */
export function ponerSucesos(S, F, U, OF) {
  S.cosas.forEach((c, i) => { const o = OF.props.p + i * 12; F.fill(0, o, o + 12); F[o] = c.x; F[o + 1] = c.y; F[o + 2] = c.a; F[o + 3] = c.r; U[o + 4] = c.m; }); F.fill(0, OF.obst.p, OF.obst.p + 144); S.obst.forEach((c, i) => F.set(c, OF.obst.p + i * 3)); U.fill(0, OF.shut.p, OF.shut.p + 8); S.cerrar.forEach((c, i) => U[OF.shut.p + i] = c + 1);
  const a = OF.ask.p; F.fill(0, a, a + 16); F[a + 1] = .09; F[a + 2] = .24; F[a + 3] = .09; F[a + 8] = S.cosas.length;
}
