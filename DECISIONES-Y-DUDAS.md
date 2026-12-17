# Decisiones tomadas y dudas para revisar

Me pediste que no frenara a preguntar. Estas son las decisiones que tomé solo y los temas que quedan para que los revises en la próxima iteración. Cada punto dice qué hice y qué habría que confirmar.

## Dudas a resolver (prioridad alta, antes del viernes)

1. **Permisos de App Catalog.** Para instalar el `.sppkg` en `circo.sharepoint.com/sites/CircoStudia` hace falta poder subirlo al App Catalog (de tenant o de sitio). Si no tenés permiso, hay que pedírselo hoy a quien administre el tenant.
   - Alternativa sin instalar: `npm start` + workbench hospedado. Solo te sirve a vos, porque los demás no pueden abrir tu localhost.

## Decisiones de producto

- **Dos modos**: *Supervivencia* (hasta el primer error, igual que el concurso) y *Partida de 20* (3 pts escrita, 1 pt con opciones, máximo 60). Fue de 20, bajó a 10 y en la v1.0.0.7 volvió a 20, porque con 10 preguntas el azar pesa demasiado en el ranking.
- **Se elige antes de responder**: "Escribir" (3 o 0 pts) o "Ver opciones" (1 o 0). Si escribís y le errás, no hay segunda oportunidad (lo elegiste vos).
- En **supervivencia**: **Decidido: supervivencia es siempre con opciones.** Después de girar la ruleta aparecen directo las 4 opciones (teclas 1–4).
- **Ranking de la home**: un registro por persona con su mejor resultado. Los intentos son ilimitados, y el mejor puntaje (o la mejor racha) se reescribe solo si se supera. Desempate: quien logró la marca primero. Muestra el top 10 y tu posición si quedaste más abajo.
- Al terminar, la pantalla de resultado avisa si fue **récord personal** o cuál sigue siendo tu mejor marca.
- **No hay botón "Abandonar"** (desde la v1.0.0.11). Para salir de una partida está la **flecha de volver**, arriba a la izquierda, en los dos modos. Pide confirmación ("¿Querés volver al inicio? Vas a perder el progreso…") y la partida no se guarda en el ranking.
- **Preguntas no vistas primero**: se recuerdan por navegador (localStorage). Cuando viste casi todo el banco, se reinicia.
- La **ruleta** gira en ~3,2 s (la de ruleta-estudio tarda 5,2 s) para que la partida no se haga eterna. Con *reduced motion* gira en 0,7 s.
- Atajos: Enter/espacio gira la ruleta, **E** = escribir, **O** = opciones, **1–4** elige opción, Enter responde y pasa a la siguiente.

## Armado de equipo: eliminado

- La primera versión tenía una pantalla **"Armar mi equipo"** que recomendaba 3 representantes + comodín por equipo. **La saqué a pedido tuyo**: el equipo se arma mirando el top del ranking. La app queda informativa.
- **v1.0.0.5: también se sacó el equipo de la app.** Ya no se pregunta ni se muestra en el ranking: el armado de equipos se hace por fuera. La columna `Equipo` que quedó en la lista `TriviaRanking` ya existente no se usa (se puede borrar). En instalaciones nuevas no se crea.

## Decisiones técnicas

- **SPFx 1.24.2** (la última), React 18, Heft, PnPjs v4.
- **Lista `TriviaRanking`** (desde la v1.0.0.3): **una fila por persona** con `MejorPuntaje`, `MejorRacha`, intentos y fechas. Reemplaza a `TriviaIntentos` (una fila por partida). Esa lista vieja quedó sin uso: **la podés borrar del sitio**. La crea el propio web part (PnPjs) la primera vez que lo abre alguien con permiso para crear listas. El paquete no la provisiona: en la v1.0.0.0 eso impedía que el web part apareciera en el cuadro de herramientas. Además `skipFeatureDeployment: true`.
- Puede pasar que una misma persona termine dos partidas en el mismo segundo y una pise a la otra. Para el uso real es despreciable.
- **Banco de preguntas** en `content/*.json` (fuente de verdad). Un script lo valida y genera `src/content/banco.generado.ts`, que es lo que se empaqueta. El archivo generado se versiona para que el build no dependa del paso previo.
- **Tests del dominio con vitest** en `tests/`, fuera del pipeline de heft/jest de SPFx, para no mezclar toolchains.
- `supportedHosts`: solo SharePoint (web part y página completa). Saqué Teams para no complicar el deploy.
- No hay **seguridad anti-trampa**: cualquiera con permiso de agregar en la lista podría cargar un puntaje a mano, y en el navegador se puede espiar la respuesta. Para un juego interno me pareció razonable.

## Contenido

- **480 preguntas originales** (60 por categoría), redactadas por Claude con una pasada de verificación de hechos. Se descartaron los datos que cambian con el tiempo (campeones vigentes, récords, cargos actuales) y los discutidos (capital de Bolivia, etc.).
- Reemplacé 11 preguntas que repetían el mismo hecho en dos categorías (Rayuela, Cien años de soledad, Leloir, Borges, Martín Fierro, Mafalda, Gardel, Sabato, Mistral, Taj Mahal, Armstrong).
- Los años nunca tienen un distractor a un dígito de distancia, y los números se corrigen de forma exacta.
- **Duda**: conviene que alguien humano revise el banco, sobre todo Deportes y Entretenimiento. Si encontrás errores, se corrigen en `content/preguntas/*.json`.
- **Idea**: agregar categorías específicas si sabés qué temas suele usar el organizador.

## Para después del viernes (ideas)

- Modo "fiesta": un presentador proyecta las preguntas y los jugadores responden en vivo.
- Estadísticas personales (categorías flojas, evolución).

## Verificación hecha

- `npm run build` pasa: valida el contenido, corre los 30 tests (vitest), hace el build de producción con heft y genera `sharepoint/solution/preguntas-cultura-general.sppkg`.
- Tests de la UI en jsdom: una partida completa de supervivencia y otra de 20 con opciones, guardado y ranking.
- Test del banco real: las 480 preguntas aceptan todas sus variantes y rechazan sus 3 distractores con el corrector.
- **No probado todavía en SharePoint real** (no tengo acceso al tenant). Hay que verificar en el sitio: que se instale el paquete, que se cree la lista y que se lea y escriba en ella.
- Desactivé la regla de lint `@rushstack/no-new-null` (estilo: el código usa `null` para "sin valor").
- SPFx 1.24 ya no tiene workbench local: para probar en desarrollo se usa el hospedado del sitio.

## Limpieza visual de la página

- Agregué `src/core/ui/css/fix.css` y `formatWorkbench.css`, copiados tal cual de Objetivos-VP. Ocultan el encabezado del sitio, la navegación, la barra de comandos, los comentarios y los márgenes, para que la trivia se vea como una app.
- **Diferencia con Objetivos-VP:** acá se cargan **solo en modo lectura**. `fix.css` oculta la barra de edición y el botón "Editar", y la trivia está en la home del sitio (`CollabHome.aspx`). Si se cargara siempre, no podrías volver a editar ni publicar la página.
- **Para editar la página:** abrila con `?Mode=Edit` al final de la URL (por ejemplo, `.../SitePages/CollabHome.aspx?Mode=Edit`).
- La limpieza aplica a **toda la página** donde está el web part. Como es la home del sitio, quien entre a CircoStudia va a ver solo la trivia. Si no querés eso, conviene una página aparte (por ejemplo, `Trivia.aspx`).

## Rediseño visual (v1.0.0.4)

- La interfaz sale del diseño de Claude Design guardado en `design/CircoFest 2026 trivia app interface.html`, que es un HTML empaquetado. El CSS pasó tal cual a `Trivia.module.scss`, salvo las clases de la hoja de presentación: rótulos de pantalla, paleta y marcos de teléfono.
- Regla 80/20: fondo blanco y grises. El verde `#A8CF45` y su escala de tonos (50 a 900) solo aparecen en acciones, estados activos, progreso y destacados.
- Los emojis se reemplazaron por íconos SVG lineales (`Iconos.tsx`). Cada categoría tiene su ícono, mapeado por id.
- La ruleta usa 4 tonos de verde alternados, así dos porciones vecinas nunca coinciden. Los colores de `content/categorias.json` ya no se usan en la UI (quedan en el contenido por si se vuelven a querer).
- Las categorías agotadas se ven grises y rayadas. La leyenda "Disponible / Agotada" aparece solo cuando hay alguna agotada.
- La adaptación a mobile usa container queries: responde al ancho de la columna del web part, no al de la ventana. En pantallas angostas se oculta la columna "Intentos".
- La pantalla "Elegir equipo" se eliminó en la v1.0.0.5.

## Escribir → ver opciones (v1.0.0.5)

- En la partida de 20, después de elegir "Escribir respuesta" aparece el botón "Mejor ver opciones · +1 pt" para pasar a las 4 opciones.
- El camino inverso (de opciones a escribir) **no** existe: después de ver las opciones, escribir por 3 pts sería trampa.

## Todas las preguntas de dificultad media (v1.0.0.6)

- Pedido: todas las preguntas con 2 estrellas. Había 190 de nivel 1 y 95 de nivel 3. **No les cambié solo la etiqueta**: las reemplacé por preguntas nuevas de dificultad media, con el mismo id y la misma categoría. Las 195 que ya eran medias quedaron igual.
- Criterio de "media": un adulto informado la acierta más o menos la mitad de las veces. Sin datos escolares obvios (Colón 1492, la capital de Francia) ni trivia de especialista. Sin datos que puedan cambiar antes de diciembre de 2026 (cargos actuales, récords vigentes, cantidad de títulos de jugadores en actividad).
- `scripts/content-check.mjs` ahora **rechaza cualquier pregunta que no sea de dificultad 2**.
- Verificado: no hay preguntas duplicadas. Todas las variantes aceptadas pasan el corrector y ningún distractor pasa. Algunas respuestas se repiten entre categorías (Suecia, Francia, 2007…), pero preguntan cosas distintas.
- Al cambiar el banco, las preguntas "ya vistas" guardadas en el navegador quedan con ids que ahora apuntan a otras preguntas. No pasa nada grave: solo afecta qué preguntas se priorizan como no vistas.

## Partida de 20 (v1.0.0.7)

- Con 10 preguntas, alguien que sabe el 75% le gana a alguien que sabe el 60% solo el 77% de las veces. Con 20, el 85%. Pasar a 25 suma poco (87%) y alarga la partida.
- **Mejores puntajes viejos:** los registros de partidas de 10 (máximo 30) no son comparables con los de 20 (máximo 60). Si hay puntajes de prueba en `TriviaRanking`, conviene borrar esas filas, o poner `MejorPuntaje` e `IntentosPartida` en 0.
- Sigue abierto: el ranking toma el mejor resultado de intentos ilimitados, lo que premia a quien juega más veces. Alternativa propuesta: porcentaje de aciertos acumulado, con un mínimo de respuestas.

## Botón "Reiniciar ranking" (v1.0.0.8)

- Solo lo ven los usuarios cargados en **Administradores del ranking**, en el panel de propiedades del web part. Son emails separados por coma; vacío significa que no lo ve nadie.
- **Por qué no está el email en el código:** el repositorio de GitHub es público. El email queda guardado en la configuración de la página de SharePoint, no en GitHub.
- Opciones: reiniciar el Top 20 preguntas, el Top supervivencia o todo. Cuando una fila queda sin datos de ningún modo, se borra.
- El botón está oculto en la interfaz, pero lo que habilita de verdad el reinicio son los permisos de la lista. Hay que poder editar y borrar todas las filas de `TriviaRanking`, y eso lo tiene el propietario del sitio.

## Banco nuevo de 162 preguntas (v1.0.0.9)

- Pedido: usar **únicamente** las preguntas de `data/banco_cultura_general_opciones.json`, con sus categorías tal cual: Deportes, Entretenimiento, Historia, Geografía, Ciencia y tecnología, Actualidad. Se borraron las 480 preguntas anteriores y sus 8 categorías.
- `scripts/importar-banco.mjs` convierte ese archivo al formato de `content/`. Si cambiás el banco, volvé a correrlo.
- **Correcciones mínimas que hice sobre el original** (todas están en `AJUSTES`, dentro del script):
  - La respuesta correcta venía siempre con punto final y casi todos los distractores sin punto, así que con opciones se notaba cuál era la correcta. Les saqué el punto final a todas las opciones.
  - **Preguntas con dos opciones correctas**: CG-004 ("24 títulos"), CG-035 ("23 provincias, además de CABA"), CG-050 ("Sputnik 1, lanzado…"), CG-121 ("Au (oro)"), CG-137 ("El Acuerdo de París"), CG-148 ("Energía eólica") y CG-149 ("Energía solar"). Reemplacé el distractor repetido por uno incorrecto del mismo tipo.
  - CG-004: la respuesta decía "(hasta 2024)" y se distinguía de las otras opciones. Pasé esa aclaración a la pregunta.
  - CG-121: los distractores tenían el nombre del elemento entre paréntesis ("Cu (cobre)"), lo que ayudaba a descartarlos. Quedaron solo los símbolos.
  - CG-134: el distractor "La fase La Niña" pasó a ser "La Niña". Si no, quien escribía "La Niña" sumaba como correcta.
- **Preguntas repetidas**: el banco trae 42 pares con el mismo hecho (CG-001 y CG-061, CG-021 y CG-097…), 12 de ellos con el texto idéntico. En la v1.0.0.9 se cargaban todas, pero dos del mismo hecho no salían en la misma partida. **En la v1.0.0.10, a pedido tuyo, se descartó una de cada par**: quedan 120. De cada par quedó la de mejores distractores o texto más preciso. La lista, con la que se conserva de cada par, está en `REPETIDAS` dentro del script.
  - Quedan por categoría: Deportes 15, Entretenimiento 30, Historia 12, Geografía 12, Ciencia y tecnología 12, Actualidad 39. La ruleta elige categorías al azar, así que en una partida de 20 una categoría chica se puede agotar: aparece gris y se sigue con las demás. Si querés equilibrar, habría que sumar preguntas a Historia, Geografía y Ciencia y tecnología.
  - Algunas respuestas se repiten con preguntas distintas (Michael Jackson: el Rey del Pop y *Thriller*; Soda Stereo: integrantes y *Canción animal*). Las dejé.
- **Modo "Escribir"**: armé a mano las variantes aceptadas (por ejemplo "Messi", "Fangio", "5", "FMI", "EEUU"). Hay 10 preguntas de Actualidad que son definiciones largas (inflación, economía circular, biodiversidad, huella de carbono…) y no se pueden escribir. Las marqué `soloOpciones`: **salen solo en supervivencia**, que siempre es con opciones. En la partida de 20 quedan 110.
- **Dificultad**: en la v1.0.0.9, "básica" pasaba a 1 estrella e "intermedia" a 2. **Desde la v1.0.0.11 todas son de dificultad media y no se muestran estrellas** (ver abajo).
- El campo `explicacion` del banco no se muestra: casi siempre repite la respuesta ("La respuesta correcta es: X"). El campo `vigencia` tampoco.
- Duda de contenido: CG-143 (inflación) tiene la definición como respuesta y términos sueltos como distractores ("Recesión", "Devaluación"). Con opciones es muy fácil. La dejé como venía.
- La ruleta ahora tiene 6 porciones. "Ciencia y tecnología" entra en la porción con el tamaño de letra actual. **No lo vi renderizado en SharePoint.**
- Las preguntas "ya vistas" que guardó el navegador tienen ids viejos. No pasa nada: simplemente no coinciden con las nuevas.

## Detalle por categoría en el top (v1.0.0.11)

- Al tocar el nombre de una persona en cualquiera de los dos tops se abre un popup. Muestra su mejor marca, la cantidad de partidas y un **gráfico de barras con el porcentaje de aciertos en cada categoría** (por ejemplo "75% · 3/4"). Se cierra con Esc, con la cruz o haciendo clic afuera.
- **Decisión: el porcentaje suma todas las partidas de ese modo, no solo la de la mejor marca.** En supervivencia la mejor partida termina con un error y tiene pocas preguntas, así que mostraría casi siempre 100% o 0%. El top de supervivencia muestra lo jugado en supervivencia y el de 20 preguntas, lo jugado en partidas de 20.
- Se guarda en dos columnas nuevas de `TriviaRanking`: `CategoriasPartida` y `CategoriasSupervivencia`, de texto con JSON.
- **Importante para la lista que ya existe:** las columnas las agrega el web part la primera vez que lo abre **alguien con permiso para crear columnas (propietario)**. Hasta que eso pase, el ranking funciona igual pero no guarda el detalle. **Después de instalar el paquete, abrí la página vos primero.**
- Las partidas jugadas antes de esta versión no tienen detalle. En el popup aparece "Todavía no hay datos por categoría" hasta que esa persona juegue de nuevo en ese modo.
- Reiniciar un top también borra el detalle por categoría de ese modo.
- Las barras usan un solo tono (el verde de Circo), porque es una sola serie. Cada barra lleva el porcentaje y el "bien/total" escritos al lado, para que no dependa del color. Las categorías sin preguntas respondidas dicen "Sin datos".
- El popup se monta en `document.body`: la raíz de la app usa container queries, y eso deja a un `position: fixed` encerrado dentro del web part. **No lo vi renderizado en SharePoint real**: conviene verificar que tape bien la barra superior del sitio.

## Flecha de volver en lugar de "Abandonar" (v1.0.0.11)

- Pedido: sacar el botón "Abandonar" y dejar solo una flecha de volver, arriba a la izquierda, en los dos modos, con un popup de confirmación.
- El popup dice "¿Querés volver al inicio? Vas a perder el progreso de esta partida. No se guarda en el ranking.". Tiene dos botones: **Seguir jugando** (con el foco, para que un Enter de más no te saque) y **Volver y perder el progreso**. Esc o un clic afuera equivalen a seguir jugando.
- Mientras el popup está abierto, los atajos del juego (Enter, E, O, 1 a 4) no hacen nada.
- Se llegó a probar que "Abandonar" guardara lo respondido hasta ese momento, pero lo descartaste: una partida a medias no se guarda.
- El popup de volver y el del detalle por categoría usan el mismo componente (`Modal.tsx`).

## Más preguntas, todas de dificultad media (v1.0.0.11)

- Pedido: más preguntas en todas las categorías, **todas de dificultad media** ("no pongas preguntas básicas"). Como todas tienen la misma dificultad, **se sacaron las estrellas** de la pantalla de la pregunta.
- **160 preguntas nuevas** en `data/preguntas_adicionales.json` (ids `CGX-001` a `CGX-160`), escritas por Claude con el criterio de la v1.0.0.6: un adulto informado las acierta más o menos la mitad de las veces, sin datos escolares obvios ni trivia de especialista. Una primera tanda traía 76 demasiado fáciles (por ejemplo, cuántos jugadores tiene un equipo de fútbol) y se reemplazaron antes de publicar.
- **Las 25 preguntas "básica" del banco original quedan afuera** (Marte, el planeta rojo; Darth Vader; Italia con forma de bota…). El importador descarta todo lo que el archivo original marca como "básica". Las reemplazan 25 nuevas de dificultad media en las mismas categorías, así que los tamaños de las categorías no cambiaron. **Duda**: si alguna de esas 25 te parece de dificultad media (por ejemplo, los 24 Grand Slam de Djokovic o *La historia oficial*), cambiale la dificultad a "intermedia" en el archivo original y volvé a importar.
- Banco final: **255 preguntas**: Deportes 40, Entretenimiento 41, Historia 41, Geografía 41, Ciencia y tecnología 41, Actualidad 51.
- Se evitaron datos que pueden cambiar (campeones vigentes, récords, cargos actuales). Las de Actualidad son hechos ya ocurridos entre 2017 y febrero de 2026: el papa León XIV, Suecia en la OTAN, los Juegos Olímpicos de invierno de 2026, etc. **Conviene que alguien revise las nuevas**, sobre todo las de Actualidad.
- `content-check` vuelve a rechazar cualquier pregunta que no sea de dificultad media.
- El test del corrector detectó un caso: en el grupo sanguíneo, el distractor "A negativo" hacía que "0 negativo" escrito no contara como correcto, porque el corrector toma la "A" como artículo en inglés. Se cambió por "B negativo".

## Textos de las tarjetas de inicio (v1.0.0.11)

- Supervivencia: "¿Cuántas seguidas aguantás?" va en un renglón aparte.
- Partida de 20: se sacó "Máximo 60." del texto de la tarjeta. El máximo sigue apareciendo en el top y en el resultado.

## Banco ampliado a 596 preguntas (v1.0.0.12)

- Pedido: "muchas más" preguntas en todas las categorías, para que sea difícil que se repitan. La dificultad se mantiene: media.
- Se agregaron **341 preguntas** (`CGX-161` a `CGX-501` en `data/preguntas_adicionales.json`). Las escribieron seis agentes de Claude en paralelo, uno por categoría. Cada uno leyó el banco existente para no repetir datos y probó sus preguntas con un script que imita al corrector. Después se revisaron a mano.
- **Descartadas en la revisión:** 3 demasiado fáciles (quién escribió *El principito*, *El señor de los anillos* y *1984*); la capital de Australia, la de Canadá y con cuántos países limita la Argentina, porque el banco original las marcaba como básicas o ya se habían descartado por fáciles; y 3 que se pisaban entre categorías (Vucetich, el ARSAT-1 y los hermanos Wright).
- Se corrigieron los distractores de los símbolos del sodio y de la plata, porque incluían símbolos que no existen ("So", "Sd", "Pl").
- Banco final: **596 preguntas**: Deportes 100, Entretenimiento 98, Historia 101, Geografía 98, Ciencia y tecnología 98, Actualidad 101. En la partida de 20 entran 586 (las 10 definiciones largas son solo para supervivencia).
- A 5 segundos por pregunta, verlas todas lleva unos 50 minutos (unos 80 si se cuenta la ruleta).
- **Para revisar** (los agentes marcaron dudas de redacción, no de datos):
  - El mar Caspio como "el lago más grande del mundo".
  - "Chaltén", el nombre tehuelche del Fitz Roy, que es lo más difícil del grupo.
  - Gran Cañón: "Colorado" es un distractor tramposo a propósito.
  - Laprida como presidente del Congreso de Tucumán el 9 de julio de 1816.
  - Luis Agote: se lo menciona por el método con citrato, sin decir que fue el primero.
  - En Deportes, Merckx tiene como distractores a otros ganadores de cinco Tours. Lo distinguen "belga" y "el Caníbal".

