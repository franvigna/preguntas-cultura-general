# Trivia de Cultura General · CircoFest 2026

Web part de SharePoint (SPFx 1.24, React 18, TypeScript) para **entrenar el concurso de preguntas y respuestas de la CircoFest 2026** (viernes 18/12, ~17 hs, modo supervivencia); el ranking muestra quiénes andan mejor; el armado de equipos se hace por fuera de la app.

Sitio de destino: <https://circo.sharepoint.com/sites/CircoStudia>

## Qué hace

- **Ruleta de categorías**: cada pregunta empieza girando una ruleta que elige la categoría (misma mecánica que [ruleta-estudio](https://github.com/franvigna/ruleta-estudio)).
- **Modo Pileta** (antes "supervivencia") (siempre con opciones): una respuesta mal y *¡a la pileta!* El puntaje es la cantidad de respuestas correctas seguidas.
- **Partida de 20**: 20 preguntas al azar. Respuesta **escrita** correcta = **3 pts**, con **opciones** = **1 pt**. Se elige antes de responder; si escribís y le errás, son 0 pts.
- **Corrección automática tolerante**: no distingue tildes, mayúsculas ni artículos, acepta variantes ("Bolívar" / "Simón Bolívar") y errores de tipeo chicos. Los números tienen que ser exactos, y si lo escrito se parece más a una opción incorrecta, cuenta como error.
- **Dos rankings compartidos** en la home:
  - **Top supervivencia**: la mayor cantidad de respuestas correctas seguidas.
  - **Top 20 preguntas**: el mayor puntaje en una partida de 20 (máximo 60).

  Los intentos son ilimitados: sirve para practicar. **En el top queda solo el mejor resultado de cada persona**: si sacás 10 y después 15, queda 15; si después sacás 12, sigue 15. El ranking es informativo.
- **Detalle por categoría**: al tocar un nombre del top se abre un popup con el porcentaje de aciertos de esa persona en cada categoría, en barras. Suma todas sus partidas del modo de ese top.
- **Reiniciar ranking**: solo para los administradores configurados en el panel del web part (campo *Administradores del ranking*).
- **596 preguntas de dificultad media** en 6 categorías: Deportes, Entretenimiento, Historia, Geografía, Ciencia y tecnología, Actualidad. Salen de `data/banco_cultura_general_opciones.json` (las de dificultad intermedia, sin repetidas) y de `data/preguntas_adicionales.json`. Al practicar se priorizan las preguntas que todavía no viste.

## Reglas del concurso (referencia)

- Cada equipo de trabajo (por cliente) presenta hasta 3 representantes. Juegan de forma individual: son 3 chances para el team.
- Respuesta incorrecta = eliminado.
- Un único comodín por equipo: consultar una vez a un integrante del team que no esté jugando.

## Requisitos

- Node 22 (`>=22.14 <23`), npm.
- Permisos para subir apps al **App Catalog** (de tenant o de sitio) de `circo.sharepoint.com`.

## Desarrollo

```bash
npm install
npm test                 # tests del dominio (vitest)
npm run content:check    # valida el banco de preguntas
npm start                # heft start: sirve en https://localhost:4321
```

Con `npm start` abrí el workbench hospedado
<https://circo.sharepoint.com/sites/CircoStudia/_layouts/15/workbench.aspx> y agregá el web part **Trivia Cultura General (CircoFest)**.

En el workbench, si la lista `TriviaRanking` no existe, el web part intenta crearla con sus columnas. Si no tenés permisos, se puede jugar igual, pero no se guarda nada.

## Build y deploy

```bash
npm run build            # tests + bundle de producción + sharepoint/solution/preguntas-cultura-general.sppkg
```

1. Subí `sharepoint/solution/preguntas-cultura-general.sppkg` al App Catalog del sitio (`/sites/CircoStudia/AppCatalog`). Si ya había una versión, reemplazala. En el diálogo de implementación tildá **"Poner esta solución a disposición de todos los sitios"** y tocá **Implementar**.
2. Si no tildaste esa opción: en CircoStudia, *⚙ → Agregar una aplicación →* **preguntas-cultura-general-client-side-solution**.
3. Editá una página del sitio, recargala (Ctrl+F5), tocá **+** y buscá **Trivia**. El web part **Trivia Cultura General (CircoFest)** está en el grupo *Avanzado*. Conviene ponerlo en una sección de una columna. Publicá la página.
4. **Abrí la página vos primero** (como propietario del sitio): el web part crea solo la lista **TriviaRanking** con sus columnas. Si la abre primero alguien sin permiso para crear listas, puede jugar, pero se le avisa que no se guarda nada.
5. Los miembros del sitio necesitan permiso de **Colaborar** (agregar elementos) en la lista.

### Propiedades del web part

| Propiedad | Default | Para qué |
|---|---|---|
| Lista de SharePoint | `TriviaRanking` | Dónde se guarda el mejor resultado de cada persona |

## Lista `TriviaRanking`

**Una fila por persona.** Columnas: `Title` (nombre), `JugadorLogin`, `MejorPuntaje`, `IntentosPartida`, `FechaMejorPuntaje`, `MejorRacha`, `IntentosSupervivencia`, `FechaMejorRacha`, `CategoriasPartida` y `CategoriasSupervivencia`. Las dos últimas son texto con JSON (`{"historia":{"bien":3,"total":4}}`) y el web part las agrega solo a una lista existente cuando la abre alguien con permiso para crear columnas.

Al terminar una partida, la app busca la fila de la persona (o la crea), suma el intento y **reescribe `MejorPuntaje` o `MejorRacha` solo si lo superó**. Si empata, no lo reescribe, así se conserva la fecha original, que sirve de desempate: a igual marca gana quien la logró primero.

## Agregar o corregir preguntas

1. Editá `data/banco_cultura_general_opciones.json` o `data/preguntas_adicionales.json` (las fuentes) y corré `node scripts/importar-banco.mjs`. Del banco original se descartan las preguntas "básica": todas tienen que ser de dificultad media. El script reescribe `content/` y aplica los ajustes de `AJUSTES` (variantes aceptadas al escribir, preguntas solo con opciones, distractores corregidos) y descarta las de `REPETIDAS` (el mismo hecho preguntado dos veces). Formato resultante:
   ```json
   { "id": "CG-001", "categoria": "deportes", "pregunta": "¿...?", "respuesta": "Respuesta",
     "aceptadas": ["Respuesta", "variante"], "distractores": ["mal 1", "mal 2", "mal 3"], "dificultad": 2, "soloOpciones": false }
   ```
2. `npm run content:check`: valida ids únicos, 3 distractores distintos, que no haya duplicados, etc.
3. `npm run content:build`: regenera `src/content/banco.generado.ts`, que es lo que se empaqueta. `npm start` y `npm run build` lo corren solos.

Reglas del contenido: en `aceptadas`, todas las variantes válidas para escribir. Las preguntas con `soloOpciones` (definiciones largas) salen solo en supervivencia, que siempre es con opciones.

## Estructura

```
data/                         banco original (fuente de verdad)
content/                      banco importado, validado por content-check
scripts/                      importar-banco, content-check y content-build
src/core/ui/css/              limpieza de la página de SharePoint (solo en modo lectura)
src/domain/                   lógica pura y testeada: corrección, partida, puntaje, ranking, ruleta
src/infra/                    lista de SharePoint (PnPjs), memoria y localStorage
src/content/banco.generado.ts generado desde content/
src/webparts/triviaCulturaGeneral/  web part + componentes React
tests/                        tests del dominio (vitest)
```

Autor: Fran Vigna
