// Arma grabador.html: la página para grabar las frases con ElevenLabs y, al acabarse los créditos, con Azure.
// Uso: node herramientas/grabador.mjs SALIDA.html
import { readFileSync, writeFileSync } from 'node:fs';
globalThis.matchMedia = () => ({ matches: false }); globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const { huella, PRUEBA: { BASE, PORTENO, FAMILIAR } } = await import('../web/textos.js'), GRITA = new Set([0, 1, 2, 6, 8, 10, 15, 18, 21, 28, 29, 30, 31]), l = new Map();
// Primero lo que más gana con buena actuación: puteadas y gritos. Al final, lo que solo dice el modo familiar.
for (const [L, v] of [[PORTENO, 1], [FAMILIAR, 0]]) for (const k in L) for (const f of L[k]) { const h = huella(f); if (!l.has(h)) l.set(h, { h, k: +k, f, p: v ? BASE[k].includes(f) ? GRITA.has(+k) ? 2 : 1 : 3 : 0 }); }
const de = n => new URL(n, import.meta.url); writeFileSync(process.argv[2], readFileSync(de('grabador.plantilla.html'), 'utf8').replace('/*FRASES*/[]', () => JSON.stringify([...l.values()]).replace(/</g, '\\u003c')).replace('/*VERSION*/', '1.53.0')); console.log(l.size, 'frases,', [...l.values()].reduce((a, x) => a + x.f.length, 0), 'letras');
