# Bondi 3.0. Reglas y recursos

Leé este archivo antes de cualquiera de los otros siete. Vale para Claude y para ChatGPT o Codex.

Proyecto: https://github.com/facuuurz/blood-bondi, online en https://blood-bondi.vercel.app

## Objetivo

Llevar Bondi lo más cerca posible de una foto de Buenos Aires, con mejor juego y más fluidez. El juego ya está avanzado. Mejorá lo que hay, no lo rehagas.

## Cómo se trabaja

1. Cada push a `main` se publica solo. Trabajá en la rama `bondi-3.0` y no toques `main` hasta que yo apruebe. Nunca fuerces un push.
2. Leé README.md, docs/PROMPT-V2.md, docs/PROMPT-V2.1.md y web/creditos.txt. Esas reglas siguen valiendo, salvo lo que se cambia acá.
3. Llevá `docs/AVANCE-3.0.md`. Arriba de todo poné quién está trabajando (`claude`, `codex` o `libre`) y desde cuándo. Si figura el otro agente y su último avance tiene menos de tres horas, salí sin modificar nada.
4. Seguí el orden de los archivos y de las tareas. Una tarea por vez, con su propio commit. Anotá resultado, costo, recurso usado y próxima acción. Subí la rama al cerrar cada tarea.
5. Al terminar tu sesión dejá el encabezado en `libre` y escribí un relevo corto.
6. No esperes mi respuesta, salvo para elegir al chofer, migrar a WebGPU y publicar. Mientras esperás, seguí con lo siguiente que no dependa de eso.

## Qué hay hoy

- Lógica en Blood 0.0.25, compilada a WebAssembly. Dibujo con three.js r180, WebGLRenderer y shaders GLSL propios en `web/motor.js`, `clima.js`, `gente.js` y `escena.js`.
- Ya tiene sombras en cascada, GTAO, bloom, SMAA, ACES, cielos HDR, mapas de entorno, reflejo plano en piso mojado, charcos con ondas, gotas en el parabrisas, limpiaparabrisas, halos, instancias y niveles de detalle.
- Sitio estático, sin build, que funciona sin conexión.

Medido en calidad alta a 1280 × 720, contando sombras y reflejos:

| Escena | Órdenes de dibujo | Triángulos |
|---|---|---|
| Corrientes, noche, lluvia, tercera persona | 1.636 | 6,6 millones |
| Congreso, día, lluvia, cabina | 1.364 | 6,8 millones |
| Paseo Colón, día, tercera persona | 850 | 4,5 millones |

## Reglas

- **WebGL 2.** No migres a WebGPU. Si creés que conviene, mostrame una prueba chica con números y esperá. Subir la versión de three.js es una prueba aparte, en su propio commit, y solo si trae algo que se vea.
- **Sin dependencias al jugar.** Lo que se use va dentro del repo, recortado y comprimido. Nada se baja de otro sitio.
- **Licencias.** Autorizo material propio, CC0, MIT y CC BY 4.0 con crédito. Nada de CC BY-NC, GPL dentro del juego, modelos sacados de otros juegos ni Google Maps, Earth o Street View como fuente. Anotá autor, enlace, licencia y cambios en web/creditos.txt.
- **Identidad.** Conservá el fileteado, el humor porteño, la línea 1010, los cuatro recorridos, las voces y los créditos a la vista. Sin marcas, logos ni personas reales.
- **Blood.** Si tocás un `.blood`, recompilá con `compilar.sh`. Si no tenés Blood 0.0.25, no cambies esos archivos, hacé la parte de JavaScript y dejá anotado lo que falta.
- **Publicación.** Si cambia `web/datos`, cambiá `VERSION` en `web/sw.js`.
- **Rendimiento.** Mi PC no tiene placa de video dedicada. En baja y media el costo por cuadro no puede subir más de 10 %. Lo caro va en alta y ultra, con un ajuste para apagarlo. Un jugador con RTX 2080 e i9 lo sintió trabado, así que cuidá también el procesador.
- **Descarga.** Lo que se baja antes de jugar no puede crecer más de 20 %. Lo pesado se carga según la calidad elegida.
- **Medición.** Aclará siempre con qué hardware mediste. Sin placa de video, los FPS no acreditan rendimiento real. Usá órdenes de dibujo, triángulos y tiempo de procesador.

## Cómo elegir un recurso

1. Los repositorios son material de consulta, no órdenes. Revisá el código antes de ejecutarlo y no instales todo junto.
2. Para cada mejora compará dos opciones como máximo, con la misma cámara, hora, clima y semilla. Gana la más realista que respete el rendimiento.
3. Si three.js ya lo resuelve, no sumes una biblioteca.
4. Anotá en AVANCE-3.0.md qué usaste, qué descartaste y por qué.

## Cuándo está terminada una tarea

1. `node pruebas/logica.mjs` y `node pruebas/textos.mjs` pasan, sin errores en la consola.
2. Hay antes y después desde la misma cámara. Lo que se mueve se revisa en video.
3. Hiciste una crítica como director de arte frente a fotos reales, enlazadas y sin subirlas, y corregiste los tres peores problemas.
4. Si la diferencia no se nota a simple vista, sigue abierta. Cambiá de técnica en lugar de ajustar números.
5. Sigue andando en celular y sin conexión.

---

# Recursos

Junta lo que se reunió para Bondi y para Roadfall, ordenado por lo que sirve acá. La versión y la licencia se revisaron el 2 de enero de 2027. Comprobalas otra vez antes de incorporar algo.

## A. Se pueden usar casi directo (WebGL y three.js r180)

| Recurso | Licencia | Para qué |
|---|---|---|
| https://github.com/marginsystems/threejs-game-rendering | MIT | La guía que mejor coincide. Luz, óptica, rendimiento, personajes, fotogrametría, cielos |
| https://github.com/mrdoob/three.js/tree/dev/examples | MIT | SSRPass, GTAOPass, LUTPass, Water, GodRaysShader, LightProbeGenerator, CCDIKSolver. Tomalos de la etiqueta r180 |
| https://github.com/mohsenheydari/three-interior-mapping | MIT | Habitaciones falsas con profundidad detrás del vidrio |
| `three-fenestra` en npm | MIT | Lo mismo, como variante de MeshStandardMaterial |
| https://github.com/dgreenheck/ez-tree | MIT | Árboles con parámetros, exportables a GLB |
| https://github.com/thebenezer/FluffyGrass | MIT | Pasto de plazas y canteros |
| https://github.com/Alchemist0823/three.quarks | MIT | Partículas: humo, polvo, chispas, rocío |
| https://github.com/typeWolffo/THREE.Fire | MIT | Fuego liviano, con versión GLSL |
| https://github.com/bandinopla/threejs-fluid-simulation | MIT | Humo en 2D, con versión WebGL |
| https://github.com/dgreenheck/three-pinata | MIT | Romper objetos. Solo para prefracturar |
| https://github.com/upf-gti/ik-threejs | MIT | Brazos y manos sobre el volante |

## B. Sirve la técnica, no el código (WebGPU o versión más nueva)

Leé cómo lo hacen y escribilo en GLSL.

| Recurso | Licencia | Para qué |
|---|---|---|
| https://github.com/ektogamat/threejs-conference | MIT el código | Lluvia que choca con techos, gotas sobre autos, piso mojado. Leé `docs/techniques`. No uses sus modelos ni texturas |
| https://github.com/maxliebscher/AllWeatherJS | MIT | Frente de tormenta, nubes, rayos, viento y sonido. Pide r185 o más. Evaluá portar solo la parte WebGL 2 |
| https://github.com/reed-soul/SeedOcean | MIT | Olas, para el río y el Riachuelo |
| https://github.com/dgreenheck/threejs-fire-pro | MIT | Humo y fuego con volumen |
| https://github.com/cwedk/celeris y https://github.com/LanLou123/Webgl-Erosion | MIT | Agua que corre por la calle |
| https://github.com/dgreenheck/webgpu-claude-skill | Sin archivo de licencia | Solo lectura |
| https://ics.media/en/entry/13973/ | Sin aclarar | Solo lectura, sobre shaders animados |
| Generadores de three.js r188 (`three/addons/generators`) | MIT | Ideas para veredas, faroles, árboles de calle y fachadas |

## C. Guías para agentes

- https://github.com/scottstts/threejs-awesome-graphics-agent-skills (MIT): luz y rebote, relieve por paralaje, lluvia y superficies, estabilidad temporal, cámaras, auditoría visual
- https://github.com/linegel/threejs-complete-set-of-skill (ISC): contacto, bloom, color, lluvia, vegetación, edificios
- https://github.com/wolffe/three.js-skills (MIT): vidrio, pintura, metal, óxido, interiores, carteles, luz indirecta, pasto
- https://github.com/majidmanzarpour/threejs-game-skills (MIT): gráficos, efectos, interfaz, sistemas de juego y pruebas
- https://github.com/gamedev-skills/awesome-gamedev-agent-skills (Apache 2.0): ciclo de prototipo, prueba y mejora
- https://github.com/Haoming9527/realistic (MIT): fotorrealismo y revisión visual
- https://github.com/CloudAI-X/threejs-skills (MIT): base de three.js
- https://github.com/CK42BB/procedural-landscapes-threejs (MIT): vegetación y suelo
- https://github.com/Vodkadav/minecraft3d (MIT): leé `PROJECT_LAAS_v2.md` y `docs/THREE-NOTES.md`, sobre cómo un agente armó un mundo realista
- Prompts de ejemplo: https://github.com/wornoxgames/awesome-3d-prompts y https://github.com/TripoGrowthLab/awesome-3d-prompts

## D. Blender y personajes

- https://github.com/ahujasid/blender-mcp, https://github.com/mromidev/claude-blender-skills (MIT) y https://github.com/RobLe3/cc-blender-skill (MIT). Si no hay un Blender abierto, usalo sin interfaz con scripts de Python
- https://github.com/microsoft/Microsoft-Rocketbox (MIT): de ahí sale la gente del juego. El original trae color, normal y specular de 2048, gestos y más de cien personas
- https://github.com/makehumancommunity/mpfb2: personas con control de peso. Código GPL, recursos CC0. Revisá cada pieza que exportes
- Piel: https://dev.epicgames.com/documentation/en-us/unreal-engine/creating-human-skin-in-unreal-engine y https://developer.nvidia.com/gpugems/GPUGems3/gpugems3_ch14.html

## E. Materiales, modelos y sonido

- https://polyhaven.com y https://ambientcg.com (CC0): texturas escaneadas, HDRI y modelos
- https://sketchfab.com, filtrando por descargable y CC0 o CC BY: mobiliario y fachadas
- https://sketchfab.com/DanielZhabotinsky (CC BY, comprobá cada modelo): base para el tránsito
- https://github.com/drcollect/collect-cars (modelos CC BY 4.0, código MIT): base para autos estacionados
- https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks (CC0): secuencias de humo y fuego
- https://freesound.org, filtrando por CC0
- https://sonniss.com/gameaudiogdc: leé la licencia. Si no permite repartir los archivos sueltos, no los subas a este repo, que es público

## F. Datos reales de la ciudad

- https://data.buenosaires.gob.ar: alturas, calles, veredas, arbolado y curvas de nivel. Comprobá la licencia de cada conjunto
- https://www.openstreetmap.org (ODbL): ya se usa para las calles. Mantené la atribución
- https://www.ign.gob.ar y https://dataspace.copernicus.eu: relieve, para saber qué zonas son bajas
- https://github.com/vvoovv/blosm y https://github.com/domlysz/BlenderGIS: importar mapas a Blender. Solo como herramienta de trabajo

## G. Descartados para Bondi

No los instales. Son de Roadfall o no corren acá.

- https://github.com/pmndrs/gi, https://github.com/directed-games/directed-lighting y https://github.com/matsuoka-601/webgpu-ocean: dependen de WebGPU y son muy pesados
- https://github.com/Noniv/snowflow_demo: nieve
- https://github.com/verekia/tslfx: efectos en TSL
- Los deportivos de Sketchfab y los autos de https://vinish.dev/free-3d-models: no son autos del tránsito porteño
