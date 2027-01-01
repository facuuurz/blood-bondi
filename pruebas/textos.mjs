// Revisa que los dos idiomas tengan los mismos textos y que el lenguaje familiar no tenga malas palabras.
// Uso: node pruebas/textos.mjs
globalThis.matchMedia = () => ({ matches: false }); globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const { PRUEBA } = await import('../web/textos.js'), { PORTENO, FAMILIAR, ES, EN } = PRUEBA; let mal = 0; const ver = (ok, t) => { if (!ok) { mal++; console.log('MAL:', t); } };
const { MALAS: FEAS } = await import('../web/textos.js');
for (const k in PORTENO) { ver(FAMILIAR[k]?.length >= 3, `faltan frases familiares del tipo ${k}`); for (const f of FAMILIAR[k] ?? []) ver(!FEAS.test(f), `frase familiar: ${f}`); }
for (const k in ES) ver(k in EN, `falta en inglés: ${k}`); for (const k in EN) ver(k in ES, `falta en castellano: ${k}`);
const huecos = s => (s.match(/\{\w+\}/g) ?? []).sort().join(); for (const k in ES) ver(huecos(ES[k]) === huecos(EN[k] ?? ''), `variables distintas en ${k}`);
// Cada frase tiene que tener su grabación de mujer y de varón.
const { existsSync, statSync } = await import('node:fs'), { huella } = await import('../web/textos.js'); let voces = 0;
for (const L of [PORTENO, FAMILIAR]) for (const k in L) for (const f of L[k] ?? []) for (const s of ['f', 'm', 'f2', 'm2']) { const a = new URL(`../web/voces/${s}/${huella(f)}.mp3`, import.meta.url), ok = existsSync(a) && statSync(a).size > 2000; ver(ok, `falta la voz ${s} de: ${f}`); voces += ok; }
const { NUEVAS, GRABADAS } = PRUEBA, nu = Object.values(NUEVAS).flat(), con = nu.filter(f => GRABADAS[huella(f)]); for (const f of con) ver(existsSync(new URL(`../web/voces/x/${huella(f)}.mp3`, import.meta.url)), `falta la voz nueva: ${f}`); ver(new Set(nu).size === nu.length, 'frases nuevas repetidas'); console.log(`Frases nuevas con voz: ${con.length} de ${nu.length}`);
console.log(mal ? `${mal} problemas` : `Todo bien: ${Object.keys(ES).length} textos en dos idiomas y ${Object.values(FAMILIAR).flat().length} frases familiares, con ${voces} voces`); process.exit(mal ? 1 : 0);
