# Bondi

![Bondi](web/tarjeta.jpg)

**Jugalo en [blood-bondi.vercel.app](https://blood-bondi.vercel.app)**

Manejás un colectivo por calles reales de Buenos Aires. La lógica está hecha en [Blood](https://blood-lang.org) 0.0.25 y compilada a WebAssembly. El dibujo usa three.js.

## Jugar en tu compu

    cd web
    python3 -m http.server 8000

Abrí http://localhost:8000. Ya viene compilado. Se puede elegir la calidad en Ajustes o con `?calidad=baja`, `media`, `alta` o `ultra`.

## Qué trae la versión 2.1

- **La calle viva**: obras con pozos, caños o asfalto nuevo, choques, motos caídas, peleas y marchas. Cada tanto una calle está cortada y el recorrido cambia, con desvío marcado en el mapa. No pasa siempre ni en el mismo lugar.
- **Arriba del colectivo**: gente que sube sin pagar y vos decidís (E o Q), inspectores, vendedores ambulantes y pasajeros que comentan lo que ven.
- **Voces argentinas**: cada frase tiene una grabación de mujer y una de varón. Para cambiarlas, `node herramientas/grabador.mjs grabador.html` arma una página que graba todo con ElevenLabs y sigue con Azure cuando se acaban los créditos. Después, `herramientas/meter_voces.py` las empareja y las pone en `web/voces`.
- **Barrio**: fachadas nuevas, bares con mesas afuera, boliches de noche, lotes completos y muebles de vereda en su lugar, que se pueden chocar.
- **Pasacalles**: en Abasto y Almagro hay un mensaje para Mariano.
- **Semáforos**: miran a quien maneja, se leen de lejos y el tablero dice si conviene cruzar o frenar.
- **Menú**: primero se elige el recorrido; después se ve su mapa y se elige modo, hora y clima.

## Qué trajo la versión 2.0

- **Clima y hora**: despejado, lluvia o niebla, de día, al atardecer o de noche, en los cuatro ramales. Con lluvia el colectivo frena menos y patina.
- **Rendimiento**: menos de la mitad de las órdenes de dibujo por cuadro, movimiento parejo en monitores de 120 y 144 Hz y resolución que se ajusta sola. En Ajustes, Gráficos, se puede mostrar un medidor.
- **Animaciones**: la gente pasa de una pose a otra sin saltos y camina hasta el asiento, los autos giran las ruedas y cabecean al frenar, y la cámara viaja entre vistas.
- **Modos**: Recorrido, Hora pico y Paseo, más un desafío del día igual para todos.
- **Puntos**: paradas perfectas, cruces en verde, pasadas finitas y manejo suave alargan la racha. Hay objetivos, estrellas, logros y libreas.
- **Controles**: teclado reasignable, joystick, volante táctil, botones o inclinación. También modo foto y tres cámaras.
- **Accesibilidad**: lenguaje familiar sin malas palabras, ayudas de manejo, texto grande, alto contraste, colores de guía y velocidad reducida. La interfaz está en castellano y en inglés.
- **Sin conexión**: se instala como aplicación y, después de la primera carga, anda sin internet.

Los récords y los ajustes quedan en el navegador. El juego no manda datos a ningún lado. El encargo completo de esta versión está en `docs/PROMPT-V2.md` y el de la 2.1, en `docs/PROMPT-V2.1.md`.

## Qué hace cada archivo

- `base.blood` y `mundo.blood`: el mapa, las cuentas, los semáforos y los carriles.
- `edificios.blood`: levanta fachadas, cornisas, balcones y terrazas a partir de las huellas de los edificios.
- `transito.blood`: autos, taxis, motos y colectivos que siguen las manos reales, doblan y paran en los semáforos.
- `juego.blood`: paradas, pasajeros, peatones, bronca y puntos.
- `colectivo.blood`: manejo, agarre, choques, ayudas y piloto automático.
- `cuadro.blood`: lo que se dibuja en cada cuadro y las cámaras.
- `web/motor.js`: luz, sombras, materiales y modelos. `web/gente.js`: la gente animada.
- `web/clima.js`: lluvia, halos, haz de los faros, marcas de frenada y palomas.
- `web/fusion.js`: une piezas para mandar menos órdenes de dibujo.
- `web/vistas.js`: decide qué se dibuja en la imagen, en el espejo, en el reflejo y en las sombras.
- `web/juego.js`: carga, menús, tablero, cámaras y ritmo del juego.
- `web/sucesos.js`: decide qué pasa en la calle en cada viaje. `web/escena.js`: lo dibuja.
- `web/memoria.js`: cómo está armada la memoria que comparten la página y Blood, y los modos de juego.
- `web/controles.js`, `web/sonido.js`, `web/ajustes.js`, `web/progreso.js`: lo que dice cada nombre.
- `web/textos.js`: la interfaz en los dos idiomas y las frases, en `PORTENO` y `FAMILIAR`.
- `web/sw.js`: guarda el juego para usarlo sin conexión. Si cambiás algo en `web/datos`, cambiá también `VERSION`.
- `herramientas/arreglar_mapa.py`, `fachadas.py` y `voces.py`: arman los datos del mapa, las fachadas y las voces.
- `empaquetar.py`: pasa el mapa en JSON al formato que lee Blood. Los JSON de origen no están en el repo; los datos ya empaquetados, sí.

## Compilar

Necesitás Linux o WSL2 con Blood 0.0.25, Clang 19, wasm-ld 19 y binaryen. Después corré `./compilar.sh`.

## Pruebas

    node pruebas/logica.mjs   # los cuatro ramales, en cada modo, en seco y con lluvia
    node pruebas/textos.mjs   # idiomas completos y lenguaje familiar limpio

No hace falta instalar nada: usan solo Node 22 o más nuevo.

## Publicación

Es un sitio estático: Vercel sirve la carpeta `web`, sin build, y cada push a `main` lo actualiza. La tarjeta de X está en el encabezado de `web/index.html`. X decide si muestra el juego adentro del post; si no lo hace, el link lo abre normalmente.

Los archivos `.gz` de `web/datos` son el mapa, los modelos y los cielos comprimidos. `web/bajar.js` los descomprime en el navegador.

## Qué es real y qué no

Calles, manos, huellas y alturas de edificios, árboles y semáforos salen de datos abiertos. Las fachadas, los comercios, la línea 1010 y las paradas son inventados. Los monumentos son modelos simplificados.

Los créditos y las licencias están en `web/creditos.txt`. Si publicás el juego, dejalos a la vista.
