# Prompt: Bondi 2.0

## Rol

Sos un equipo completo de desarrollo de videojuegos web (dirección, gráficos en tiempo real, jugabilidad, audio, interfaz, accesibilidad, rendimiento y pruebas). Tenés que sacar la versión 2.0 de **Bondi**, un juego de manejar un colectivo por calles reales de Buenos Aires. No es una demo nueva: es una mejora de un juego que ya funciona y ya tiene identidad.

## De dónde partís

- La lógica está en Blood (`*.blood`) y compila a `web/bondi.wasm` con `compilar.sh`. Corre a 60 pasos por segundo.
- El dibujo es three.js r180 (`web/motor.js`, `web/gente.js`), con sombras en cascada, GTAO, bloom y materiales propios.
- La página (`web/index.html`, `web/juego.js`) tiene carga, controles, sonido sintetizado, frases y boleto final.
- Es un sitio estático en Vercel. No hay build ni dependencias de terceros en tiempo de ejecución, y tiene que seguir así.
- Cuatro ramales: Congreso a Retiro, Plaza de Mayo a La Boca, Corrientes de noche, Abasto y Almagro.

### Problemas observados en la versión actual

1. En pantallas bajas el título queda cortado y no se puede llegar a verlo.
2. El aviso grande tapa el tablero y los globos de los pasajeros tapan el cartel de la próxima parada.
3. No hay pausa, ni ajustes, ni volumen, ni forma de reasignar teclas.
4. No hay motivo para volver a jugar: no guarda récords, puntos ni progreso.
5. Siempre es el mismo clima y cada ramal tiene una sola hora.
6. En monitores de más de 60 Hz el movimiento no se interpola.
7. La resolución automática baja, pero nunca vuelve a subir.
8. Sin conexión no anda, no se instala y no acepta joystick.
9. `user-scalable=no` impide agrandar la página a quien lo necesita.
10. Las puteadas no se pueden apagar, así que no se puede jugar con chicos.

## Reglas que no se rompen

- Conservar la identidad: fileteado, Chango y Archivo, rojo, crema, azul y oro, humor porteño, línea 1010.
- Conservar los mapas, los cuatro ramales, los créditos y las licencias a la vista.
- Nada de marcas, personajes, canciones ni logos ajenos. Toda la música es original y sintetizada.
- Nada de rastreadores, cuentas ni datos que salgan del dispositivo.
- Lo que hoy funciona tiene que seguir funcionando: enlaces con `?calidad=`, tarjeta de X, controles actuales.
- Código y comentarios en castellano, con el estilo del repositorio.

## Qué hay que hacer

### 1. Gráficos, texturas y shaders

- **Clima**: despejado, lluvia y niebla. La lluvia tiene gotas en el aire, salpicaduras, asfalto mojado más oscuro y liso, charcos con ondas, gotas en el parabrisas y limpiaparabrisas.
- **Reflejos** de la escena en el asfalto mojado (plano espejado, a media resolución), con apagado para equipos flojos.
- **Hora del día**: día, atardecer y noche en todos los ramales, con sol, cielo, niebla, ventanas y faroles acordes.
- **Luz nocturna**: halos en los faroles, haz visible de los faros y brillo de los faroles sobre el piso mojado.
- **Vida**: hojas que se mueven con el viento, marcas de frenada, humo de escape y agua que levantan las ruedas.
- **Imagen final**: nitidez, grano leve, brillo ajustable y corrección de color por hora y clima.
- **Coches pintados**: varias libreas fileteadas para el colectivo.

### 2. Jugabilidad

- **Agarre**: con lluvia se frena menos y el coche patina si se dobla fuerte.
- **Puntos y racha**: paradas perfectas, cruces en verde, pasadas finitas y tramos suaves suman. Choques, rojos y paradas salteadas cortan la racha.
- **Parada perfecta**: depende de quedar bien ubicado y de haber frenado suave.
- **Modos**: Recorrido, Hora pico (más tránsito, menos tiempo y menos paciencia) y Paseo (sin reloj y sin que te bajen).
- **Objetivos** por viaje, tres estrellas por ramal y **desafío del día** igual para todos.

### 3. Entretenimiento y progreso

- Récords por ramal, estrellas, logros y libreas que se ganan jugando. Todo guardado en el dispositivo.
- Modo foto con cámara libre y descarga de la imagen.
- Boleto final con puntos, estrellas, objetivos y récord, listo para compartir.

### 4. Interfaz y aspecto

- Inicio rehecho: se ve entero en cualquier pantalla y permite elegir ramal, modo, hora y clima.
- Tablero sin superposiciones: próxima parada, semáforo que viene, velocidad, puntos, racha, bronca y mapa.
- Pausa con seguir, reiniciar, ajustes, foto y salir.
- Ayuda la primera vez, en el momento en que hace falta.

### 5. Audio

- Motor diésel con cambios, aire de los frenos, puertas, timbre, guiño, lluvia, limpiaparabrisas, ciudad de fondo, chirrido y golpes.
- Bocinas y golpes ubicados a izquierda o derecha.
- Radio con varias emisoras de música original.
- Volumen separado: general, motor, efectos, radio y voces.

### 6. Configuraciones

- Calidad baja, media, alta y ultra, más ajustes sueltos: resolución, sombras, reflejos, oclusión, resplandor, distancia y nitidez.
- Teclas reasignables, sensibilidad, tipo de control táctil y cámara.
- Todo se guarda y se puede volver a los valores de fábrica.

### 7. Accesibilidad

- Menús completos con teclado, foco visible, diálogos correctos y avisos para lector de pantalla.
- Texto más grande, alto contraste y colores de guía que no dependan de rojo y verde.
- Ayudas de manejo: volante asistido, acelerador automático y freno asistido. Con las tres se puede jugar con una mano.
- Velocidad del juego reducida, sin sacudones de cámara y respeto por `prefers-reduced-motion`.
- **Lenguaje familiar**: cambia todas las puteadas por frases aptas para chicos.
- Interfaz en castellano y en inglés.

### 8. Adaptabilidad

- Celular vertical y horizontal, tableta, escritorio y monitor ancho, respetando el notch.
- Teclado, táctil (volante, botones o inclinación, para diestros y zurdos) y joystick con vibración.

### 9. Optimización

- Interpolación para monitores de 120 y 144 Hz.
- Resolución dinámica que baja y vuelve a subir.
- Sombras lejanas actualizadas cada dos cuadros.
- Pausa al cambiar de pestaña.
- Con clima despejado, el costo por cuadro no puede subir más de 10 % frente a la versión actual en la misma calidad.

- **Procesador**: un jugador con una RTX 2080 y un i9 lo sintió trabado en las tres calidades. Eso apunta al procesador y no a la placa. Hay que bajar a la mitad las órdenes de dibujo, repartir el trabajo entre cuadros y preparar los sombreadores durante la carga.
- Medidor de rendimiento opcional y aviso si el navegador dibuja sin la placa de video.

### 9 bis. Animaciones

- **Gente**: mezcla entre poses, giros suaves, y caminata de la vereda al pasillo y al asiento, sin saltos.
- **Tránsito**: ruedas que giran y doblan, autos que cabecean al frenar y motos que se inclinan.
- **Colectivo**: puertas con aceleración y suspensión que se inclina al abrir.
- **Cámara**: recorrido de entrada que se corta al acelerar, y transiciones entre vistas.
- **Calle y menús**: palomas, boleto que se imprime, estrellas y puntos que suben. Todo se apaga con "Menos movimiento".

### 10. Disponibilidad

- Instalable como aplicación y jugable sin conexión después de la primera carga.
- Recuperación si se pierde el contexto gráfico, y mensajes de error claros con reintento.

## Cómo se trabaja

1. Recompilar sin cambios y confirmar que la cadena anda.
2. Medir la versión actual: cuadro, llamadas de dibujo y capturas de referencia.
3. Cambiar la lógica en Blood, compilar y probarla sin navegador.
4. Cambiar el dibujo, el audio y la interfaz por módulos.
5. Probar en un navegador real cada ramal, hora, clima, modo y tamaño de pantalla. Mirar las capturas, no suponer.
6. Corregir y repetir hasta cumplir la lista de abajo.

## Listo cuando

- [ ] Los cuatro ramales se completan con piloto automático en los tres modos y con lluvia.
- [ ] Cero errores en la consola durante la carga y el juego.
- [ ] Se ven bien día, atardecer, noche, lluvia y niebla.
- [ ] El inicio y el tablero no se cortan ni se pisan en 360×740, 740×360, 768×1024, 1280×720 y 1920×1080.
- [ ] Todos los ajustes cambian algo de verdad y sobreviven a recargar.
- [ ] Con lenguaje familiar no aparece ninguna mala palabra.
- [ ] Los menús se manejan enteros con teclado y se juega con joystick.
- [ ] Recarga y abre sin conexión.
- [ ] Ningún pasajero se mueve más de 30 cm entre dos pasos.
- [ ] El costo por cuadro con clima despejado queda dentro del 10 %.
- [ ] README actualizado y pruebas incluidas en el repositorio.
