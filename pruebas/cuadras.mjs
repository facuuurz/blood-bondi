// Revisa las cuadras de los dos mapas: que no haya dos comercios iguales a la vista ni dos frentes iguales pegados.
// Uso: node pruebas/cuadras.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MAPA, OF } from '../web/memoria.js';
const W = new URL('../web/', import.meta.url), leer = f => readFileSync(new URL(f, W)), json = f => JSON.parse(leer(f));
const E = (await WebAssembly.instantiate(leer('bondi.wasm'), {})).instance.exports; E.__wasm_call_ctors?.();
const Z = E.size(), G = E.blood_alloc(Z, 16) >>> 0; new Uint8Array(E.memory.buffer, G, Z).fill(0); const F = new Float32Array(E.memory.buffer, G), U = new Uint32Array(E.memory.buffer, G);
const fach = json('datos/fachadas.json'), K = OF.skins, T0 = { alta: 0, baja: 1, medianera: 2 }, L = fach.filter(f => f.local != null); let mal = 0;
for (const n of ['almagro', 'centro']) {
  const d = json(`datos/${n}.json`), b = gunzipSync(leer(`datos/${n}.bin.gz`)), I = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  U.set(I.subarray(0, 64), 0); let p = 64; for (const [k] of MAPA) { if (k === 'skins' || !d.tam[k]) continue; const o = OF[k], c = d.tam[k][0] * o.w; U.set(I.subarray(p, p + c), o.p); p += c; }
  fach.forEach((f, i) => { const q = K.p + i * 8; U[q] = T0[f.tipo] ?? 0; U[q + 1] = (f.estilos ?? []).reduce((a, e) => a | 1 << e, 0); F[q + 2] = f.ancho_m; F[q + 3] = f.alto_m; F[q + 4] = f.pisos || 1; F[q + 5] = f.vanos || 4; U[q + 6] = 0; U[q + 7] = f.local != null ? 2 + f.local : f.vivienda ? 1 : 0; });
  U[32 + K.i] = fach.length; F[20] = fach.findIndex(f => f.local === 0); F[21] = fach.findIndex(f => f.nombre === 'persianas_grafitis'); F[22] = L.length; F[23] = fach.length; F[24] = fach.length + 5; F[25] = fach.length + 7;
  E.awake(G, 0, 1e7, 1e7); { let i = 0, s = 1e9; for (const r of d.recorridos.filter(r => /corrientes|abasto/i.test(r.n))) for (let k = 3; k < r.p.length * (/abasto/i.test(r.n) ? .45 : 1); k += 3) { s += Math.hypot(r.p[k] - r.p[k - 3], r.p[k + 1] - r.p[k - 2]); if (s >= 40) { s = 0; E.awake(G, i++, r.p[k], r.p[k + 1]); } } }
  const H = d.tam.houses[0]; let t = performance.now(); E.shops(G, 0, H); const ms = performance.now() - t, S = [], P = []; let caras = 0; t = performance.now();
  for (let i = 0; i < H; i += 40) { caras += E.build(G, i, Math.min(H, i + 40)) / 4; { const q = OF.fronts.p; for (let j = 0; j < U[32 + 25]; j++) P.push(F.slice(q + j * 12, q + j * 12 + 12)); } const g = OF.glow.p; for (let j = 0; j < U[32 + 24]; j++) { const o = g + j * 6, v = F[o + 5]; S.push({ x: F[o], y: F[o + 1], nx: F[o + 2], ny: F[o + 3], r: v % 100, n: (v / 1000 | 0) % 10, a: v / 200000 | 0 }); } }
  let igual = 0, pegado = 0, cerca = 0; const cu = Array(20).fill(0), dist = []; for (let i = 0; i < S.length; i++) { const a = S[i]; cu[a.r]++; for (let j = 0; j < i; j++) { const q = S[j], k = Math.hypot(a.x - q.x, a.y - q.y); if (k > 150 || a.r !== q.r) continue; if (a.n === q.n && k < 120) igual++; if (k < 9) pegado++; if (k < 30) cerca++; } }
  console.log(`${n}: ${H} casas, ${caras} caras, ${S.length} locales; ${igual} nombres repetidos a menos de 120 m, ${pegado} del mismo rubro pegados, ${cerca} a menos de 30 m. Repartir tarda ${ms.toFixed(0)} ms, levantar ${(performance.now() - t).toFixed(0)}. Por rubro: ${cu.join(' ')}. Abiertos de noche: ${(S.filter(s => s.a === 2).length / S.length * 100).toFixed(0)} %`);
  // Frentes que se tocan: no pueden tener la misma textura con el mismo color.
  let mismos = 0, juntos = 0; for (let i = 0; i < P.length; i++) for (let j = Math.max(0, i - 60); j < i; j++) { const a = P[i], b = P[j]; if (a[10] === b[10]) continue; if (Math.min(Math.hypot(a[0] - b[2], a[1] - b[3]), Math.hypot(a[2] - b[0], a[3] - b[1])) > 1) continue; juntos++; if (a[9] === b[9] && (a[11] / 100 | 0) === (b[11] / 100 | 0)) mismos++; }
  console.log(`  frentes altos: ${P.length}; ${juntos} pares pegados, ${mismos} iguales`); if (mismos) mal++;
  // Sobre los recorridos no puede haber ningún nombre repetido a menos de 120 m.
  let ruta = 0; const en = (r, a) => { for (let k = 0; k < r.p.length; k += 30) if (Math.hypot(r.p[k] - a.x, r.p[k + 1] - a.y) < 36) return true; return false; }; const R = S.filter(a => d.recorridos.some(r => en(r, a))); for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) if (R[i].r === R[j].r && R[i].n === R[j].n && Math.hypot(R[i].x - R[j].x, R[i].y - R[j].y) < 120) ruta++;
  const C = S.filter(a => en(d.recorridos.find(r => /corrientes|abasto/i.test(r.n)), a)), cc = Array(20).fill(0); C.forEach(a => cc[a.r]++); console.log(`  sobre los recorridos: ${R.length} locales, ${ruta} nombres repetidos. Corrientes y Abasto: ${cc.join(' ')}; abiertos de noche ${(C.filter(a => a.a === 2).length / C.length * 100).toFixed(0)} %`);
  if (ruta || pegado) mal++;
}
console.log(mal ? 'Hay repetidos' : 'Todo bien'); process.exit(mal ? 1 : 0);
