# Bondi 3.0, parte 3 de 7: luz, reflejos y lluvia

Leé primero `0-reglas-y-recursos.md`. Mirá en especial las guías de marginsystems, scottstts y linegel, y `docs/techniques` de threejs-conference.

## Objetivo

Que la luz parezca de Buenos Aires y no de un motor. Es la mejora que más cambia la imagen completa.

## Qué se ve hoy

- De día la luz es gris y pareja, con poco contraste entre sol y sombra.
- De noche quedan paredones negros enormes. Las vidrieras brillan, pero casi no iluminan la vereda.
- El vidrio de los edificios refleja solo el cielo, nunca la calle.
- Las gotas del parabrisas son muchas, grandes y casi iguales, y tapan la vista.

## Tareas

### LU-01. Día y atardecer

- Más diferencia entre sol y sombra. Sol cálido y sombra fría.
- Luz rebotada: el piso y las fachadas iluminan lo que tienen cerca. Usá sondas calculadas de antemano o una aproximación en el shader que ya calcula el cielo visible.
- Sombra de contacto debajo de autos, personas, mobiliario y cordones.
- Sombras en cascada sin parpadeo ni saltos.
- Exposición que se adapte al salir de una calle angosta a una avenida, con suavidad.

### LU-02. Noche

- Vidrieras, carteles, faroles y semáforos iluminan vereda, asfalto, autos, gente y fachadas. Ampliá el mapa de luz que ya se usa para los faroles (`centro_luz.webp` y `almagro_luz.webp`) en vez de sumar cientos de luces.
- Las medianeras reciben un resto de luz de la ciudad. Oscuras, pero legibles.
- Ventanas con distinta temperatura, intensidad y cortinas.
- Mezcla de sodio y LED según la calle.
- Brillo medido en luces y carteles, sin neblina en toda la pantalla.

### LU-03. Reflejos

- El colectivo refleja la calle: captura del entorno en baja resolución, una cara por cuadro, solo en alta y ultra. En media, entornos fijos por zona.
- Vidrieras y autos reflejan fachadas y luces con entornos fijos por cuadra o por zona.
- Piso mojado: compará el reflejo plano actual con SSRPass y quedate con el mejor por su costo. Los reflejos de luces se alargan hacia la cámara.
- Vidrio con reflejo según el ángulo, suciedad suave y transparencia real.

### LU-04. Lluvia

- Parabrisas: gotas de tamaños distintos que se juntan, corren hacia arriba o hacia los costados con la velocidad y desaparecen por donde pasa la escobilla. Tiene que poder manejarse viendo.
- Carrocerías con gotas y chorros, más oscuras y brillantes. Al parar la lluvia se secan de a poco.
- No llueve debajo de toldos, refugios, balcones ni puentes. Goteo en los bordes.
- Rocío detrás de las ruedas, salpicadura al pisar un charco y peatones que se corren o putean si los mojás.
- Agua que corre contra el cordón y entra en las bocas de tormenta.
- Lluvia iluminada por faros y faroles. Variá entre llovizna y chaparrón.

### LU-05. Cielo y aire

- Nubes que se mueven y dejan sombra en la calle. Volumen solo en ultra.
- Bruma suave que da escala a las avenidas, sin tapar que falta ciudad.
- Haces de luz entre edificios al atardecer y en los faros con niebla.

### LU-06. Color y nitidez

- Corrección de color propia para cada recorrido, hora y clima, con LUTPass. Nada de filtro exagerado.
- Cables, rejas, hojas y baldosas sin vibrar en movimiento.

## Calidades

- Baja: entorno fijo, una sombra simple, gotas básicas.
- Media: luz rebotada, mapa de luz nocturno, color y entornos por zona.
- Alta: reflejos del colectivo, piso mojado, haces de luz.
- Ultra: nubes con volumen y mayor resolución.

## Terminado cuando

- En la misma cuadra se distinguen mañana, atardecer, noche y lluvia sin mirar el cartel de la hora.
- De noche no queda ninguna pared en negro puro y se lee la vereda.
- Está la tabla de costo por efecto y por calidad.
