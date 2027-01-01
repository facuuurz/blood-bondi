// Revisa que los dos idiomas tengan los mismos textos y que el lenguaje familiar no tenga malas palabras.
// Uso: node pruebas/textos.mjs
globalThis.matchMedia = () => ({ matches: false }); globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const { PRUEBA } = await import('../web/textos.js'), { PORTENO, FAMILIAR, ES, EN } = PRUEBA; let mal = 0; const ver = (ok, t) => { if (!ok) { mal++; console.log('MAL:', t); } };
const FEAS = /put[ao]|pelotud|bolud|concha|forro|mierda|hijo de|animal|bestia|salame|asesin|secuestr|garpe|matar|reput|\bgil\b/i;
for (const k in PORTENO) { ver(FAMILIAR[k]?.length >= 4, `faltan frases familiares del tipo ${k}`); for (const f of FAMILIAR[k] ?? []) ver(!FEAS.test(f), `frase familiar: ${f}`); }
for (const k in ES) ver(k in EN, `falta en inglés: ${k}`); for (const k in EN) ver(k in ES, `falta en castellano: ${k}`);
const huecos = s => (s.match(/\{\w+\}/g) ?? []).sort().join(); for (const k in ES) ver(huecos(ES[k]) === huecos(EN[k] ?? ''), `variables distintas en ${k}`);
console.log(mal ? `${mal} problemas` : `Todo bien: ${Object.keys(ES).length} textos en dos idiomas y ${Object.values(FAMILIAR).flat().length} frases familiares`); process.exit(mal ? 1 : 0);
