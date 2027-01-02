# Blood Bondi: la cabina parece un tren y se termina el mundo

Trabajá en la rama `bondi-2.2`. **No toques main** hasta que Facu apruebe las capturas y nunca fuerces un push.
Antes de editar leé `README.md`, `docs/PROMPT-V2.2.md`, `docs/AVANCE-2.2.md` y los últimos commits.

## Qué dijeron los jugadores

- **ElBartox69:** «la cámara del interior horrible, parece un tren».
- **Sergio Gorbach:** «Me fui del recorrido para viajar hasta mi casa y se terminó el mundo antes».

Los dos tienen razón. Estas son las causas, comprobadas en el código:

**Cabina** (`cuadro.blood`, `draw()` con `view == 0`; lente en `web/juego.js`; modelo `colectivo.glb`)

1. El ojo está a 2,20 m, mirando casi derecho. El volante queda abajo del borde de la pantalla y nadie lo ve.
2. El tablero es una consola negra, recta y centrada, que tapa el medio. Es lo que se ve en un tren.
3. A la derecha de la consola no hay nada: se ve el piso de la calle. Faltan la tapa del motor, la boletera y la puerta con sus escalones.
4. El parante izquierdo es liso, gris y ancho. El techo también. No hay cuerina, costuras ni tornillos.
5. No hay manos, ni chofer, ni nada que se mueva cuando manejás, salvo dos agujas.
6. La cabeza queda fija: no acompaña la frenada, la curva ni los pozos, y no se puede mirar alrededor.

**Fin del mundo** (`colectivo.blood`, `walls()`; `herramientas/arreglar_mapa.py`; mapas `centro` y `almagro`)

1. Los mapas tienen solo una franja de unos 200 metros alrededor de cada recorrido.
2. Hay 232 calles que terminan cortadas en la nada.
3. Después de la última casa hay un plano vacío y, más allá, una pared invisible que frena el colectivo sin avisar.
4. Nada te dice que te fuiste ni cómo volver. Solo sube la bronca.

## Parte 1. Que se sienta un colectivo argentino

- **Posición:** chofer sentado a la izquierda, con el volante grande y bastante acostado, entero o casi entero en pantalla. La mirada va un poco hacia abajo.
- **Composición a 16:9:** calle y vereda ocupan más de la mitad de la imagen. El volante va abajo a la izquierda del centro y el tablero, bajo, detrás de él. A la derecha se ven la tapa del motor, la boletera y la puerta de adelante con los escalones.
- **Volante:** aro fino y grande de colectivo viejo, con funda y fileteado en el centro. Gira con la dirección.
- **Manos:** dos antebrazos con camisa celeste que siguen el volante y la palanca. Tienen que poder apagarse.
- **Tablero:** más bajo y curvo. Relojes legibles, teclas, luces testigo, ventilador, mate y termo.
- **Parabrisas:** más ancho, con el parante más fino y apoyado a la izquierda.
- **Terminación:** cuerina con costura, chapa pintada con cachaduras, tornillos, polvo en el vidrio y reflejo suave del tablero.
- **Identidad:** siguen el fileteado, los flecos, la Virgen, el rosario y los banderines.
- **Cabeza:** se va hacia adelante al frenar, hacia afuera en la curva y salta en los pozos. Si el jugador pidió menos movimiento, queda quieta.
- **Mirar alrededor:** con el mouse, el dedo o el joystick, a los dos lados. Al soltar, vuelve al frente.
- **Ajustes:** altura del asiento, distancia y lente. Se guardan.
- **Celular:** en vertical y en horizontal el volante no queda tapado por los botones.

## Parte 2. Que el mundo siga

- Sumá **todas las calles de la Ciudad de Buenos Aires** alrededor de los dos mapas, con sus nombres y alturas. Usá el callejero de Buenos Aires Data (GCBA), que ya es fuente del mapa actual, y acreditá la licencia.
- **No cambies el mapa detallado.** La ciudad nueva empieza donde termina el viejo, y las calles cortadas se unen con su continuación real.
- **Cuadras de verdad:** manzanas con ochava, vereda, cordón, casas y edificios con las fachadas del juego, árboles, faroles, autos estacionados y carteles con el nombre de la calle y la altura.
- **Altura según el barrio:** torres cerca del centro y en las avenidas, casas bajas lejos.
- **Plazas y predios grandes:** pasto, árboles y rejas, no paredes de edificios.
- **Carga por partes:** solo se arman las cuadras cercanas, de a poco y sin tirones. Lo lejano se borra.
- **Tránsito y peatones** también afuera del recorrido. El colectivo no atraviesa casas.
- **Viaje a casa:** en el modo paseo, un buscador de calle y altura. Elegís adónde ir y el juego marca el camino por las calles. Todo se resuelve en el aparato: la dirección no se guarda ni se manda a ningún lado.
- **Fuera del recorrido en los otros modos:** aviso con humor, flecha de regreso y botón para volver. El pasaje protesta, pero el viaje no se corta de golpe.
- **Borde real:** en la General Paz, el Riachuelo y el río, cartel y vallas. Nunca una pared invisible.

## Reglas

- Sitio estático, sin compilación y sin servicios externos.
- Nada de marcas reales. Siguen el humor porteño, la línea 1010 y los cuatro recorridos.
- El callejero se baja aparte, después de empezar, y pesa menos de 1 MB por mapa. Funciona sin conexión una vez bajado.
- En baja y media el costo por cuadro sube 10 % como máximo. Medí llamadas de dibujo antes y después.
- Si cambiás Blood, recompilá con `compilar.sh`. Si cambiás `web/datos`, subí `VERSION` en `web/sw.js`.

## Está listo cuando

1. En una captura de la cabina sin texto, alguien que no conoce el juego dice «colectivo» y no «tren».
2. El volante, la calle y la puerta se ven juntos en la compu y en un celular acostado.
3. Salís del recorrido por diez calles distintas, manejás 3 km en cada una y siempre hay ciudad.
4. Escribís una dirección de Mataderos, una de Núñez y una de Villa Lugano, y las tres tienen camino.
5. No hay casas sobre la calle, ni colectivos adentro de una casa, ni calles sin piso.
6. Cruzar del mapa viejo al nuevo no se nota a simple vista.
7. Pasan `node pruebas/logica.mjs` y `node pruebas/textos.mjs`, sin errores en la consola.
8. Hay capturas de antes y después con la misma cámara.

Al terminar cada parte mostrá el antes y el después, cuánto cuesta en rendimiento y qué quedó sin comprobar.
Si mediste sin placa de video, decilo.
