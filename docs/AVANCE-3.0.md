# Avance de Bondi 3.0

**Trabajando:** claude
**Desde:** 2027-01-02 03:01 (hora de Buenos Aires)
**Último avance:** 2027-01-02 14:52
**Tarea en curso:** CI-06 (CH-01 espera la elección del usuario)

Si figura un agente y su último avance tiene menos de tres horas, no modifiques nada.

## Relevo

Todavía no hay. Lo escribe quien termina su sesión.

## Tareas

| Tarea | Estado | Commit |
|---|---|---|
| BA-01 Capturas y medición | cerrada | fc4ea87 |
| BA-02 Bajar el costo | cerrada | fc4ea87 |
| BA-03 Errores visibles | cerrada | fc4ea87 |
| CH-01 Elegir el chofer | cerrada: **A (Male_Adult_14)**, elegido por Facu el 2027-01-02 14:44 | |
| CH-02 a CH-07 Chofer | abiertas | |
| LU-01 Día y atardecer | cerrada | f724482 |
| LU-02 Noche | cerrada | f9493ee |
| LU-03 Reflejos | cerrada | ver historial |
| LU-04 Lluvia | cerrada | ver historial |
| LU-05 Cielo y aire | cerrada | ver historial |
| LU-06 Color y nitidez | cerrada | ver historial |
| CI-01 Plantas bajas | cerrada | ver historial |
| CI-02 Edificios | cerrada | ver historial |
| CI-03 Calle | cerrada | ver historial |
| CI-04 Vereda | cerrada | ver historial |
| CI-05 Árboles y plazas | cerrada | ver historial |
| CO-01 a CO-05 Colectivo, tránsito y gente | abiertas | |
| TE-01 a TE-04 Temporal | abiertas | |
| JU-01 a JU-07 Juego y cierre | abiertas | |

## Tomas de referencia (BA-01)

`python3 pruebas/capturas.py CARPETA` saca siempre las mismas diez fotos: cámara, recorrido, hora, clima, semilla y hasta el azar de la página están fijos, y cada toma arranca con la página recién cargada. Dos corridas separadas dan el mismo archivo, byte por byte (columna `huella` de `datos.json`). Con `--medir` cuenta el costo sin dibujar.

Foto real para comparar cada una. Son solo enlaces: no se copian al repositorio.

| Toma | Recorrido, hora y clima | Referencia real |
|---|---|---|
| abasto | Abasto–Almagro, día | https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Avenida_Corrientes_-_Abasto_shopping.jpg |
| congreso | Congreso–Retiro, día | https://commons.wikimedia.org/wiki/File:Congreso_Buenos_Aires_(112308).jpg |
| paseo_colon | Plaza de Mayo–La Boca, atardecer | https://www.encirclephotos.com/gallery/encircle-buenos-aires-argentina/ (Paseo Colón 850) |
| corrientes_noche | Corrientes, noche | https://www.locationscout.net/argentina/62101-avenida-corrientes-buenos-aires |
| corrientes_lluvia | Corrientes, noche con lluvia | https://www.interpatagonia.com/buenosaires/obelisco-9-de-julio-avenue-and-corrientes-buenos-aires.html (avenida iluminada; falta una con piso mojado) |
| caminito | La Boca, día | https://commons.wikimedia.org/wiki/File:Caminito_Buenos_Aires_Argentina.jpg |
| cabina_dia, cabina_lluvia | Cabina | https://www.cronista.com/informacion-gral/tiktok-el-colectivero-viral-que-le-alegra-los-dias-a-sus-pasajeros-y-a-sus-seguidores-en-la-red-social |
| parada | Parada con gente | https://buenosaires.gob.ar/centro-de-trasbordo-flores |
| chofer | Chofer de frente | https://www.lavozdesanjusto.com.ar/kuki-el-colectivero-que-es-cable-a-tierra-para-sus-pasajeros-126725 |

Los enlaces salieron de búsquedas; desde acá no se pueden ver las imágenes en pantalla, así que conviene que una persona confirme que cada foto sirve. Falta una buena referencia de Corrientes con el piso mojado.

## Costo: arranque de la 3.0 → cierre de la parte 1 (BA-02)

Equipo de medición: entorno sin placa de video (SwiftShader), 2 núcleos, 1280×720. Por eso valen las órdenes, los triángulos y el tiempo de procesador; no hay cuadros por segundo reales. Falta medir en una compu con placa.

**Baja**

| Toma | Órdenes de dibujo | Triángulos (M) |
|---|---|---|
| abasto | 383 → 293 | 2.10 → 0.97 |
| congreso | 389 → 291 | 2.03 → 1.12 |
| paseo_colon | 403 → 326 | 2.57 → 1.17 |
| corrientes_noche | 474 → 383 | 2.04 → 1.13 |
| corrientes_lluvia | 475 → 384 | 2.06 → 1.16 |
| caminito | 315 → 247 | 2.11 → 0.99 |
| cabina_dia | 462 → 323 | 2.27 → 0.97 |
| cabina_lluvia | 397 → 310 | 2.23 → 1.30 |
| parada | 296 → 257 | 2.14 → 1.13 |
| chofer | 374 → 275 | 2.01 → 0.89 |
| **Promedio** | **-22 %** | **-50 %** |

Programas de sombreado: 188 → 104. Texturas: 559 → 574 MB. Geometría: 36 → 37 MB.

**Media**

| Toma | Órdenes de dibujo | Triángulos (M) |
|---|---|---|
| abasto | 459 → 367 | 2.73 → 1.32 |
| congreso | 449 → 371 | 2.53 → 1.52 |
| paseo_colon | 493 → 417 | 3.33 → 1.64 |
| corrientes_noche | 543 → 458 | 2.65 → 1.53 |
| corrientes_lluvia | 564 → 469 | 2.70 → 1.56 |
| caminito | 443 → 345 | 2.91 → 1.44 |
| cabina_dia | 559 → 421 | 3.13 → 1.49 |
| cabina_lluvia | 510 → 412 | 2.86 → 1.79 |
| parada | 366 → 328 | 2.67 → 1.48 |
| chofer | 434 → 343 | 2.77 → 1.33 |
| **Promedio** | **-18 %** | **-47 %** |

Programas de sombreado: 192 → 109. Texturas: 948 → 956 MB. Geometría: 43 → 43 MB.

**Alta**

| Toma | Órdenes de dibujo | Triángulos (M) |
|---|---|---|
| abasto | 796 → 406 | 4.85 → 1.66 |
| congreso | 841 → 442 | 4.89 → 1.99 |
| paseo_colon | 884 → 488 | 6.01 → 2.13 |
| corrientes_noche | 1071 → 545 | 5.30 → 2.06 |
| corrientes_lluvia | 1492 → 816 | 6.73 → 2.59 |
| caminito | 788 → 415 | 4.97 → 1.71 |
| cabina_dia | 1043 → 565 | 5.64 → 2.14 |
| cabina_lluvia | 1303 → 715 | 6.75 → 3.12 |
| parada | 636 → 371 | 4.82 → 1.81 |
| chofer | 781 → 407 | 5.03 → 1.78 |
| **Promedio** | **-46 %** | **-62 %** |

Programas de sombreado: 198 → 112. Texturas: 975 → 979 MB. Geometría: 47 → 47 MB.

**Ultra**

| Toma | Órdenes de dibujo | Triángulos (M) |
|---|---|---|
| abasto | 820 → 446 | 5.03 → 1.89 |
| congreso | 1001 → 541 | 5.77 → 2.55 |
| paseo_colon | 1002 → 559 | 6.15 → 2.39 |
| corrientes_noche | 1238 → 647 | 6.23 → 2.58 |
| corrientes_lluvia | 1774 → 932 | 7.96 → 3.15 |
| caminito | 810 → 433 | 5.10 → 1.93 |
| cabina_dia | 1087 → 591 | 5.82 → 2.34 |
| cabina_lluvia | 1514 → 829 | 8.02 → 3.70 |
| parada | 684 → 404 | 5.10 → 2.03 |
| chofer | 826 → 439 | 5.15 → 1.93 |
| **Promedio** | **-46 %** | **-59 %** |

Programas de sombreado: 198 → 112. Texturas: 1119 → 1123 MB. Geometría: 53 → 54 MB.

Tiempo de procesador por cuadro, medido aparte, alternando versiones y sin nada más corriendo (600 cuadros; mediana de dos corridas de día y dos de noche):

| Calidad | Antes (ms) | Ahora (ms) |
|---|---|---|
| Baja | 4,3 | 3,7 |
| Media | 5,3 | 4,3 |
| Alta (promedio de las diez tomas) | 12,3 | 7,4 |
| Ultra (promedio de las diez tomas) | 11,8 | 10,2 |

### Qué se hizo

- `web/vistas.js`: árboles, postes, autos y gente se eligen por lo que ve cada pasada (imagen, espejo, reflejo) y por cascada de sombra. Antes se dibujaban todos, también los de atrás de la cámara.
- La oclusión de ambiente usa la profundidad de la imagen ya dibujada. Antes dibujaba la ciudad entera otra vez. De paso apareció la sombra de contacto abajo del colectivo.
- Cada vehículo pasó de unas siete mallas a una lejos y tres cerca. Los vidrios de cerca dejan ver los asientos.
- Los sombreadores se compilan una sola vez y durante la carga: de 198 a 112. En 30 cuadras de los recorridos 0 y 2 no se compila ninguno; en el 1, uno.
- Los nombres de las calles suben a la placa de a un renglón.
- Comparado y descartado: unir también las cubiertas con el resto del auto (pierden el dibujo) y vidrios opacos (se veía peor).

### Errores visibles corregidos (BA-03)

- Postes, semáforos, árboles, carteles, edificios, toldos y otros vehículos se deshacen de a poco si quedan entre la cámara y el colectivo. Revisado en unas 30 cuadras de cada recorrido (`pruebas/manejo.py`), con una foto cada 126 metros.
- El humo es una nube suave que se apaga contra el piso.
- La vereda tiembla un tercio menos a media distancia.
- Ya no flotan el foco ni el resplandor del semáforo.
- Encontrado y pendiente para CO-02: la patente estirada en la parte de atrás de los otros colectivos.

Recursos usados: todo propio. Herramientas nuevas: `pruebas/desglose.py` (gasto por parte y por pasada) y `pruebas/manejo.py`.

**Sin comprobar:** placa de video real, teléfono, sin conexión y sonido.

## LU-01

- Sol más fuerte y cálido, sombra teñida por el cielo. El atardecer cambió de ángulo: entra en diagonal, dora los pisos altos y deja la calle en sombra azulada.
- Luz rebotada: el piso y la vereda de enfrente entibian la sombra solo donde hay sol cerca. En alta y ultra se averigua caminando hacia el sol sobre el mapa de alturas que ya usaban los faroles (`solEnPiso`); en baja y media se estima con el cielo visible.
- Sombra de contacto (`web/manchas.js`): una mancha suave bajo cada vehículo, persona y el colectivo. Una sola orden de dibujo, en las cuatro calidades.
- El ojo se acostumbra: abre en la calle angosta y cierra en la avenida, en un par de segundos.
- Descartado: atardecer con el sol casi al oeste (dejaba Paseo Colón toda plana) y exposición fija (Congreso quedaba negra).
- Costo: +1 orden de dibujo. Procesador en media, alternando versiones: 6,5 → 6,5 ms. En placa, alta suma ocho lecturas de textura por píxel; falta medirlo en una placa real.
- Recursos: propio. Comparado con las fotos de atardecer enlazadas en BA-01.

## LU-02

- Las vidrieras iluminan vereda, asfalto, autos y gente, y la luz viene de su lado: la pendiente del mapa de luz dice la dirección. Así no lavan su propio cartel.
- Faros de los otros vehículos sobre el asfalto y resto rojo de las luces de atrás (`web/manchas.js`): una orden de dibujo más.
- Los cuatro semáforos más cercanos tiñen lo que tienen alrededor, en alta y ultra.
- Cuadras con sodio anaranjado y cuadras con LED blanco. El halo y la luz del piso usan la misma cuenta (`esLed`).
- Ventanas con lámpara cálida, fría o el azul de la tele, algunas con cortina y cuatro de cada diez apagadas.
- Medianeras con un resto de luz de la ciudad: oscuras, pero no negras.
- Descartado: la primera versión, con el doble de luz. Quemaba las veredas y la cuadra con LED parecía de día.
- Costo en Corrientes de noche, alta: 564 → 566 órdenes, mismos triángulos.
- Recursos: propio.

## LU-03

- `web/entorno.js`: un cubo de 128 (alta) o 192 (ultra) alrededor del colectivo, una cara por cuadro y los costados el doble de seguido. Lo usan el colectivo y los autos a menos de 24 metros.
- En baja y media, y lejos en alta: una calle inventada en el sombreador (`calleEn`). El vidrio deja de reflejar solo cielo: hasta donde llegan los edificios refleja fachadas con ventanas, prendidas de noche.
- Barniz sobre la pintura del colectivo y los autos, con reflejo según el ángulo. Vidrios de fachada con suciedad suave.
- Piso mojado: las luces se estiran hacia la cámara.
- Comparación con SSRPass: **no se corrió**. Leyendo su código, vuelve a dibujar la escena para normales y metalizados, y no ve lo que queda fuera de cuadro; el reflejo plano actual cuesta 267 órdenes y refleja todo. Queda el plano.
- Error encontrado en el camino: esconder el colectivo cambiaba la cantidad de luces y obligaba a rearmar todos los materiales en cada cuadro (4,6 → 9,9 ms). Corregido.
- Costo en alta: abasto 407 → 503 órdenes; Corrientes con lluvia 818 → 905. Procesador: +1,3 ms de día y +0,5 de noche. En baja y media no se agregan órdenes; el procesador no se volvió a medir.
- Se apaga con el ajuste "Reflejos". Recursos: propio.

## LU-04

- Parabrisas: gotas de tres tamaños, cada una muestra la calle al revés como una lente. Corren para abajo con el colectivo quieto, y para arriba y para atrás andando. Por donde pasa la escobilla queda limpio.
- Carrocerías, postes y gente mojados: más oscuros y brillantes donde les cae agua. El colectivo lleva gotas y chorritos que viajan con él. Moja rápido y seca despacio.
- `web/lluvia.js`: mapa de lo que está a cubierto. No llueve bajo toldos, refugios ni adentro de los edificios; la vereda queda más seca ahí y gotea el borde. Falta contemplar balcones y puentes.
- Agua que corre contra el cordón hasta una boca de tormenta cada 46 metros (menos en baja).
- Rocío detrás de las ruedas de los otros autos. Lluvia iluminada por faros y faroles, con fuerza que va y viene.
- Lógica (`colectivo.blood`): pisar un charco contra el cordón a más de 21 km/h levanta una cortina y moja a los peatones cercanos, que putean. Prueba nueva en `logica.mjs`: 18 charcos en 150 s con lluvia y 0 en seco.
- **Corrección a LU-01:** el rebote del sol usaba un canal con la altura promedio de la zona y no el contorno de los edificios, así que casi no actuaba en calles edificadas. Ahora hay un mapa de techos de verdad, armado con las mismas mallas (`techos` en `web/motor.js`).
- Costo con lluvia, baja: 390 → 392 órdenes, 4,6 → 4,1 ms. Alta: 918 → 922 órdenes, 9,3 → 9,9 ms.
- Pendiente para JU-06: el sonido del charco. Recursos: propio.

## LU-05

- Las nubes se mueven: dos copias del mismo cielo avanzan y se relevan, sin corte visible.
- Sombra de nubes sobre la ciudad, solo con sol: una mancha grande que cruza la calle con el viento. En las cuatro calidades.
- Bruma más densa abajo y más liviana arriba: da escala a las avenidas.
- Haces de luz cuando el sol asoma entre edificios (`web/haces.js`), a un cuarto de tamaño, en alta y ultra. De día casi no se notan; al atardecer sí. Los faros con niebla ya tenían su haz.
- En ultra las nubes llevan relieve según el sol. **No es volumen de verdad**: marchar nubes en tres dimensiones era lo más caro de la parte y no lo probé.
- Costo en alta: tres órdenes de dibujo más, solo cuando el sol está adelante. Recursos: propio; el cielo es el mismo de Poly Haven que ya estaba.

## LU-06

- Color: cada recorrido tiene su revelado (sombras, luces, contraste y color), medido por hora y clima. Va en el mismo paso final que ya existía; **descarté LUTPass** porque sumaba una pasada entera para lo mismo. Son cambios chicos a propósito. De noche no se sube el contraste, porque oscurecía Corrientes.
- Bordes: el promedio de muestras se perdía contra el cielo brillante. Sumé un filtro propio de una pasada (`web/bordes.js`) en alta y ultra, y bajé el enfoque en todas las calidades.
- Vibración, moviendo la cámara fracciones de píxel (plaza del recorrido 0, de día, 640×360, menos es mejor): antes 8,49; con SMAA 7,60; con el filtro propio 7,15; con el filtro y sin enfoque 5,85 (−31 %). En el juego el enfoque queda en 40 % de lo que era, así que el resultado final cae entre 5,85 y 7,15.
- Los haces de LU-05 subieron apenas: probé casi el triple y a contraluz lavaban la imagen.

**Costo de cada efecto de la parte 3, por calidad.** Corrientes de noche con lluvia, el peor caso. Se apaga el efecto, se mide de nuevo y se resta (`pruebas/efectos.py`). Órdenes de dibujo / milisegundos de procesador.

| Efecto | Baja | Media | Alta | Ultra |
|---|---|---|---|---|
| Cuadro completo | 377 / 4,4 | 448 / 5,0 | 910 / 14,7 | 1030 / 16,4 |
| Sombras | 72 / 0,5 | 100 / 1,2 | 166 / 1,4 | 191 / 0,1 |
| Reflejo de la calle mojada | no tiene | no tiene | 271 / 1,5 | 280 / 2,9 |
| Oclusión | no tiene | no tiene | 7 / 2,8 | 5 / 1,7 |
| Resplandor | no tiene | 13 / 0,6 | 11 / 0 | 10 / 3,1 |
| Haces de sol (de noche están apagados) | no tiene | no tiene | 0 | 0 |
| Filtro de bordes | 3 / 0,5 | no tiene | 1 pasada | 1 pasada |

Los milisegundos varían hasta ±3 entre una medida y otra en alta y ultra: sirven para ver el orden de magnitud. **Lo que cuesta en la placa gráfica no está medido**: acá no hay. Equipo: 2 núcleos, dibujo por programa. La luz que rebota y los reflejos de los autos van dentro de cada material y no se pueden apagar por separado; su costo está en LU-01 y LU-03.

## CI-01

- **Nada repetido**: antes cada local elegía su rubro solo, sin mirar a los demás. Ahora Blood los reparte una vez por mapa mirando a los vecinos (`shops` en edificios.blood). `pruebas/cuadras.mjs` lo controla: sobre los recorridos hay 2.936 locales y cero nombres repetidos a menos de 120 m; en ningún lado hay dos del mismo rubro pegados. Fuera de los recorridos quedan 53 nombres repetidos a menos de 120 m, en el microcentro.
- **Más comercios**: de 14 a 20 rubros (carnicería, zapatería, óptica, florería, parrilla y lotería) y de 84 a 160 nombres, todos inventados. Dieciséis colores de pared.
- **Volumen cerca** (`web/frentes.js`): pilares, zócalos, marcos, puertas con manija, umbrales, cajas de persiana; cajones de fruta, flores, mesas de libros, heladeras y pizarras. Hasta 30 m en media, 46 en alta, 58 en ultra; en baja no. Tres órdenes de dibujo.
- **Persianas bajas** de noche según el rubro, con chapa, óxido, candado y ocho pintadas inventadas. El local cerrado no alumbra la vereda ni prende el cartel.
- **Corrientes y Abasto**: más pizzerías, librerías y cafés, casi sin ferreterías, y 85 % abierto de noche (67 % en Abasto).
- El interior con profundidad ya existía en el juego; comparado con three-interior-mapping, **me quedé con el propio**, porque muestra un local distinto por rubro y no un cubo genérico. Corregido: los objetos finos ya no se estiran tanto al mirarlos de costado, aunque en ángulos muy cerrados todavía se ve.
- Costo, alternando versiones (mediana de procesador, 2 núcleos sin placa): media 4,9 → 4,7 ms de día y 6,3 → 6,4 de noche; alta 7,6 → 9,4 de día (una sola medida de la versión nueva) y 10,1 → 9,5 de noche. Descarga: +284 KB. Memoria de la placa: nueve láminas más; en alta son unos 50 MB, estimado.
- Recursos: propio, hecho con Blender (`herramientas/locales.py`).

## CI-02

- **Ninguna fachada igual a la de al lado**: Blood viste cada casa mirando a las que tiene a menos de 40 m (`dress` en edificios.blood). `pruebas/cuadras.mjs`: 2.885 pares de frentes pegados, cero iguales. Dieciséis colores de pared en vez de nueve.
- **Ventanas mezcladas**: cada ventana sale de otra parte de la lámina, así que cambian la persiana, la cortina y el aire de piso a piso. Sin costo de descarga.
- **Volumen cerca** (`web/balcones.js`): balcones con baranda de hierro, caño, vidrio o material; cornisas, toldos, aires, macetas, ropa tendida, rejas en los primeros pisos. Cada pieza cae sobre la que ya estaba dibujada. 44 m en alta y 62 en ultra; en baja y media queda la versión plana.
- **Medianeras**: una de cada cinco grandes lleva publicidad vieja pintada, con cuatro marcas inventadas, lavada y saltada.
- **Azoteas**: tanques de agua redondos, antenas de tele y lavaderos con ropa. En las cuatro calidades; suman 11 % de caras a los edificios.
- Queda para CI-07: los cables entre azoteas.
- Costo en alta (Abasto de día): órdenes 532 → 539; triángulos 2,27 → 2,35 millones; procesador 6,4 y 10,4 ms antes, 6,5 y 7,1 ahora (la diferencia es ruido). Cargar el mapa grande tarda 0,2 s más. Descarga: 0,02 MB. 2 núcleos, sin placa.
- Recursos: propio.

## CI-03

- **Peladuras**: donde el asfalto se gastó asoma el adoquín de abajo; la mitad ya son bache y juntan agua con lluvia. La pintura desaparece ahí.
- **Rieles de tranvía** (`web/calle.js`): acero y franja de adoquín en algunas calles, casi todas en San Telmo, Barracas y La Boca. La ubicación es al azar, no sale de un plano histórico.
- **Cuneta**: mugre contra el cordón y, cada tanto, agua estancada aunque no llueva.
- **Manchas** de aceite y frenadas en cada parada y antes de cada semáforo.
- **Relieve de cerca** en adoquín y baldosa, solo en alta y ultra y a menos de 12 m. Es paralaje con la altura sacada del color: se nota sobre todo en el adoquín.
- Ya estaban y quedaron: materiales escaneados de Poly Haven y ambientCG, parches, grietas selladas, tapas, pintura gastada, hojas y papeles.
- Las rampas van con CI-04. De paso, las medianeras y los bloques modernos quedaron con colores más lavados.
- Costo: cuatro órdenes de dibujo más. El trabajo extra es de la placa gráfica y no lo puedo medir acá. Descarga: nada.
- Recursos: propio, con los materiales que ya estaban.

## CI-04

- **Cada frente con su vereda**: nueve panes, loseta, cemento alisado o granito, en varios colores, desde la pared hasta el cordón. Tres de cada diez quedan con la vainilla o la de 64 panes que ya estaban.
- Baldosas de otro tono, hundidas y remiendos de cemento. Humedad contra la pared, mugre contra el cordón y el medio pulido de tanto pasar.
- **Rampas** con baldosa amarilla de botones donde empieza cada senda: 1.051 en el mapa del centro.
- **Canteros** con tierra y borde al pie de los árboles; en cuatro de cada diez, raíces que levantan baldosas. Bolsas de basura y cajas junto al contenedor, siempre del lado de la vereda. Solo cerca, y no en baja.
- Ya estaban: mesas de bar, puestos de diarios y de flores, macetas.
- De paso: las salpicaduras de la lluvia ya no parecen sonrisas.
- Costo en media: 391 → 393 órdenes de dibujo; procesador 4,8 → 5,8 ms en una sola medida de cada una (otro proceso corría a la vez, no es concluyente).
- Recursos: propio. Datos de cordones y frentes del GCBA y OpenStreetMap que ya estaban acreditados.

## CI-05

- **Silueta propia por ejemplar**: cada árbol se inclina, se ensancha y cambia de copa según dónde está plantado. No son tres formas fijas sino una por árbol, y no suma modelos.
- **Palo borracho** (tronco de botella, flor rosa) y **ficus** (petiso y cerrado). Salen de los modelos que ya se bajaban. Los datos del mapa traen cuatro grupos y no distinguen estas dos especies: **las ubiqué al azar en plazas y bulevares**, no salen del arbolado real.
- Cambio de detalle fundido: un modelo se deshace en puntitos mientras aparece el otro. Los de lejos se iluminan como una copa y no como una lámina.
- Pasto con volumen a 15 m de la cámara (19 en ultra), con viento. Solo en alta y ultra.
- Pétalos al pie de cada jacarandá. Van siempre, no solo en noviembre, porque en el juego los jacarandás están siempre en flor.
- Hojas: luz que atraviesa y borde suave ya estaban; corregí el jacarandá, que era casi negro, y el amarillo de la tipa.
- Comparé ez-tree contra los modelos propios: **quedaron los propios**, porque no suman descarga.
- Costo: alta 624 → 647 órdenes, 3,20 → 3,22 millones de triángulos, procesador 9,3 → 12,7 ms (una medida de cada una, con ruido de ±3); media 440 → 449 y 7,5 → 7,8 ms. Hay que volver a medir alta al cerrar la parte.
- Recursos: propio.

**Errores reportados por usuarios (2/1/2027), arreglados acá y en la rama `arreglos-2.1`, que sale de lo publicado:**
- Cuadro negro de noche y al atardecer: reproducido metiendo un punto inválido; el resplandor lo estiraba. Ahora se descarta mirando los bits. No encontré qué material lo produce en la placa de ese usuario: en 80 cuadros de noche y atardecer acá no aparece ninguno.
- Zoom trabado en el celular: el pellizco agrandaba la página hasta 5 veces desde los carteles; ahora queda en 1. Las listas se siguen deslizando. Probado con toques simulados en Chrome, no en un iPhone.
