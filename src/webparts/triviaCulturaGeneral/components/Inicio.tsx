import * as React from 'react';
import { rankingPuntaje, rankingSupervivencia, type FilaRanking } from '../../../domain/ranking';
import { PUNTAJE_MAXIMO } from '../../../domain/puntaje';
import type { ModoJuego, RegistroJugador } from '../../../domain/types';
import styles from './Trivia.module.scss';

export interface InicioProps {
  usuario: { login: string; nombre: string };
  equipo: string;
  registros: readonly RegistroJugador[];
  cargando: boolean;
  error: string | null;
  totalPreguntas: number;
  alJugar(modo: ModoJuego): void;
  alCambiarEquipo(): void;
  alRecargar(): void;
}

type Pestania = 'puntaje' | 'supervivencia';

const TOP = 10;

function TablaRanking(props: { filas: FilaRanking[]; login: string; unidad: string; columna: string; maximo?: number }): JSX.Element {
  const { filas, login, unidad, columna, maximo } = props;
  if (filas.length === 0) return <p className={styles.vacio}>Todavía nadie jugó este modo. ¡Estrenalo!</p>;
  const propia = filas.findIndex((f) => f.login.toLowerCase() === login.toLowerCase());
  const visibles = filas.slice(0, TOP);
  const medalla = (i: number): string => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`);
  const fila = (f: FilaRanking, i: number): JSX.Element => (
    <tr key={f.login} className={i === propia ? styles.filaPropia : undefined}>
      <td className={styles.posicion}>{medalla(i)}</td>
      <td>
        <span className={styles.nombre}>{f.nombre}</span>
        {f.equipo ? <span className={styles.equipoChico}>{f.equipo}</span> : null}
      </td>
      <td className={styles.num}>
        <b>{f.mejor}</b>
        {maximo ? <small>/{maximo}</small> : <small> {unidad}</small>}
      </td>
      <td className={styles.num}>{f.intentos}</td>
    </tr>
  );
  return (
    <table className={styles.tabla}>
      <thead>
        <tr>
          <th>#</th>
          <th>Jugador</th>
          <th className={styles.num}>{columna}</th>
          <th className={styles.num}>Intentos</th>
        </tr>
      </thead>
      <tbody>
        {visibles.map(fila)}
        {propia >= TOP ? fila(filas[propia], propia) : null}
      </tbody>
    </table>
  );
}

export function Inicio(props: InicioProps): JSX.Element {
  const { usuario, equipo, registros, cargando, error, totalPreguntas, alJugar, alCambiarEquipo, alRecargar } = props;
  const [pestania, setPestania] = React.useState<Pestania>('supervivencia');
  const filasPuntaje = React.useMemo(() => rankingPuntaje(registros), [registros]);
  const filasSup = React.useMemo(() => rankingSupervivencia(registros), [registros]);

  return (
    <div className={styles.inicio}>
      <header className={styles.hero}>
        <p className={styles.sobretitulo}>CircoFest 2026 · Entrenamiento</p>
        <h1 className={styles.titulo}>
          Preguntas y Respuestas <span>Cultura general</span>
        </h1>
        <p className={styles.bajada}>
          Hola <b>{usuario.nombre}</b> · Equipo <b>{equipo}</b>{' '}
          <button type="button" className={styles.botonLink} onClick={alCambiarEquipo}>
            cambiar
          </button>
        </p>
      </header>

      <div className={styles.modos}>
        <button type="button" className={styles.modoSupervivencia} onClick={() => alJugar('Supervivencia')}>
          <span className={styles.modoIcono}>🏊</span>
          <span className={styles.modoNombre}>Modo supervivencia</span>
          <span className={styles.modoDesc}>Con opciones. Una respuesta mal y a la pileta. ¿Cuántas seguidas aguantás?</span>
        </button>
        <button type="button" className={styles.modoPartida} onClick={() => alJugar('Partida20')}>
          <span className={styles.modoIcono}>🎯</span>
          <span className={styles.modoNombre}>Partida de 10</span>
          <span className={styles.modoDesc}>10 preguntas. Escrita = 3 pts, con opciones = 1 pt. Máximo {PUNTAJE_MAXIMO}.</span>
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelCabecera}>
          <div className={styles.pestanias} role="tablist">
            <button type="button" role="tab" aria-selected={pestania === 'supervivencia'} className={pestania === 'supervivencia' ? styles.pestaniaActiva : styles.pestania} onClick={() => setPestania('supervivencia')}>
              🏊 Top supervivencia
            </button>
            <button type="button" role="tab" aria-selected={pestania === 'puntaje'} className={pestania === 'puntaje' ? styles.pestaniaActiva : styles.pestania} onClick={() => setPestania('puntaje')}>
              🎯 Top 10 preguntas
            </button>
          </div>
          <button type="button" className={styles.botonLink} onClick={alRecargar} disabled={cargando}>
            {cargando ? 'Cargando…' : '↻ Actualizar'}
          </button>
        </div>
        {error ? <p className={styles.error}>{error}</p> : null}
        <p className={styles.explicacionTop}>
          {pestania === 'supervivencia'
            ? 'La mayor cantidad de respuestas correctas seguidas en modo supervivencia. Se muestra la mejor marca de cada persona.'
            : `El mayor puntaje en una partida de 10 preguntas (escrita = 3 pts, con opciones = 1 pt, máximo ${PUNTAJE_MAXIMO}). Se muestra el mejor resultado de cada persona.`}
        </p>
        {pestania === 'supervivencia' ? (
          <TablaRanking filas={filasSup} login={usuario.login} unidad="seguidas" columna="Correctas seguidas" />
        ) : (
          <TablaRanking filas={filasPuntaje} login={usuario.login} unidad="pts" columna="Puntaje" maximo={PUNTAJE_MAXIMO} />
        )}
      </section>
      <p className={styles.pie}>{totalPreguntas} preguntas en el banco · Podés jugar todas las veces que quieras.</p>
    </div>
  );
}
