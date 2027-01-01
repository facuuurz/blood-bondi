# Prompt: Bondi 2.1, la calle viva

## Rol y punto de partida

Seguís siendo el equipo completo de Bondi. La versión 2.0 está en la rama `bondi-2.0`. El dueño del juego la probó y mandó capturas con errores y pedidos. Esta versión corrige **todo** lo que marcó y llena la ciudad de vida. Siguen valiendo las reglas de `PROMPT-V2.md`: identidad porteña, sin marcas ajenas, sin dependencias en tiempo de ejecución, sin perder rendimiento.

## Parte A. Errores, con su causa ya encontrada

| Qué se ve | Causa | Arreglo |
|---|---|---|
| Los semáforos no sirven para saber si cruzar | Los 546 miran hacia donde vas, no hacia vos, y hay uno solo al lado de la trompa | Girarlos, poner uno antes y **otro enfrente, del otro lado del cruce**, con luces grandes y brillantes. Cartel en pantalla que diga Frená o Cruzá con los segundos |
| Sendas peatonales encimadas | Calles distintas dibujan su senda en el mismo lugar | Una sola por cruce, sin superponerse |
| Una manzana con una sola pared | Más de 500 lotes tienen solo la tapia del frente | Levantar edificios en esos lotes, con frente, medianera y techo |
| La parada está metida en el edificio | La vereda mide menos que el refugio | Mover la parada a donde entre, o usar poste simple. La gente espera siempre en la vereda y se ve |
| Tachos, contenedores y kioscos en medio de la calle | El mobiliario se reparte sin mirar si cae en la calzada | Validar cada objeto contra la vereda, la calzada, los edificios y los cruces |
| Se atraviesan los tachos | El mobiliario no tiene choque | Los livianos vuelan, los pesados frenan al colectivo |
| Aparecen autos de la nada | Nacen a la vista | Que nazcan y desaparezcan solo fuera de la vista |
| Autos que se quedan trabados, entre sí o solos | Cada uno le cede el paso al otro para siempre, y los chocados tapan el carril | Prioridades claras en el cruce, no entrar si no hay lugar para salir, y destrabar solo. Medir cuántos quedan frenados sin motivo |
| El espejo se ve cabeza abajo | La imagen se dibuja dada vuelta | Darla vuelta |
| La cámara de arriba es fea | Árboles y techos la tapan | Sacarla |
| La imagen se ve pixelada | La resolución automática baja a la mitad aunque no sirva de nada | Bajar solo si ayuda, y con un piso más alto |

## Parte B. Voces y sonido

- Voces con acento **rioplatense**, de mujeres y de hombres, con varias voces distintas. Nada de la voz robótica del navegador.
- Las frases se graban con una voz neuronal argentina y se guardan como audio. Tienen que poder reemplazarse por grabaciones de personas: un archivo por frase.
- La voz coincide con el personaje que habla: mujer, hombre o persona mayor.
- **Bocina** nueva de colectivo, de aire, que suena mientras se mantiene apretada. La gente y los autos reaccionan.
- **Timbre** de bajada de verdad cuando alguien quiere bajar.
- Sonidos para cada evento: martillo neumático, bombos de la marcha, sirena, fiesta, bar.

## Parte C. Cosas que pasan en la calle

Aparecen de vez en cuando, **no siempre**, en lugares distintos en cada viaje.

- Arreglo de la calle, asfaltado y arreglo de caños con la zanja abierta, con vallas, conos, montículos y obreros.
- Marcha o protesta con gente, carteles y bombos.
- Choques: auto con auto, moto con auto, con curiosos y balizas.
- Pelea callejera, con gente mirando. Sin sangre ni armas.
- Algunos cortan un carril y otros cortan la calle. Si cortan la calle, el recorrido **se desvía** por calles reales, se avisa y se dibuja en el mapa. Las paradas que quedan en el tramo cortado se saltean sin castigo.
- El tránsito respeta el corte.
- Los pasajeros y los peatones **comentan** lo que ven: la obra, la marcha, el choque, la pelea, la fiesta, la lluvia, la bocina.

## Parte D. Arriba del colectivo

- Algunos pasajeros suben **sin pagar**. El chofer decide: lo deja pasar o lo baja. Cada decisión tiene consecuencias y comentarios.
- Vendedores ambulantes que suben, ofrecen turrones, caramelos, alfajores o medias, hacen su discurso caminando por el pasillo y se bajan más adelante.

## Parte E. La ciudad

- **Fachadas** nuevas y limpias, como las de Buenos Aires: símil piedra francés, racionalistas, departamentos con balcones, ladrillo a la vista, casas chorizo, torres y comercios. Menos mugre, más color, ventanas que reflejan el cielo.
- **Bares** con mesas en la vereda, sombrillas y gente sentada comiendo y tomando.
- **Boliches** con fiesta de noche: luces de colores, música que se escucha al pasar y gente bailando y haciendo fila.

## Parte F. Menú

- El inicio muestra **solo los recorridos**.
- Al elegir uno se abre su pantalla, con el **mapa de la ruta** y sus paradas, y ahí se eligen modo, hora y clima.
- Recién entonces, **Empezar recorrido**.

## Listo cuando

- [ ] Cero objetos en la calzada que no sean parte de un evento, medido en los dos mapas.
- [ ] Todas las paradas con refugio o poste fuera de los edificios, medido.
- [ ] Todo cruce con semáforo del recorrido tiene una luz visible de frente desde la línea de frenado.
- [ ] Ninguna senda se superpone con otra.
- [ ] Ningún auto nace a la vista a menos de 150 m.
- [ ] Ningún auto pasa más de 15 segundos frenado sin semáforo, fila o evento que lo explique.
- [ ] Los cuatro ramales se completan en todos los modos, con eventos y con desvíos.
- [ ] Cada frase tiene audio en voz de mujer y de hombre, y el lenguaje familiar sigue limpio.
- [ ] El costo por cuadro no supera el de la 2.0 en más de 10 %.
- [ ] Cero errores en la consola.
