// Prueba la lógica sin navegador: cada ramal, con piloto automático, en cada modo y con lluvia.
// Uso: node pruebas/logica.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MAPA, OF, MODOS } from '../web/memoria.js';
const W = new URL('../web/', import.meta.url), leer = f => readFileSync(new URL(f, W)), json = f => JSON.parse(leer(f));
const E = (await WebAssembly.instantiate(leer('bondi.wasm'), {})).instance.exports; E.__wasm_call_ctors?.();
const Z = E.size(), G = E.blood_alloc(Z, 16) >>> 0; new Uint8Array(E.memory.buffer, G, Z).fill(0);
const F = new Float32Array(E.memory.buffer, G), U = new Uint32Array(E.memory.buffer, G);
let mal = 0; const ver = (ok, t) => { if (!ok) { mal++; console.log('  MAL:', t); } };
const ramales = json('datos/recorridos.json');
for (const R of ramales) {
  const d = json(`datos/${R.mapa}.json`), b = gunzipSync(leer(`datos/${R.mapa}.bin.gz`)), I = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  U.set(I.subarray(0, 64), 0); let p = 64; for (const [k] of MAPA) { if (k === 'skins') continue; const o = OF[k], c = d.tam[k][0] * o.w; U.set(I.subarray(p, p + c), o.p); p += c; }
  const rec = d.recorridos[R.i]; F.set(rec.p, OF.route.p); U[32 + OF.route.i] = rec.p.length / 3; rec.paradas.forEach((q, i) => F.set([q.s, q.x, q.y, q.a], OF.halts.p + i * 4)); U[32 + OF.halts.i] = rec.paradas.length;
  rec.cruces.forEach((c, i) => { const o = OF.crosses.p + i * 3; F[o] = c[0]; U[o + 1] = c[1]; U[o + 2] = c[2]; }); U[32 + OF.crosses.i] = rec.cruces.length; rec.cruces.forEach(c => { F[OF.nodes.p + c[1] * 5 + 4] = (((3 - c[0] / 7.5 + (c[2] ? 15 : 0)) % 30) + 30) % 30; });
  for (const [m, M] of Object.entries(MODOS)) for (const moja of [0, 1]) {
    E.options(G, moja, M.bronca, M.tiempo, M.transito, M.libre ? 1 : 0, 0); E.init(G, 12345, 1, 0, Math.max(8, rec.paradas[0].s - 42));
    const h = F.subarray(OF.hud.p, OF.hud.p + 256); let n = 0, tope = 0; const par = []; let pa = 0;
    do { E.step(G, 0, 0, 0, 2); n++; tope = Math.max(tope, h[5]); if (h[17] !== pa) { pa = h[17]; par.push([h[113], h[114], h[115]].map(x => +x.toFixed(1)).join('/')); } if (!Number.isFinite(h[31] + h[5] + h[100])) { ver(false, 'número roto'); break; } } while (h[0] === 1 && n < 60 * 1500);
    console.log(`${R.n} · ${m} · ${moja ? 'lluvia' : 'seco'}: ${(n / 60).toFixed(0)} s, ${h[0] === 2 ? 'llegó' : 'estado ' + h[0]}, ${h[8]} pasajeros, ${h[6]} puteadas, ${h[4]} choques, ${h[7]} rojos, ${h[106]}/${rec.paradas.length} perfectas, ${h[107]} finitas, racha ${h[112]}, ${Math.round(h[100])} puntos, sobran ${h[1].toFixed(0)} s, ${(tope * 3.6).toFixed(0)} km/h`);
    if (process.env.DETALLE) console.log('   ', par.join(' '));
    ver(h[0] === 2, 'no terminó el recorrido'); ver(h[8] > 0, 'no llegó nadie'); ver(h[100] > 0, 'sin puntos');
  }
}
// Ayudas: sin tocar nada, con las tres prendidas, el colectivo tiene que llegar solo.
{ const h = F.subarray(OF.hud.p, OF.hud.p + 256), M = MODOS.recorrido; E.options(G, 0, M.bronca, M.tiempo, M.transito, 0, 1); E.init(G, 777, 1, 0, 10); let n = 0; do { E.step(G, 0, 0, 0, 28); n++; } while (h[0] === 1 && n < 60 * 1500); console.log(`Ayudas: ${(n / 60).toFixed(0)} s, estado ${h[0]}, ${h[4]} choques`); ver(h[0] === 2, 'con ayudas no llega'); }
// Frenada: mojado tiene que necesitar más metros.
{ const h = F.subarray(OF.hud.p, OF.hud.p + 256), m = [0, 1].map(w => { E.options(G, w, 1, 1, 1, 1, 1); E.init(G, 5, 1, 0, 30); for (let i = 0; i < 60 * 30 && h[5] < 9; i++) E.step(G, 0, 1, 0, 4); E.draw(G, 1); const x = h[31], y = h[32]; let n = 0; while (h[5] > .3 && n++ < 600) E.step(G, 0, 0, 1, 4); E.draw(G, 1); return Math.hypot(h[31] - x, h[32] - y); }); console.log(`Frenada desde 32 km/h: ${m[0].toFixed(1)} m en seco, ${m[1].toFixed(1)} m con lluvia`); ver(m[1] > m[0] * 1.2, 'la lluvia no alarga la frenada'); }
console.log(mal ? `${mal} problemas` : 'Todo bien'); process.exit(mal ? 1 : 0);
