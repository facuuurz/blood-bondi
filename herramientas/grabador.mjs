// Arma grabador.html: la página para grabar las frases con ElevenLabs y, al acabarse los créditos, con Azure.
// Uso: node herramientas/grabador.mjs SALIDA.html [nuevas] [frases.json]   Con `nuevas` van solo las de web/frases.js sin grabar.
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.matchMedia = () => ({ matches: false }); globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const { huella, PRUEBA: { NUEVAS, GRABADAS, BASE, PORTENO, FAMILIAR } } = await import('../web/textos.js'), GRITA = new Set([0, 1, 2, 6, 8, 10, 15, 18, 21, 28, 29, 30, 31]), l = new Map();
// Primero lo que más gana con buena actuación: puteadas y gritos. Al final, lo que solo dice el modo familiar.
if (process.argv[3] === 'nuevas') {
  // Una sola voz por frase. Primero el vendedor, después las puteadas, los descansos y el resto: así, si faltan créditos, queda lo mejor.
  const P = { 24: 9, 25: 9, 21: 8, 31: 8, 1: 8, 0: 7, 30: 7, 2: 7, 10: 7, 32: 6, 33: 6, 18: 5, 28: 5, 6: 5 }; let n = 0;
  for (const k in NUEVAS) for (const f of NUEVAS[k]) { const h = huella(f), g = +k === 24 || +k === 25 ? 'v' : /várices/.test(f) ? 'f' : /seco hasta/.test(f) ? 'm' : 'fm'[n++ % 2]; if (!GRABADAS[h]) l.set(h, { h, k: +k, f, g, p: P[k] ?? 1 }); }
} else for (const [L, v] of [[PORTENO, 1], [FAMILIAR, 0]]) for (const k in L) for (const f of L[k]) { const h = huella(f); if (!l.has(h)) l.set(h, { h, k: +k, f, p: v ? BASE[k].includes(f) ? GRITA.has(+k) ? 2 : 1 : 3 : 0 }); }
const de = n => new URL(n, import.meta.url); writeFileSync(process.argv[2], readFileSync(de('grabador.plantilla.html'), 'utf8').replace('/*FRASES*/[]', () => JSON.stringify([...l.values()]).replace(/</g, '\\u003c')).replace('/*VERSION*/', '1.53.0').replace('/*RESUMEN*/', process.argv[3] === 'nuevas' ? `Son ${l.size} frases nuevas, unos ${[...l.values()].reduce((a, x) => a + x.f.length, 0).toLocaleString('es-AR')} créditos en la mejor calidad. Va primero el vendedor y después las puteadas. Si se acaban los créditos, mandá el zip con lo que haya.` : 'Primero van las puteadas y los gritos con ElevenLabs. Lo que no entra sigue con Azure.')); if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(Object.fromEntries([...l.values()].map(x => [x.h, x])))); console.log(l.size, 'frases,', [...l.values()].reduce((a, x) => a + x.f.length, 0), 'letras');
