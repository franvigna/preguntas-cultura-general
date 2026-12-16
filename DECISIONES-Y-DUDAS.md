# Decisiones tomadas y dudas para revisar

Me pediste que no frenara a preguntar. Estas son las decisiones que tomé solo y los temas que quedan para que los revises en la próxima iteración. Cada punto dice qué hice y qué habría que confirmar.

## Dudas a resolver (prioridad alta, antes del viernes)

1. **Permisos de App Catalog.** Para instalar el `.sppkg` en `circo.sharepoint.com/sites/CircoStudia` hace falta poder subirlo al App Catalog (de tenant o de sitio). Si no tenés permiso, hay que pedírselo hoy a quien administre el tenant.
   - Alternativa sin instalar: `npm start` + workbench hospedado. Solo te sirve a vos, porque los demás no pueden abrir tu localhost.
2. **¿En el concurso hay opciones o se responde a viva voz?** Asumí que **no hay opciones**. Por eso, en la recomendación de equipo, un acierto con opciones vale 40 % de uno escrito (configurable en las propiedades del web part).
3. **¿Cuántas rondas dura el concurso?** Asumí **10 rondas** para la probabilidad de supervivencia (configurable). Cambia el peso relativo entre jugadores parejos y muy buenos.
4. **Lista de equipos/clientes.** Cada jugador escribe su equipo la primera vez, con sugerencias de los ya cargados. Si alguien lo escribe distinto ("Cliente X" vs "ClienteX"), se arman dos equipos. Mayúsculas y minúsculas sí se unifican.
   - ¿Preferís una lista fija de equipos (una columna Choice o una lista aparte)? Si me pasás los nombres, la cargo.
5. **El comodín tiene que haber jugado.** La app solo puede recomendar como comodín a alguien que jugó al menos 15 preguntas. Si el comodín ideal del equipo nunca jugó, no aparece. Conviene pedirle a todo el team que juegue un par de partidas.

## Decisiones de producto

- **Dos modos**: *Supervivencia* (hasta el primer error, igual que el concurso) y *Partida de 20* (3 pts escrita, 1 pt con opciones, máximo 60), tal como pediste.
- **Se elige antes de responder**: "Escribir" (3 o 0 pts) o "Ver opciones" (1 o 0). Si escribís y le errás, no hay segunda oportunidad (lo elegiste vos).
- En **supervivencia** también se pueden pedir opciones. Una respuesta correcta con opciones suma a la racha, pero en el cálculo del equipo pesa menos.
- **Ranking de la home**: mejor resultado por persona (no por intento). Desempate: mejor puntaje → más aciertos escritos → quien lo logró primero. Muestra el top 10 y tu posición si quedaste más abajo.
- **"Abandonar" una partida no la guarda**, para que no ensucie el ranking. ¿Querés que en supervivencia cuente como caída?
- **Preguntas no vistas primero**: se recuerdan por navegador (localStorage). Cuando viste casi todo el banco, se reinicia.
- La **ruleta** gira en ~3,2 s (la de ruleta-estudio tarda 5,2 s) para que 20 preguntas no se hagan eternas. Con *reduced motion* gira en 0,7 s.
- Atajos: Enter/espacio gira la ruleta, **E** = escribir, **O** = opciones, **1–4** elige opción, Enter responde y pasa a la siguiente.

## Recomendación de equipo (cómo funciona)

- Precisión por persona y categoría = aciertos ponderados / preguntas vistas, suavizada con un prior bayesiano (la media de todos en esa categoría, con peso de 3 preguntas) para que con pocos datos no salgan extremos.
- Probabilidad de acertar una pregunta = promedio de las 8 categorías (todas con la misma chance de salir, igual que en la ruleta).
- Supervivencia de un representante = p^R. Con el comodín: puede fallar una vez y que el comodín lo salve, con la precisión del comodín ponderada por las categorías donde ese representante falla. **Ahí está la complementariedad.**
- Probabilidad del team = 1 − Π(1 − supervivencia de cada representante). El comodín se asigna al representante con el que más suma. Se prueban todas las combinaciones del equipo.
- **Dudas**: es un modelo simple. Supone que todas las categorías tienen la misma chance de salir y que las preguntas de la fiesta tienen una dificultad parecida a las del banco. Si sabés qué categorías va a usar Vic, se pueden ponderar.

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

- `npm run build` pasa: valida el contenido, corre los 29 tests (vitest), hace el build de producción con heft y genera `sharepoint/solution/preguntas-cultura-general.sppkg`.
- Tests de la UI en jsdom: una partida completa de supervivencia y otra de 20 con opciones, guardado, ranking y armado de equipo.
- Test del banco real: las 480 preguntas aceptan todas sus variantes y rechazan sus 3 distractores con el corrector.
- **No probado todavía en SharePoint real** (no tengo acceso al tenant). Hay que verificar en el sitio: que se instale el paquete, que se cree la lista y que se lea y escriba en ella.
- Desactivé la regla de lint `@rushstack/no-new-null` (estilo: el código usa `null` para "sin valor").
- SPFx 1.24 ya no tiene workbench local: para probar en desarrollo se usa el hospedado del sitio.
