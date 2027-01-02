// Prueba la lógica sin navegador: cada ramal, con piloto automático, en cada modo y con lluvia.
// Uso: node pruebas/logica.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MAPA, OF, MODOS } from '../web/memoria.js';
import { armarSucesos, ponerSucesos } from '../web/sucesos.js';
const W = new URL('../web/', import.meta.url), leer = f => readFileSync(new URL(f, W)), json = f => JSON.parse(leer(f));
const E = (await WebAssembly.instantiate(leer('bondi.wasm'), {})).instance.exports; E.__wasm_call_ctors?.();
const Z = E.size(), G = E.blood_alloc(Z, 16) >>> 0; new Uint8Array(E.memory.buffer, G, Z).fill(0);
const F = new Float32Array(E.memory.buffer, G), U = new Uint32Array(E.memory.buffer, G);
let mal = 0; const ver = (ok, t) => { if (!ok) { mal++; console.log('  MAL:', t); } };
const ramales = json('datos/recorridos.json');
const dura = {}; let autosT = 0, parados = 0, nacidos = 0, feos = 0, peorParado = 0;
for (const R of ramales) {
  const d = json(`datos/${R.mapa}.json`), b = gunzipSync(leer(`datos/${R.mapa}.bin.gz`)), I = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  U.set(I.subarray(0, 64), 0); let p = 64; for (const [k] of MAPA) { if (k === 'skins' || !d.tam[k]) continue; const o = OF[k], c = d.tam[k][0] * o.w; U.set(I.subarray(p, p + c), o.p); p += c; }
  for (const [m, M] of Object.entries(MODOS)) for (const moja of [0, 1]) {
    const su = armarSucesos(d, d.recorridos[R.i], { semilla: 777 + moja, noche: moja === 1, siempre: true }), rec = su.rec;
    F.set(rec.p, OF.route.p); U[32 + OF.route.i] = rec.p.length / 3; rec.paradas.forEach((q, i) => F.set([q.s, q.x, q.y, q.a], OF.halts.p + i * 4)); U[32 + OF.halts.i] = rec.paradas.length;
    rec.cruces.forEach((c, i) => { const o = OF.crosses.p + i * 3; F[o] = c[0]; U[o + 1] = c[1]; U[o + 2] = c[2]; }); U[32 + OF.crosses.i] = rec.cruces.length; rec.cruces.forEach(c => { F[OF.nodes.p + c[1] * 5 + 4] = (((3 - c[0] / 7.5 + (c[2] ? 15 : 0)) % 30) + 30) % 30; });
    ponerSucesos(su, F, U, OF);
    E.options(G, moja, M.bronca, M.tiempo, M.transito, M.libre ? 1 : 0, 0); E.init(G, 12345, 1, 0, Math.max(8, rec.paradas[0].s - 42));
    const h = F.subarray(OF.hud.p, OF.hud.p + 256); let n = 0, tope = 0; const vivos = new Uint32Array(150);
    do {
      E.step(G, 0, 0, 0, 2); n++; tope = Math.max(tope, h[5]); if (!Number.isFinite(h[31] + h[5] + h[100])) { ver(false, 'número roto'); break; }
      if (n % 30 === 0) { E.draw(G, 1); const ca = Math.cos(h[34]), sa = Math.sin(h[34]); for (let i = 0; i < 150; i++) { const o = OF.cars.p + i * 32, st = U[o]; if (st === 1) { autosT++; if (F[o + 29] > 15) { parados++; peorParado = Math.max(peorParado, F[o + 29]); } } const dx = F[o + 2] - h[31], dy = F[o + 3] - h[32], q = Math.hypot(dx, dy); if (st && !vivos[i] && n > 120) { nacidos++; if (q < 150 && (dx * ca + dy * sa) / q > .45) feos++; } vivos[i] = st; } }
    } while (h[0] === 1 && n < 60 * 1700);
    console.log(`${R.n} · ${m} · ${moja ? 'lluvia' : 'seco'}: ${(n / 60).toFixed(0)} s, ${h[0] === 2 ? 'llegó' : 'estado ' + h[0]}, ${h[8]} pasajeros, ${h[6]} puteadas, ${h[4]} choques, ${h[118]} objetos, ${h[127]} colados, ${h[123]} inspectores, ${h[106]}/${rec.paradas.length} perfectas, ${Math.round(h[100])} puntos, sobran ${h[1].toFixed(0)} s, sucesos: ${su.lista.map(x => x.tipo + (x.corta ? '*' : '')).join(' ')}`);
    ver(h[0] === 2, 'no terminó el recorrido'); ver(h[8] > 0, 'no llegó nadie'); ver(h[100] > 0, 'sin puntos'); dura[R.n + m + moja] = n;
  }
}
console.log(`Tránsito: ${(parados / autosT * 100).toFixed(2)} % de los autos frenados más de 15 s sin motivo (peor ${peorParado.toFixed(0)} s); ${feos} de ${nacidos} autos nacieron a la vista a menos de 150 m`); ver(parados / autosT < .01, 'autos trabados'); ver(feos === 0, 'autos que aparecen de la nada');
// Ayudas: sin tocar nada, con las tres prendidas, el colectivo tiene que llegar solo.
{ const h = F.subarray(OF.hud.p, OF.hud.p + 256), M = MODOS.recorrido; E.options(G, 0, M.bronca, M.tiempo, M.transito, 0, 1); E.init(G, 777, 1, 0, 10); let n = 0; do { E.step(G, 0, 0, 0, 28); n++; } while (h[0] === 1 && n < 60 * 1500); console.log(`Ayudas: ${(n / 60).toFixed(0)} s, estado ${h[0]}, ${h[4]} choques`); ver(h[0] === 2, 'con ayudas no llega'); }
// Frenada: mojado tiene que necesitar más metros.
{ const h = F.subarray(OF.hud.p, OF.hud.p + 256), m = [0, 1].map(w => { E.options(G, w, 1, 1, 1, 1, 1); E.init(G, 5, 1, 0, 30); for (let i = 0; i < 60 * 30 && h[5] < 9; i++) E.step(G, 0, 1, 0, 4); E.draw(G, 1); const x = h[31], y = h[32]; let n = 0; while (h[5] > .3 && n++ < 600) E.step(G, 0, 0, 1, 4); E.draw(G, 1); return Math.hypot(h[31] - x, h[32] - y); }); console.log(`Frenada desde 32 km/h: ${m[0].toFixed(1)} m en seco, ${m[1].toFixed(1)} m con lluvia`); ver(m[1] > m[0] * 1.2, 'la lluvia no alarga la frenada'); }
// Con lluvia, arrimado al cordón, tiene que pisar charcos; en seco, nunca.
{ const h = F.subarray(OF.hud.p, OF.hud.p + 256), r = [1, 0].map(w => { E.options(G, w, 1, 1, 30, 1, 1); E.init(G, 21, 1, 0, 30); let g = 0; for (let i = 0; i < 60 * 150 && (!i || h[0] === 1); i++) { const arrima = i % 200 > 150; E.step(G, arrima ? .32 : 0, arrima ? .6 : 0, 0, arrima ? 0 : 2); } E.draw(G, 1); return [h[132], h[133]]; }); console.log(`Charcos en 150 s contra el cordón: ${r[0][0]} con lluvia (${r[0][1]} mojados), ${r[1][0]} en seco`); ver(r[0][0] > 0 && r[1][0] === 0, 'los charcos no andan'); }
console.log(mal ? `${mal} problemas` : 'Todo bien'); process.exit(mal ? 1 : 0);
