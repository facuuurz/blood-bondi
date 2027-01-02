# Bondi 3.0, parte 2 de 7: el chofer

Leé primero `0-reglas-y-recursos.md`.

## Objetivo

Que el conductor sea un colectivero gordo y se vea real de cerca: cuerpo, cara, piel, pelo, ojos, ropa y manos. Hoy parece un pasajero más.

## Estado actual (verificalo)

- Es la persona 5 de `web/datos/gente.json` ("senor", Male_Adult_14 de Rocketbox), dibujada con las instancias de `web/gente.js`. `cuadro.blood` la agrega primera, con id 190, y solo cuando la cámara no es la cabina.
- Tiene unos 2.700 triángulos, contextura media y un atlas de color de 1024 para todo el cuerpo.
- Su material es MeshStandardMaterial con rugosidad fija de 0,85, sin normal map ni brillo.
- Se ilumina como si estuviera en la calle, porque `armarGente` no pasa `dentro` a `vestir()`. Se ven franjas duras de sombra en la cara y el brazo.
- Usa el clip "sentado": las manos quedan en las piernas y el volante gira solo.

## Recursos para esta parte

- https://github.com/microsoft/Microsoft-Rocketbox (MIT): color, normal y specular de 2048 para cabeza y cuerpo. El FBX "facial" trae gestos. Las animaciones `m_sit_chair` están en `Assets/Animations`
- https://github.com/makehumancommunity/mpfb2: referencia de proporciones o plan B. Comprobá la licencia de cada parte que exportes
- https://ambientcg.com (CC0): telas y cueros
- Las dos guías de piel del archivo 0
- CCDIKSolver de three.js o https://github.com/upf-gti/ik-threejs (MIT): brazos
- https://github.com/ahujasid/blender-mcp y https://github.com/RobLe3/cc-blender-skill: preparación en Blender

No uses fotos de personas reales ni modelos sacados de otros juegos.

## Tareas

Antes de empezar sacá las tomas del chofer actual, en alta, de día y de noche, con cámara y semilla fijas: frente por el parabrisas, cara a un metro, costado, manos y tercera persona.

### CH-01. Elegir el personaje

Compará Male_Adult_14 con Male_Adult_08, que ya trae camisa celeste y pantalón oscuro. Están en `Assets/Avatars/Adults` de Rocketbox. Mostrame los dos con sus mapas completos, la misma luz y una primera prueba de cuerpo gordo. Esperá mi elección y mientras tanto seguí con la parte 3.

### CH-02. Modelo propio

Sacá al chofer de las instancias y cargalo como GLB con esqueleto, animado en el momento. Usá la malla de mayor detalle, con cabeza, cuerpo, ojos y pelo en materiales separados. Ocultá la instancia con id 190 desde `web/gente.js` cuando el nuevo esté listo, así no hace falta recompilar Blood. Si falla la carga, queda el actual.

### CH-03. Cuerpo gordo

- Un hombre gordo de verdad, de unos 50 años y unos 120 kg, reconocible desde la vereda y en tercera persona. Natural, sin caricatura.
- Panza grande que cae un poco sobre el cinturón al estar sentado, pecho y espalda anchos, rollos a los costados, brazos y muslos gruesos.
- La cara acompaña: cachetes llenos, papada, cuello corto y ancho. Manos y dedos más gruesos. Nada de cabeza flaca sobre un cuerpo gordo.
- Modelalo en Blender sobre la malla, sin escalar el personaje ni los huesos. Sumá triángulos donde la panza y la papada lo necesiten.
- Corregí los pesos del esqueleto, las UV estiradas y los normal maps, para que la trama y los poros no queden deformados.
- La malla liviana de lejos mantiene la misma silueta.

### CH-04. Texturas y materiales

- Recuperá color, normal y specular originales de 2048. Convertí el specular en rugosidad, revisá la orientación del normal map y comprimí sin perder detalle en la cara.
- Piel: poros finos en una textura repetida, brillo distinto en frente, nariz y labios, tono rojizo suave en cachetes, orejas, nariz y bordes de sombra. Un poco de transpiración en la frente. Aproximación liviana en el shader, sin una pasada extra. Nada de piel plástica ni anaranjada.
- Ojos con córnea brillante y reflejo. Pelo sin bordes recortados. Barba de un día.
- Uniforme: camisa celeste, pantalón oscuro, tarjeta con nombre inventado y reloj. La camisa le queda justa, con botones tirantes en la panza, arrugas que salen de ahí y de las axilas, y el cinturón medio tapado. Tela con trama visible de cerca, costuras y algo de desgaste.

### CH-05. Luz

Aplicale la iluminación de interior de la cabina. Corregí las franjas de sombra sin aclarar todo el interior. De noche lo iluminan el tablero y los faros que cruzan.

### CH-06. Pose y manos

- Sentado contra el respaldo, hundiendo un poco el asiento, con las piernas algo abiertas para dar lugar a la panza. El cuerpo no atraviesa asiento, panel ni volante. Si la panza toca el volante, corré al chofer hacia atrás o ajustá la pose, no lo adelgaces.
- Las dos manos agarran el volante: hasta unos 90 grados lo siguen y después cambian de posición, con los brazos por afuera de la panza. La derecha baja a la palanca en los cambios.
- Parpadeo, respiración visible en la panza, leve rebote en pozos y frenadas, mirada al espejo y a los lados en los cruces, y susto al chocar.

### CH-07. Cabina

En primera persona mostrá brazos y manos sobre el volante, y la panza al mirar hacia abajo, sin la cabeza. No pueden tapar el velocímetro, la bronca ni los avisos. Sumá un ajuste para apagarlos.

## Calidades

- Baja: un atlas de 1024 con color y normal, malla reducida, sin shader de piel ni rebote.
- Media: mapas de 1024 para cabeza y cuerpo.
- Alta y ultra: mapas de 2048 y shader de piel completo.
- Lejos de la cámara, la malla liviana.
- Cargá solo los mapas de la calidad elegida. Hasta 4 MB extra en alta y 1 MB en baja, como orientación.

## Terminado cuando

- Se nota que es gordo de frente, de costado y en tercera persona, y la cara coincide con el cuerpo.
- Resiste un primer plano de cara, panza y manos, de día, de noche y con lluvia, sin texturas estiradas.
- Las manos no se despegan ni atraviesan el volante o la panza en un giro completo a cada lado, revisado en video.
- Hay antes y después con la misma cámara, comparados con fotos de colectiveros enlazadas y sin subirlas.
- No hay chistes ni frases sobre su peso.
- El manejo, las reglas y el resto de la gente quedaron igual.
