# Bondi 3.0, parte 6 de 7: temporal en la ciudad

Leé primero `0-reglas-y-recursos.md`. Necesita terminadas las partes 1 y 3.

## Objetivo

Traer a Bondi lo mejor de los desastres de Roadfall, en versión porteña. Un clima nuevo, **temporal**, que cambia el viaje de verdad. Se elige en el menú, no aparece de sorpresa.

Tiene que seguir siendo Bondi: manejar un colectivo, con humor. No es una película catástrofe. No se muestran personas heridas ni atrapadas.

## Cómo tiene que estar hecho

- La lógica decide y el dibujo muestra. Nivel de agua, viento, obstáculos y cortes salen de la simulación con semilla. Lo visual nunca cambia una colisión.
- El mismo nivel de agua que se ve es el que frena al colectivo.
- Si no tenés Blood 0.0.25 para recompilar, resolvé en JavaScript lo visual, los cortes y los desvíos con el sistema de sucesos. Dejá anotado lo que necesita Blood.
- Empezá solo por Plaza de Mayo a La Boca. Cuando funcione, extendelo.

## Tareas

### TE-01. El frente

- El viaje empieza con cielo cargado y viento que levanta hojas y papeles. Después llega la tormenta, con nubes bajas, oscuridad y cambio de color.
- Rayos que iluminan nubes, calle y fachadas, con trueno que tarda según la distancia. Respetá las opciones de reducir destellos y movimiento.
- El viento mueve árboles, toldos, cables, carteles, lluvia y colgantes. Las ráfagas empujan un poco al colectivo en las avenidas abiertas y se corrigen con el volante.
- Granizo corto: rebota, suena en el techo y blanquea la calle por unos segundos.

### TE-02. Calle inundada

- El agua sube de a poco en las zonas bajas, según los datos de relieve. Primero los cordones, después la calzada y al final la vereda.
- Agua marrón con corriente, reflejos, ondas por la lluvia, hojas, bolsas y tachos flotando. Bocas de tormenta que rebalsan.
- El colectivo hace ola y moja a la gente, frena mejor o peor según la profundidad y levanta agua con las ruedas.
- Valores de partida: hasta 15 cm solo frena, hasta 35 cm pierde agarre, más de eso la calle se corta y hay desvío. Ajustalos con pruebas.

### TE-03. Lo que pasa en el camino

Con semilla, entre dos y cuatro por viaje, avisados con tiempo y siempre con una salida:

1. Árbol caído que corta medio carril o toda la calle
2. Corte de luz por manzana, con semáforos apagados y cruces a paso de hombre
3. Marquesina o cartel que cuelga y termina cayendo lejos de la gente
4. Cable suelto que chispea, con zona vallada
5. Auto vacío a la deriva que bloquea un cruce
6. Contenedor que flota y hay que empujar o esquivar
7. Transformador que estalla a lo lejos y deja la cuadra a oscuras
8. Incendio chico en un local cerrado, con humo, bomberos y desvío
9. Obra inundada con vallas que se mueven
10. Gente que pide subir fuera de la parada y vos decidís

Usá prefractura para lo que se rompe, secuencias de imágenes para humo y fuego lejano, y THREE.Fire cerca.

### TE-04. Adentro y afuera

- Pasajeros mojados, ventanas empañadas que se limpian con la mano, goteras, paraguas y charla sobre el temporal.
- Frases nuevas en porteño y en la versión familiar. Si no se pueden generar las voces, mostralas como texto y anotalas.
- Objetivos propios: llegar sin mojar a nadie, juntar a los que quedaron en la parada, terminar antes del corte total.

## Calidades

- Baja: agua plana con el mismo nivel, lluvia simple y eventos con modelos livianos. El riesgo se lee igual que en alta.
- Alta: corriente, reflejos, espuma y haces de luz.

## Terminado cuando

- Cincuenta viajes automáticos con semillas distintas llegan al final, sin calles sin salida ni tránsito trabado.
- Dos viajes con la misma semilla dan lo mismo.
- Los climas que ya existían no cambiaron de dificultad.
- Hay video del frente, la calle inundada, el corte de luz y un árbol caído.
