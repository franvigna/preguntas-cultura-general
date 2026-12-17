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
import { PREGUNTAS_POR_PARTIDA, PUNTOS_ESCRITA, PUNTOS_OPCIONES, resumir } from '../../../domain/puntaje';
import { elegir } from '../../../domain/random';
import { planificarGiro, type PlanGiro } from '../../../domain/ruleta-math';
import type { Categoria, ModoJuego, ModoRespuesta, Pregunta } from '../../../domain/types';
import { Icono, IconoCategoria } from './Iconos';
import { Modal } from './Modal';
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

const btnPrimario = `${styles.btn} ${styles.btnPrimary} ${styles.btnLg}`;

function prefiereMenosMovimiento(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Banda de agua al pie del feedback de "a la pileta". */
function Agua(): JSX.Element {
  return (
    <svg className={styles.waterBand} viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 18C50 6 100 6 150 18S250 30 300 18S400 6 450 18S550 30 600 18V40H0Z" fill="#EAF3F7" />
      <path d="M0 26C50 16 100 16 150 26S250 36 300 26S400 16 450 26S550 36 600 26V40H0Z" fill="#DCEBF1" />
    </svg>
  );
}

/** Gotas que saltan desde el ícono cuando se pierde en el Modo Pileta. */
const GOTAS = [
  { x: -64, y: -46, d: 0 },
  { x: -38, y: -70, d: 40 },
  { x: -12, y: -82, d: 0 },
  { x: 14, y: -78, d: 60 },
  { x: 40, y: -66, d: 20 },
  { x: 66, y: -44, d: 70 },
  { x: -80, y: -14, d: 90 },
  { x: 82, y: -12, d: 50 },
];

function Salpicadura(): JSX.Element {
  return (
    <span className={styles.splash} aria-hidden="true">
      <span className={styles.splashRing} />
      {GOTAS.map((g, i) => (
        <span
          key={i}
          className={styles.drop}
          style={{ '--dx': `${g.x}px`, '--dy': `${g.y}px`, animationDelay: `${g.d}ms` } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

/** Estrellitas que saltan desde el ícono cuando se acierta en la Partida de 20. */
const BRILLOS = [
  { x: -70, y: -40, s: 14, d: 0 },
  { x: -42, y: -74, s: 10, d: 50 },
  { x: -10, y: -88, s: 16, d: 20 },
  { x: 24, y: -78, s: 11, d: 80 },
  { x: 56, y: -52, s: 15, d: 30 },
  { x: 82, y: -18, s: 10, d: 100 },
  { x: -86, y: -8, s: 11, d: 70 },
  { x: 10, y: -50, s: 8, d: 120 },
];

function Brillitos(): JSX.Element {
  return (
    <span className={styles.sparkles} aria-hidden="true">
      {BRILLOS.map((b, i) => (
        <svg
          key={i}
          className={styles.sparkle}
          viewBox="0 0 24 24"
          style={{ '--dx': `${b.x}px`, '--dy': `${b.y}px`, width: b.s, height: b.s, animationDelay: `${b.d}ms` } as React.CSSProperties}
        >
          <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill={i % 2 ? '#F4C430' : '#A8CF45'} />
        </svg>
      ))}
    </span>
  );
}

export function Juego(props: JuegoProps): JSX.Element {
  const { modo, categorias, preguntas, vistas, alTerminar, alSalir } = props;
  const sup = modo === 'Supervivencia';
  const ids = React.useMemo(() => categorias.map((c) => c.id), [categorias]);
  const [estado, setEstado] = React.useState<EstadoPartida>(() => nuevaPartida(modo));
  const [fase, setFase] = React.useState<Fase>('ruleta');
  /** Popup de "¿Querés volver?": mientras está abierto, los atajos del juego no responden. */
  const [confirmandoSalida, setConfirmandoSalida] = React.useState(false);
  const cancelarSalida = React.useCallback(() => setConfirmandoSalida(false), []);
  const refCancelar = React.useRef<HTMLButtonElement>(null);
  const [rot, setRot] = React.useState(0);
  const [giro, setGiro] = React.useState<PlanGiro | null>(null);
  /** Entre que frena la ruleta y aparece la pregunta (650 ms): no se puede volver a girar. */
  const [mostrandoPregunta, setMostrandoPregunta] = React.useState(false);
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
    if (giro || mostrandoPregunta || disponibles.size === 0) return;
    const indice = elegir(Array.from(disponibles), rng);
    setGanador(null);
    setGiro(planificarGiro(indice, categorias.length, rot, prefiereMenosMovimiento(), rng));
  }, [giro, mostrandoPregunta, disponibles, categorias.length, rot]);

  const finGiro = React.useCallback(
    (rotFinal: number): void => {
      if (!giro) return;
      const indice = giro.indice;
      setRot(rotFinal);
      setGiro(null);
      setGanador(indice);
      setMostrandoPregunta(true);
      const p = elegirPregunta(ids[indice], preguntas, estado.usadas, vistas, rng);
      window.setTimeout(() => {
        setMostrandoPregunta(false);
        setPregunta(p);
        setTexto('');
        if (sup && p) {
          setOpciones(armarOpciones(p, rng));
          setFase('opciones');
        } else {
          setFase('elegir');
        }
      }, 650);
    },
    [giro, ids, preguntas, estado.usadas, vistas, sup],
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

  const verOpciones = (): void => {
    if (pregunta) setOpciones(armarOpciones(pregunta, rng));
    setFase('opciones');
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

  React.useEffect(() => {
    if (fase === 'escribir') refInput.current?.focus();
    if (fase === 'feedback') refSiguiente.current?.focus();
  }, [fase]);

  React.useEffect(() => {
    const alTecla = (e: KeyboardEvent): void => {
      if (confirmandoSalida) return;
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
          verOpciones();
        }
      } else if (fase === 'opciones' && /^[1-4]$/.test(e.key)) {
        const o = opciones[Number(e.key) - 1];
        if (o !== undefined) responder('opciones', o);
      }
    };
    window.addEventListener('keydown', alTecla);
    return () => window.removeEventListener('keydown', alTecla);
  });

  const barra = (
    <div>
      <div className={styles.gameBar}>
        <button type="button" className={styles.backButton} aria-label="Volver al inicio" title="Volver al inicio" onClick={() => setConfirmandoSalida(true)}>
          <Icono nombre="atras" />
        </button>
        <span className={styles.modeChip}>
          <Icono nombre={sup ? 'olas' : 'diana'} />
          {sup ? 'Supervivencia' : `Partida de ${PREGUNTAS_POR_PARTIDA}`}
        </span>
        {sup ? (
          <span className={styles.stat}>
            Racha<span className={styles.statValue}>{resumen.racha}</span>
          </span>
        ) : (
          <>
            <span className={styles.stat}>
              Pregunta<span className={styles.statValue}>{`${Math.min(numero, total)}/${total}`}</span>
            </span>
            <span className={styles.stat}>
              Puntos<span className={styles.statValue}>{resumen.puntaje}</span>
            </span>
          </>
        )}
      </div>
      {sup ? null : (
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="Progreso de la partida"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={estado.respuestas.length}
        >
          <div className={styles.progressFill} style={{ width: `${(estado.respuestas.length / total) * 100}%` }} />
        </div>
      )}
      {confirmandoSalida ? (
        <Modal tituloId="trivia-volver-titulo" foco={refCancelar} alCerrar={cancelarSalida} confirmacion>
          <h2 id="trivia-volver-titulo" className={styles.modalTitle}>
            ¿Querés volver al inicio?
          </h2>
          <p className={styles.modalText}>Vas a perder el progreso de esta partida. No se guarda en el ranking.</p>
          <div className={styles.modalActions}>
            <button ref={refCancelar} type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={cancelarSalida}>
              Seguir jugando
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnDanger}`} onClick={alSalir}>
              Volver y perder el progreso
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );

  if (fase === 'ruleta') {
    const hayAgotadas = disponibles.size < categorias.length;
    const salio = ganador !== null ? categorias[ganador] : undefined;
    return (
      <div className={styles.webpart}>
        {barra}
        <p className={styles.helpText}>Girá la ruleta para elegir la categoría (Enter o espacio).</p>
        <Ruleta
          categorias={categorias}
          disponibles={disponibles}
          rot={rot}
          giro={giro}
          ganador={ganador}
          girando={giro !== null || mostrandoPregunta}
          alGirar={girar}
          alTerminar={finGiro}
        />
        {hayAgotadas ? (
          <div className={styles.wheelLegend}>
            <span className={styles.legendItem}>
              <span className={`${styles.legendDot} ${styles.legendDotOn}`} />
              Disponible
            </span>
            <span className={styles.legendItem}>
              <span className={`${styles.legendDot} ${styles.legendDotOff}`} />
              Agotada
            </span>
          </div>
        ) : null}
        <div className={styles.pickedWrap} aria-live="polite">
          {salio ? (
            <>
              <span className={styles.pickedLabel}>Salió</span>
              <span className={styles.picked}>
                <IconoCategoria id={salio.id} tam="lg" />
                {salio.nombre}
              </span>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  if (!pregunta) return <div className={styles.webpart}>{barra}</div>;

  return (
    <div className={`${styles.webpart} ${styles.gameStack}`}>
      {barra}
      <div className={styles.questionCard}>
        <div className={styles.questionMeta}>
          <span className={styles.categoryChip}>
            <IconoCategoria id={pregunta.categoria} />
            {categoria?.nombre}
          </span>
        </div>
        <h2 className={styles.questionText}>{pregunta.pregunta}</h2>

        {fase === 'elegir' ? (
          <div className={styles.choiceGrid}>
            <button type="button" className={`${styles.choice} ${styles.choiceMain}`} onClick={() => setFase('escribir')}>
              <span className={styles.choiceIcon}>
                <Icono nombre="lapiz" />
              </span>
              <span className={styles.choiceBody}>
                <span className={styles.choiceTitle}>Escribir respuesta</span>
                <span className={styles.choiceMeta}>
                  +{PUNTOS_ESCRITA} pts · tecla <span className={styles.kbd}>E</span>
                </span>
              </span>
            </button>
            <button type="button" className={styles.choice} onClick={verOpciones}>
              <span className={styles.choiceIcon}>
                <Icono nombre="lista" />
              </span>
              <span className={styles.choiceBody}>
                <span className={styles.choiceTitle}>Ver opciones</span>
                <span className={styles.choiceMeta}>
                  +{PUNTOS_OPCIONES} pt · tecla <span className={styles.kbd}>O</span>
                </span>
              </span>
            </button>
          </div>
        ) : null}

        {fase === 'escribir' ? (
          <>
            <form
              className={styles.answerForm}
              onSubmit={(e) => {
                e.preventDefault();
                if (texto.trim() !== '') responder('escrita', texto);
              }}
            >
              <label className={styles.srOnly} htmlFor="trivia-respuesta">
                Tu respuesta
              </label>
              <input
                id="trivia-respuesta"
                ref={refInput}
                className={styles.answerInput}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Tu respuesta…"
                autoComplete="off"
              />
              <button type="submit" className={btnPrimario} disabled={texto.trim() === ''}>
                Responder
                <Icono nombre="flecha" tam="sm" />
              </button>
            </form>
            <div className={styles.answerFooter}>
              <p className={styles.answerHint}>Escribí la respuesta y apretá Enter · +{PUNTOS_ESCRITA} pts</p>
              <button type="button" className={styles.linkButton} onClick={verOpciones}>
                <Icono nombre="lista" tam="sm" />
                Mejor ver opciones · +{PUNTOS_OPCIONES} pt
              </button>
            </div>
          </>
        ) : null}

        {fase === 'opciones' ? (
          <div className={styles.optionGrid}>
            {opciones.map((o, i) => (
              <button key={o} type="button" className={styles.option} onClick={() => responder('opciones', o)}>
                <span className={styles.optionKey}>{i + 1}</span> {o}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {fase === 'feedback' && feedback ? (
        <div
          className={[styles.feedback, feedback.correcta ? styles.feedbackOk : styles.feedbackBad, !feedback.correcta && sup ? styles.feedbackPool : '']
            .filter(Boolean)
            .join(' ')}
          role="status"
        >
          <div className={styles.feedbackHead}>
            <span className={`${styles.feedbackIcon} ${feedback.correcta ? styles.feedbackIconOk : styles.feedbackIconBad}`}>
              <Icono nombre={feedback.correcta ? 'check' : sup ? 'olas' : 'cruz'} tam="lg" />
              {feedback.correcta && !sup ? <Brillitos /> : null}
              {!feedback.correcta && sup ? <Salpicadura /> : null}
            </span>
            <p className={`${styles.feedbackTitle} ${feedback.correcta ? styles.feedbackTitleOk : styles.feedbackTitleBad}`}>
              {feedback.correcta
                ? `¡Correcto! +${feedback.puntos} ${feedback.puntos === 1 ? 'punto' : 'puntos'}`
                : sup
                  ? '¡Incorrecto… a la pileta!'
                  : 'Incorrecto'}
            </p>
          </div>
          <div className={styles.feedbackLines}>
            {feedback.modo === 'escrita' ? (
              <p>
                <span className={styles.feedbackKey}>Escribiste: </span>
                <span className={styles.feedbackVal}>{feedback.dada}</span>
              </p>
            ) : null}
            <p>
              <span className={styles.feedbackKey}>{feedback.correcta ? 'Respuesta: ' : 'Respuesta correcta: '}</span>
              <span className={styles.feedbackVal}>{pregunta.respuesta}</span>
            </p>
          </div>
          <div className={styles.feedbackActions}>
            <button ref={refSiguiente} type="button" className={btnPrimario} onClick={siguiente}>
              {estado.terminada ? 'Ver resultado' : 'Siguiente'}
              {estado.terminada ? null : <Icono nombre="flecha" tam="sm" />}
            </button>
          </div>
          {!feedback.correcta && sup ? <Agua /> : null}
        </div>
      ) : null}
    </div>
  );
}
