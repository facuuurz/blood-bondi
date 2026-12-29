# Bondi

![Bondi](web/tarjeta.jpg)

**Jugalo en [blood-bondi.vercel.app](https://blood-bondi.vercel.app)**

Manejás un colectivo por calles reales de Buenos Aires. La lógica está hecha en [Blood](https://blood-lang.org) 0.0.25 y compilada a WebAssembly. El dibujo usa three.js.

## Jugar en tu compu

    cd web
    python3 -m http.server 8000

Abrí http://localhost:8000. Ya viene compilado. Se puede elegir la calidad en el menú o con `?calidad=baja`, `media` o `alta`.

## Qué hace cada archivo

- `base.blood` y `mundo.blood`: el mapa, las cuentas, los semáforos y los carriles.
- `edificios.blood`: levanta fachadas, cornisas, balcones y terrazas a partir de las huellas de los edificios.
- `transito.blood`: autos, taxis, motos y colectivos que siguen las manos reales, doblan y paran en los semáforos.
- `juego.blood`: paradas, pasajeros, peatones y bronca.
- `colectivo.blood`: manejo, choques y piloto automático.
- `cuadro.blood`: lo que se dibuja en cada cuadro y las cámaras.
- `web/motor.js`: luz, sombras, materiales y modelos. `web/gente.js`: la gente animada.
- `web/juego.js`: controles, sonido, puteadas y boleto final. Las frases están en `FRASES`.
- `empaquetar.py`: pasa el mapa en JSON al formato que lee Blood. Los JSON de origen no están en el repo; los datos ya empaquetados, sí.

## Compilar

Necesitás Linux o WSL2 con Blood 0.0.25, Clang 19, wasm-ld 19 y binaryen. Después corré `./compilar.sh`.

## Publicación

Es un sitio estático: Vercel sirve la carpeta `web`, sin build, y cada push a `main` lo actualiza. La tarjeta de X está en el encabezado de `web/index.html`. X decide si muestra el juego adentro del post; si no lo hace, el link lo abre normalmente.

Los archivos `.gz` de `web/datos` son el mapa, los modelos y los cielos comprimidos. `web/bajar.js` los descomprime en el navegador.

## Qué es real y qué no

Calles, manos, huellas y alturas de edificios, árboles y semáforos salen de datos abiertos. Las fachadas, los comercios, la línea 1010 y las paradas son inventados. Los monumentos son modelos simplificados.

Los créditos y las licencias están en `web/creditos.txt`. Si publicás el juego, dejalos a la vista.
