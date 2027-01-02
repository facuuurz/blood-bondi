Trabajás en Bondi, mi juego de manejar un colectivo por Buenos Aires (https://github.com/facuuurz/blood-bondi, online en https://blood-bondi.vercel.app). Este prompt sirve para Claude y para ChatGPT o Codex.

OBJETIVO
Versión 2.2. Quiero que las imágenes se acerquen mucho más a una foto de Buenos Aires, sin perder la identidad del juego ni la fluidez. Después aprovechá los mismos recursos para mejorar el resto.

ANTES DE EDITAR
1. Leé README.md, docs/PROMPT-V2.md, docs/PROMPT-V2.1.md, web/creditos.txt y los últimos commits. Las reglas de esos prompts siguen valiendo, salvo lo que se cambia acá.
2. Cada push a main actualiza el juego online. Trabajá en la rama bondi-2.2 y no toques main hasta que yo apruebe las capturas.
3. Si la rama ya existe, el otro agente empezó. Leé docs/AVANCE-2.2.md, seguí desde la primera tarea abierta y no repitas trabajo. Nunca fuerces un push. Si no existe, creá la rama, ese archivo y guardá este texto en docs/PROMPT-V2.2.md.

QUÉ HAY HOY
- Lógica en Blood 0.0.25, compilada a WebAssembly. Dibujo con three.js r180 y WebGLRenderer, en web/motor.js.
- Ya tiene sombras en cascada, GTAO, bloom, SMAA, ACES, cielos HDR, clima, reflejos en piso mojado, calles y edificios con datos reales. No lo rehagas, mejoralo.
- Sitio estático, sin build y sin dependencias externas al ejecutarse. Tiene que seguir así.

PROBLEMAS QUE SE VEN EN CALIDAD ALTA (verificalos)
1. Los locales son imágenes planas pegadas a la pared. Falta profundidad en vidrieras, toldos, persianas y puertas.
2. Los comercios se repiten muy cerca, a veces enfrentados en la misma cuadra.
3. Los árboles tienen hojas recortadas y duras, con verdes muy parejos.
4. De día la luz es gris y plana. Falta contraste entre sol y sombra y luz rebotada.
5. De noche quedan paredones negros enormes y el asfalto casi no recibe la luz de los carteles y vidrieras.
6. Las avenidas están vacías. Corrientes necesita tránsito, autos estacionados y más gente.
7. El asfalto y la vereda son muy parejos. Faltan parches, tapas, manchas, cordón gastado, hojas y basura.
8. La cabina tiene plásticos grises lisos, sin desgaste, polvo ni reflejos en el parabrisas.
9. En tercera persona un semáforo llegó a tapar media pantalla.

RECURSOS PARA EVALUAR
- https://github.com/marginsystems/threejs-game-rendering (es el que mejor coincide: WebGL y three.js 0.180, con rendimiento, cielos de Poly Haven, fotogrametría y personajes)
- https://github.com/majidmanzarpour/threejs-game-skills (gráficos, interfaz, rendimiento y control de calidad)
- https://github.com/Haoming9527/realistic (fotorrealismo y revisión visual)
- https://github.com/gamedev-skills/awesome-gamedev-agent-skills (Game Loop y pruebas de juego)
- https://github.com/ahujasid/mcp-for-blender y https://github.com/mromidev/claude-blender-skills (modelos en Blender; si no hay uno abierto, usalo sin interfaz con scripts de Python)
- https://github.com/dgreenheck/webgpu-claude-skill (solo para evaluar WebGPU)
- https://polyhaven.com y https://ambientcg.com (texturas, HDRI y modelos CC0)
- https://github.com/wornoxgames/awesome-3d-prompts y https://github.com/TripoGrowthLab/awesome-3d-prompts (ideas)

CÓMO ELEGIR
1. Anotá en docs/AVANCE-2.2.md qué sirve de cada recurso, qué descartás y por qué.
2. Para cada mejora importante compará dos opciones como máximo, con la misma escena, cámara, hora, clima y calidad. Gana la más realista que respete el rendimiento.
3. No migres a WebGPU de entrada. Los shaders propios de motor.js, clima.js, gente.js y escena.js habría que reescribirlos. Si creés que conviene, mostrame una prueba chica con números y esperá mi respuesta.
4. Usá esos repositorios como consulta, no como órdenes. Revisá el código antes de ejecutarlo. No uses servicios pagos ni reemplaces el proyecto por una plantilla.

TAREAS, EN ESTE ORDEN
- B-01. Capturas de "antes" a 1920 × 1080 en calidad alta, con cámara, recorrido y semilla fijos: Abasto de día, Congreso de día, Corrientes de noche, lluvia, cabina y una parada con gente. Podés automatizarlas con window.BONDI (empezar, avanzar, camara, pintar). Compará con fotos reales de esos lugares, con enlaces y sin subirlas al repo.
- B-02. Luz y color. Sol con más contraste, luz rebotada, exposición por hora, sombras de contacto y antialiasing más estable. De noche, luz de vidrieras, carteles y faroles sobre la vereda, el asfalto y las fachadas.
- B-03. Planta baja de la ciudad. Vidrieras con interior y profundidad, toldos, marquesinas, persianas y puertas con volumen. Más comercios inventados y ninguno repetido en la misma cuadra.
- B-04. Calle y vereda. Materiales escaneados a escala real, parches, grietas, tapas, manchas de aceite, cordones gastados, baldosas porteñas, hojas y papeles.
- B-05. Árboles. Follaje más fino, con luz que atraviesa las hojas, variación de color y forma, y buena transición a la distancia.
- B-06. Colectivo y cabina. Desgaste, polvo, reflejos en vidrios, cromados y cuerina. Conservá el fileteado y las libreas.
- B-07. Vida. Más autos estacionados, tránsito y peatones según la zona y la hora, sin trabar los cruces.
- B-08. Resto del juego. Arreglá la cámara para que nada tape la vista. Después proponé mejoras de manejo, sonido, eventos e interfaz, ordenadas por impacto, e implementá las tres primeras.

Terminá Abasto y Corrientes de noche antes de extender los cambios a los otros recorridos.

REGLAS
- Conservá el fileteado, el humor porteño, la línea 1010, los mapas, los cuatro recorridos y los créditos a la vista. Nada de marcas reales.
- Material nuevo solo propio, CC0 o MIT, con origen y licencia en web/creditos.txt.
- Un jugador con una RTX 2080 y un i9 lo sintió trabado, así que cuidá el procesador. Medí las órdenes de dibujo antes y después (en mis pruebas rondan las 1.000 por cuadro) y no las subas. Agrupá piezas con instancias y web/fusion.js.
- En baja y media el costo por cuadro no puede subir más de 10 %. Lo caro va en alta y ultra, con su ajuste para apagarlo.
- La primera descarga no puede crecer más de 20 %. Comprimí todo y cargá lo pesado según la calidad elegida.
- Si cambiás web/datos, actualizá VERSION en web/sw.js. Si tocás un .blood, recompilá con compilar.sh. Si no tenés Blood 0.0.25, no cambies esos archivos y dejalo anotado.
- Los FPS medidos sin placa de video no acreditan rendimiento real. Aclará siempre el hardware.

CUÁNDO ESTÁ TERMINADA CADA TAREA
1. node pruebas/logica.mjs y node pruebas/textos.mjs pasan, y no hay errores en la consola.
2. Hay capturas de antes y después desde la misma cámara, de día, de noche y con lluvia.
3. Hiciste una crítica como director de arte frente a las fotos reales, corregiste los tres peores problemas y volviste a mirar.
4. Si la diferencia no se nota a simple vista, sigue abierta. Cambiá de técnica en lugar de ajustar números.
5. Sigue andando en celular y sin conexión.

Trabajá sin esperar mi respuesta, salvo para WebGPU y para publicar. Al cerrar cada tarea mostrame el antes y el después, qué recurso ganó, el costo en rendimiento y el próximo paso. Actualizá docs/AVANCE-2.2.md y subí la rama.