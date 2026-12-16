# Decisiones tomadas y dudas para revisar

Me pediste que no frenara a preguntar. Estas son las decisiones que tomé solo y los temas que quedan para que los revises en la próxima iteración. Cada punto dice qué hice y qué habría que confirmar.

## Dudas a resolver (prioridad alta, antes del viernes)

1. **Permisos de App Catalog.** Para instalar el `.sppkg` en `circo.sharepoint.com/sites/CircoStudia` hace falta poder subirlo al App Catalog (de tenant o de sitio). Si no tenés permiso, hay que pedírselo hoy a quien administre el tenant.
   - Alternativa sin instalar: `npm start` + workbench hospedado. Solo te sirve a vos, porque los demás no pueden abrir tu localhost.
2. **Lista de equipos/clientes.** Cada jugador escribe su equipo la primera vez, con sugerencias de los ya cargados. Si alguien lo escribe distinto ("Cliente X" vs "ClienteX"), se arman dos equipos. Mayúsculas y minúsculas sí se unifican.
   - ¿Preferís una lista fija de equipos (una columna Choice o una lista aparte)? Si me pasás los nombres, la cargo.

## Decisiones de producto

- **Dos modos**: *Supervivencia* (hasta el primer error, igual que el concurso) y *Partida de 10* (3 pts escrita, 1 pt con opciones, máximo 30). Empezó siendo de 20 y la bajaste a 10. Las partidas viejas de 20 quedan fuera del ranking para que los puntajes sean comparables. En la lista se siguen guardando con `Modo = Partida20` (nombre histórico) para no romper la columna.
- **Se elige antes de responder**: "Escribir" (3 o 0 pts) o "Ver opciones" (1 o 0). Si escribís y le errás, no hay segunda oportunidad (lo elegiste vos).
- En **supervivencia** también se pueden pedir opciones. Una respuesta correcta con opciones suma a la racha. ¿Querés que en supervivencia solo valgan las escritas, como en la fiesta?
- **Ranking de la home**: mejor resultado por persona (no por intento). Desempate: mejor puntaje → más aciertos escritos → quien lo logró primero. Muestra el top 10 y tu posición si quedaste más abajo.
- **"Abandonar" una partida no la guarda**, para que no ensucie el ranking. ¿Querés que en supervivencia cuente como caída?
- **Preguntas no vistas primero**: se recuerdan por navegador (localStorage). Cuando viste casi todo el banco, se reinicia.
- La **ruleta** gira en ~3,2 s (la de ruleta-estudio tarda 5,2 s) para que la partida no se haga eterna. Con *reduced motion* gira en 0,7 s.
- Atajos: Enter/espacio gira la ruleta, **E** = escribir, **O** = opciones, **1–4** elige opción, Enter responde y pasa a la siguiente.

## Armado de equipo: eliminado

- La primera versión tenía una pantalla **"Armar mi equipo"** que recomendaba 3 representantes + comodín por equipo. **La saqué a pedido tuyo**: el equipo se arma mirando el top del ranking. La app queda informativa.
- Cada jugador sigue eligiendo su equipo/cliente, que se muestra al lado de su nombre en los rankings.

## Decisiones técnicas

- **SPFx 1.24.2** (la última), React 18, Heft, PnPjs v4.
- **Lista `TriviaIntentos`**: en la v1.0.0.0 la creaba el paquete al instalarse (feature framework), pero el web part no aparecía en el cuadro de herramientas. El registro del web part viaja en la misma feature que la lista, así que si falla la creación de la lista no se registra el web part. **Desde la v1.0.0.1** el paquete no trae la lista: la crea el propio web part (PnPjs) la primera vez que lo abre alguien con permiso para crear listas (el propietario del sitio). Además `skipFeatureDeployment: true`, para que se pueda poner a disposición de todos los sitios sin el paso "Agregar una aplicación".
- El **detalle de cada partida** se guarda como JSON en una columna de texto multilínea (de ahí salen las estadísticas por categoría). Para cientos de partidas alcanza. Se leen las últimas 5000 en una sola consulta (el umbral de vista de SharePoint), que alcanza de sobra para el concurso.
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
- Lista fija de equipos con colores.

## Verificación hecha

- `npm run build` pasa: valida el contenido, corre los 24 tests (vitest), hace el build de producción con heft y genera `sharepoint/solution/preguntas-cultura-general.sppkg`.
- Tests de la UI en jsdom: una partida completa de supervivencia y otra de 10 con opciones, guardado y ranking.
- Test del banco real: las 480 preguntas aceptan todas sus variantes y rechazan sus 3 distractores con el corrector.
- **No probado todavía en SharePoint real** (no tengo acceso al tenant). Hay que verificar en el sitio: que se instale el paquete, que se cree la lista y que se lea y escriba en ella.
- Desactivé la regla de lint `@rushstack/no-new-null` (estilo: el código usa `null` para "sin valor").
- SPFx 1.24 ya no tiene workbench local: para probar en desarrollo se usa el hospedado del sitio.

## Limpieza visual de la página

- Agregué `src/core/ui/css/fix.css` y `formatWorkbench.css`, copiados tal cual de Objetivos-VP. Ocultan el encabezado del sitio, la navegación, la barra de comandos, los comentarios y los márgenes, para que la trivia se vea como una app.
- **Diferencia con Objetivos-VP:** acá se cargan **solo en modo lectura**. `fix.css` oculta la barra de edición y el botón "Editar", y la trivia está en la home del sitio (`CollabHome.aspx`). Si se cargara siempre, no podrías volver a editar ni publicar la página.
- **Para editar la página:** abrila con `?Mode=Edit` al final de la URL (por ejemplo, `.../SitePages/CollabHome.aspx?Mode=Edit`).
- La limpieza aplica a **toda la página** donde está el web part. Como es la home del sitio, quien entre a CircoStudia va a ver solo la trivia. Si no querés eso, conviene una página aparte (por ejemplo, `Trivia.aspx`).
