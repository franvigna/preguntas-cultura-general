import * as React from 'react';
import { esCorrecta } from '../../../domain/corregir';
import {
  armarOpciones,
  categoriasDisponibles,
  elegirPregunta,
  nuevaPartida,
  registrarRespuesta,
  totalPreguntas,
  type EstadoPartida,
} from '../../../domain/partida';
import { PUNTOS_ESCRITA, PUNTOS_OPCIONES, resumir } from '../../../domain/puntaje';
import { elegir } from '../../../domain/random';
import { planificarGiro, type PlanGiro } from '../../../domain/ruleta-math';
import type { Categoria, ModoJuego, ModoRespuesta, Pregunta } from '../../../domain/types';
import { Ruleta } from './Ruleta';
import styles from './Trivia.module.scss';

export interface JuegoProps {
  modo: ModoJuego;
  categorias: readonly Categoria[];
  preguntas: readonly Pregunta[];
  vistas: ReadonlySet<string>;
  alTerminar(estado: EstadoPartida): void;
  alSalir(): void;
}

type Fase = 'ruleta' | 'elegir' | 'escribir' | 'opciones' | 'feedback';

interface Feedback {
  readonly correcta: boolean;
  readonly modo: ModoRespuesta;
  readonly dada: string;
  readonly puntos: number;
}

const rng = (): number => Math.random();

function prefiereMenosMovimiento(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function Juego(props: JuegoProps): JSX.Element {
  const { modo, categorias, preguntas, vistas, alTerminar, alSalir } = props;
  const ids = React.useMemo(() => categorias.map((c) => c.id), [categorias]);
  const [estado, setEstado] = React.useState<EstadoPartida>(() => nuevaPartida(modo));
  const [fase, setFase] = React.useState<Fase>('ruleta');
  const [rot, setRot] = React.useState(0);
  const [giro, setGiro] = React.useState<PlanGiro | null>(null);
  const [ganador, setGanador] = React.useState<number | null>(null);
  const [pregunta, setPregunta] = React.useState<Pregunta | null>(null);
  const [opciones, setOpciones] = React.useState<string[]>([]);
  const [texto, setTexto] = React.useState('');
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);
  const refInput = React.useRef<HTMLInputElement>(null);
  const refSiguiente = React.useRef<HTMLButtonElement>(null);

  const disponibles = React.useMemo(
    () => new Set(categoriasDisponibles(ids, preguntas, estado.usadas)),
    [ids, preguntas, estado.usadas],
  );
  const resumen = resumir(estado.respuestas);
  const total = totalPreguntas(modo);
  const numero = estado.respuestas.length + (fase === 'feedback' ? 0 : 1);
  const categoria = pregunta ? categorias.find((c) => c.id === pregunta.categoria) : undefined;

  const girar = React.useCallback((): void => {
    if (giro || disponibles.size === 0) return;
    const indice = elegir(Array.from(disponibles), rng);
    setGanador(null);
    setGiro(planificarGiro(indice, categorias.length, rot, prefiereMenosMovimiento(), rng));
  }, [giro, disponibles, categorias.length, rot]);

  const finGiro = React.useCallback(
    (rotFinal: number): void => {
      if (!giro) return;
      const indice = giro.indice;
      setRot(rotFinal);
      setGiro(null);
      setGanador(indice);
      const p = elegirPregunta(ids[indice], preguntas, estado.usadas, vistas, rng);
      window.setTimeout(() => {
        setPregunta(p);
        setTexto('');
        // Supervivencia: siempre con opciones. Partida de 10: se elige escribir u opciones.
        if (modo === 'Supervivencia' && p) {
          setOpciones(armarOpciones(p, rng));
          setFase('opciones');
        } else {
          setFase('elegir');
        }
      }, 650);
    },
    [giro, ids, preguntas, estado.usadas, vistas, modo],
  );

  const responder = (modoResp: ModoRespuesta, dada: string): void => {
    if (!pregunta) return;
    const correcta = modoResp === 'escrita' ? esCorrecta(dada, pregunta) : dada === pregunta.respuesta;
    const quedan = categoriasDisponibles(ids, preguntas, [...estado.usadas, pregunta.id]).length > 0;
    const nuevo = registrarRespuesta(estado, pregunta, modoResp, correcta, quedan);
    setEstado(nuevo);
    setFeedback({ correcta, modo: modoResp, dada, puntos: nuevo.respuestas[nuevo.respuestas.length - 1].puntos });
    setFase('feedback');
  };

  const siguiente = (): void => {
    if (estado.terminada) {
      alTerminar(estado);
      return;
    }
    setPregunta(null);
    setFeedback(null);
    setGanador(null);
    setFase('ruleta');
  };

  // Foco y atajos de teclado.
  React.useEffect(() => {
    if (fase === 'escribir') refInput.current?.focus();
    if (fase === 'feedback') refSiguiente.current?.focus();
  }, [fase]);

  React.useEffect(() => {
    const alTecla = (e: KeyboardEvent): void => {
      const enInput = (e.target as HTMLElement | null)?.tagName === 'INPUT';
      if (fase === 'ruleta' && (e.key === 'Enter' || e.key === ' ') && !enInput) {
        e.preventDefault();
        girar();
      } else if (fase === 'elegir' && !enInput) {
        if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          setFase('escribir');
        } else if (e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          if (pregunta) setOpciones(armarOpciones(pregunta, rng));
          setFase('opciones');
        }
      } else if (fase === 'opciones' && /^[1-4]$/.test(e.key)) {
        const o = opciones[Number(e.key) - 1];
        if (o !== undefined) responder('opciones', o);
      }
    };
    window.addEventListener('keydown', alTecla);
    return () => window.removeEventListener('keydown', alTecla);
  });

  const marcador = (
    <div className={styles.marcador}>
      <span className={styles.chipModo}>{modo === 'Supervivencia' ? '🏊 Supervivencia' : '🎯 Partida de 10'}</span>
      <span>
        Pregunta <b>{modo === 'Supervivencia' ? numero : `${Math.min(numero, total)}/${total}`}</b>
      </span>
      {modo === 'Supervivencia' ? (
        <span>
          Racha <b>{resumen.racha}</b>
        </span>
      ) : (
        <span>
          Puntos <b>{resumen.puntaje}</b>
        </span>
      )}
      <button type="button" className={styles.botonLink} onClick={alSalir}>
        Abandonar
      </button>
    </div>
  );

  if (fase === 'ruleta') {
    return (
      <div className={styles.juego}>
        {marcador}
        {modo === 'Partida20' ? (
          <div className={styles.progreso} aria-hidden="true">
            <div style={{ width: `${(estado.respuestas.length / total) * 100}%` }} />
          </div>
        ) : null}
        <p className={styles.ayuda}>Girá la ruleta para elegir la categoría (Enter o espacio).</p>
        <Ruleta
          categorias={categorias}
          disponibles={disponibles}
          rot={rot}
          giro={giro}
          ganador={ganador}
          girando={giro !== null}
          alGirar={girar}
          alTerminar={finGiro}
        />
        {ganador !== null && categorias[ganador] ? (
          <p className={styles.salio} style={{ color: categorias[ganador].color }}>
            {categorias[ganador].icono} {categorias[ganador].nombre}
          </p>
        ) : null}
      </div>
    );
  }

  if (!pregunta) return <div className={styles.juego}>{marcador}</div>;

  return (
    <div className={styles.juego}>
      {marcador}
      <div className={styles.tarjeta} style={{ borderColor: categoria?.color }}>
        <div className={styles.chipCategoria} style={{ background: categoria?.color }}>
          {categoria?.icono} {categoria?.nombre}
          <span className={styles.dificultad}>{'★'.repeat(pregunta.dificultad)}</span>
        </div>
        <h2 className={styles.textoPregunta}>{pregunta.pregunta}</h2>

        {fase === 'elegir' ? (
          <div className={styles.caminos}>
            <button type="button" className={styles.botonPrincipal} onClick={() => setFase('escribir')}>
              ✍️ Escribir respuesta <small>+{PUNTOS_ESCRITA} pts · tecla E</small>
            </button>
            <button
              type="button"
              className={styles.botonSecundario}
              onClick={() => {
                setOpciones(armarOpciones(pregunta, rng));
                setFase('opciones');
              }}
            >
              🔢 Ver opciones <small>+{PUNTOS_OPCIONES} pt · tecla O</small>
            </button>
          </div>
        ) : null}

        {fase === 'escribir' ? (
          <form
            className={styles.formEscribir}
            onSubmit={(e) => {
              e.preventDefault();
              if (texto.trim() !== '') responder('escrita', texto);
            }}
          >
            <input
              ref={refInput}
              className={styles.input}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Tu respuesta…"
              aria-label="Tu respuesta"
              autoComplete="off"
            />
            <button type="submit" className={styles.botonPrincipal} disabled={texto.trim() === ''}>
              Responder
            </button>
          </form>
        ) : null}

        {fase === 'opciones' ? (
          <div className={styles.opciones}>
            {opciones.map((o, i) => (
              <button key={o} type="button" className={styles.opcion} onClick={() => responder('opciones', o)}>
                <span className={styles.teclaOpcion}>{i + 1}</span> {o}
              </button>
            ))}
          </div>
        ) : null}

        {fase === 'feedback' && feedback ? (
          <div className={feedback.correcta ? styles.feedbackOk : styles.feedbackMal} role="status">
            <p className={styles.feedbackTitulo}>
              {feedback.correcta
                ? `¡Correcto! +${feedback.puntos} ${feedback.puntos === 1 ? 'punto' : 'puntos'}`
                : modo === 'Supervivencia'
                  ? '¡Incorrecto… a la pileta! 🏊'
                  : 'Incorrecto'}
            </p>
            {feedback.modo === 'escrita' ? (
              <p>
                Escribiste: <b>{feedback.dada}</b>
              </p>
            ) : null}
            <p>
              Respuesta: <b>{pregunta.respuesta}</b>
            </p>
            <button ref={refSiguiente} type="button" className={styles.botonPrincipal} onClick={siguiente}>
              {estado.terminada ? 'Ver resultado' : 'Siguiente'}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
