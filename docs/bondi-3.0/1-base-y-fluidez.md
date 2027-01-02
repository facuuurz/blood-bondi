# Bondi 3.0, parte 1 de 7: base y fluidez

Leé primero `0-reglas-y-recursos.md`.

## Objetivo

Tener con qué comparar y ganar margen de rendimiento antes de sumar calidad. Hoy una cuadra con lluvia dibuja 6,6 millones de triángulos en calidad alta. Sin bajar eso, lo que viene después va a trabar el juego.

## Tareas

### BA-01. Capturas y medición de referencia

- Script en `pruebas/` que use `window.BONDI` (`empezar`, `avanzar`, `camara`, `pintar`) y saque siempre las mismas tomas a 1920 × 1080: Abasto de día, Congreso de día, Paseo Colón al atardecer, Corrientes de noche, Corrientes de noche con lluvia, Caminito, cabina de día, cabina con lluvia, una parada con gente y el chofer.
- Cámara, recorrido, hora, clima y semilla fijos. Si los eventos al azar cambian la escena, fijá la semilla.
- Tabla con órdenes de dibujo, triángulos, texturas, memoria y tiempo de procesador por cuadro, en las cuatro calidades. Guardala en AVANCE-3.0.md.
- Una referencia fotográfica real por toma, con enlace y sin subirla.

### BA-02. Bajar el costo

- Separá cuánto gasta cada parte: escena, cada cascada de sombra, espejo, reflejo del piso, árboles, gente, autos, hitos y edificios. Empezá por la más cara.
- Árboles y mobiliario se eligen solo por distancia (`repartir` en `web/motor.js`), así que también se dibujan los que están detrás de la cámara. Descartá lo que no se ve en cada vista: principal, espejo y reflejo. En sombras conservá lo que proyecta dentro del cuadro.
- Más niveles de detalle e impostores para lo lejano. El reflejo y el espejo usan siempre las versiones livianas.
- Uní materiales y piezas con `web/fusion.js`. Hoy hay unos 186 programas de shader. Compilalos durante la carga para que no haya tirones al jugar.
- Evitá crear objetos en cada cuadro. Revisá los picos de procesador con tránsito y gente.
- Orientativo en alta: la mitad de triángulos y menos de 1.000 órdenes de dibujo con lluvia, sin diferencia visible en las capturas.

### BA-03. Errores visibles

- En tercera persona un semáforo llegó a tapar media pantalla. La cámara tiene que esquivar semáforos, carteles, árboles, techos y otros colectivos, o volverlos transparentes de a poco. Sin sacudones.
- El humo del escape muestra bordes cuadrados. Usá partículas con bordes suaves que se apaguen contra el piso y las paredes.
- La baldosa de la vereda vibra a la distancia. Corregí filtrado y repetición.
- Con las tres vistas y en movimiento, anotá todo lo que parpadee, flote, se corte o aparezca de golpe, y arreglalo.

## Terminado cuando

- El script produce las mismas tomas dos veces seguidas.
- Hay tabla de antes y después, y el gasto bajó en las cuatro calidades.
- Treinta cuadras seguidas en cada recorrido sin objetos que tapen la vista ni tirones por carga.
