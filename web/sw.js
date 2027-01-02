// Guarda el juego para jugar sin conexión. Cambiá VERSION en cada publicación que toque `datos/`.
const VERSION = 'bondi-3.0.2', BASE = ['./', 'estilo.css', 'juego.js', 'motor.js', 'fusion.js', 'vistas.js', 'clima.js', 'escena.js', 'sucesos.js', 'ciudad.js', 'cabina.js', 'flota.js', 'locales.js', 'vidrieras.js', 'manchas.js', 'entorno.js', 'lluvia.js', 'haces.js', 'bordes.js', 'frentes.js', 'balcones.js', 'calle.js', 'arboles.js', 'frases.js', 'grabadas.js', 'gente.js', 'expandir.js', 'bajar.js', 'memoria.js', 'ajustes.js', 'textos.js', 'sonido.js', 'controles.js', 'progreso.js', 'three.js', 'bondi.wasm', 'creditos.txt', 'icono.svg', 'icono-192.png', 'manifest.webmanifest', 'fuentes/chango.woff2', 'fuentes/archivo.woff2', 'datos/recorridos.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('bondi-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data?.tipo === 'guardar') e.waitUntil(caches.open(VERSION).then(c => Promise.all(e.data.urls.map(async u => { if (!await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r); } }).map(p => p.catch(() => { }))))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/_vercel')) return;
  const clave = e.request.mode === 'navigate' ? './' : u.origin + u.pathname, pesado = /\/(datos|fuentes|voces)\//.test(u.pathname);
  // Mapas, modelos y texturas: primero lo guardado. Código: primero la red, así las mejoras llegan enseguida.
  e.respondWith((async () => { const c = await caches.open(VERSION); if (pesado) { const g = await c.match(clave); if (g) return g; } try { const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(clave, r.clone()); return r; } catch (x) { const g = await c.match(clave); if (g) return g; throw x; } })());
});
