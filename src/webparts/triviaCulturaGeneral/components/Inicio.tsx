import * as React from 'react';
import { rankingPuntaje, rankingSupervivencia, type FilaRanking } from '../../../domain/ranking';
import { PUNTAJE_MAXIMO } from '../../../domain/puntaje';
import type { ModoJuego, RegistroJugador } from '../../../domain/types';
import { Icono } from './Iconos';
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
const MEDALLAS = [styles.medalGold, styles.medalSilver, styles.medalBronze];

function Posicion(props: { indice: number }): JSX.Element {
  const { indice } = props;
  if (indice < 3) {
    return (
      <span className={`${styles.medal} ${MEDALLAS[indice]}`}>
        <span className={styles.srOnly}>Puesto </span>
        {indice + 1}
      </span>
    );
  }
  return <span className={styles.rankNum}>{indice + 1}</span>;
}

function TablaRanking(props: { filas: FilaRanking[]; login: string; columna: string; maximo?: number }): JSX.Element {
  const { filas, login, columna, maximo } = props;
  if (filas.length === 0) {
    return (
      <div className={styles.emptyState}>
        <span className={styles.emptyIcon}>
          <Icono nombre="trofeo" tam="lg" />
        </span>
        <p className={styles.emptyText}>Todavía nadie jugó este modo. ¡Estrenalo!</p>
      </div>
    );
  }
  const propia = filas.findIndex((f) => f.login.toLowerCase() === login.toLowerCase());
  const visibles = filas.slice(0, TOP);
  const fila = (f: FilaRanking, i: number): JSX.Element => {
    const clases = [i < 3 ? styles.rowTop : '', i === propia ? styles.rowMe : ''].filter(Boolean).join(' ');
    return (
      <tr key={f.login} className={clases || undefined}>
        <td>
          <Posicion indice={i} />
        </td>
        <th scope="row">
          <span className={styles.playerName}>
            <span>{f.nombre}</span>
            {i === propia ? <span className={styles.youTag}>Vos</span> : null}
          </span>
          {f.equipo ? <span className={styles.playerTeam}>{f.equipo}</span> : null}
        </th>
        <td>
          <span className={styles.scoreValue}>{f.mejor}</span>
          {maximo ? <span className={styles.scoreMax}>/{maximo}</span> : null}
        </td>
        <td className={styles.hideOnMobile}>{f.intentos}</td>
      </tr>
    );
  };
  return (
    <div className={styles.tableScroll}>
      <table className={styles.rankTable}>
        <thead>
          <tr>
            <th scope="col" className={styles.colRank}>
              #
            </th>
            <th scope="col">Jugador</th>
            <th scope="col" className={styles.colScore}>
              {columna}
            </th>
            <th scope="col" className={`${styles.colTries} ${styles.hideOnMobile}`}>
              Intentos
            </th>
          </tr>
        </thead>
        <tbody>
          {visibles.map(fila)}
          {propia >= TOP ? fila(filas[propia], propia) : null}
        </tbody>
      </table>
    </div>
  );
}

function Esqueleto(): JSX.Element {
  const filas = [0, 1, 2, 3, 4];
  return (
    <div aria-hidden="true">
      {filas.map((i) => (
        <div key={i} className={styles.skelRow}>
          <div className={styles.skelCell}>
            <span className={`${styles.skeleton} ${styles.skelCircle}`} />
          </div>
          <div className={styles.skelCell}>
            <span className={`${styles.skeleton} ${styles.skelW55}`} />
            <span className={`${styles.skeleton} ${styles.skelSub}`} />
          </div>
          <div className={styles.skelCell}>
            <span className={`${styles.skeleton} ${styles.skelW40}`} />
          </div>
          <div className={`${styles.skelCell} ${styles.skelHide}`}>
            <span className={`${styles.skeleton} ${styles.skelW30}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Inicio(props: InicioProps): JSX.Element {
  const { usuario, equipo, registros, cargando, error, totalPreguntas, alJugar, alCambiarEquipo, alRecargar } = props;
  const [pestania, setPestania] = React.useState<Pestania>('supervivencia');
  const filasPuntaje = React.useMemo(() => rankingPuntaje(registros), [registros]);
  const filasSup = React.useMemo(() => rankingSupervivencia(registros), [registros]);
  const sup = pestania === 'supervivencia';

  const pestaniaBoton = (id: Pestania, texto: string): JSX.Element => (
    <button type="button" role="tab" aria-selected={pestania === id} className={`${styles.tab} ${pestania === id ? styles.tabActive : ''}`} onClick={() => setPestania(id)}>
      {texto}
    </button>
  );

  return (
    <div className={styles.webpart}>
      <header>
        <p className={styles.eyebrow}>CircoFest 2026 · Entrenamiento</p>
        <h1 className={styles.heroTitle}>
          Preguntas y Respuestas<span className={styles.heroTitleAccent}>Cultura general</span>
        </h1>
        <p className={styles.greeting}>
          Hola <span className={styles.greetingName}>{usuario.nombre}</span> · Equipo {equipo}
          <button type="button" className={`${styles.linkButton} ${styles.linkInline}`} onClick={alCambiarEquipo}>
            cambiar
          </button>
        </p>
      </header>

      <div className={styles.modeGrid}>
        <button type="button" className={styles.modeCard} onClick={() => alJugar('Supervivencia')}>
          <span className={styles.modeIcon}>
            <Icono nombre="olas" tam="lg" />
          </span>
          <span className={styles.modeTitle}>Modo supervivencia</span>
          <span className={styles.modeText}>Con opciones. Una respuesta mal y a la pileta. ¿Cuántas seguidas aguantás?</span>
          <span className={styles.modeCta}>
            Jugar <Icono nombre="flecha" tam="sm" />
          </span>
        </button>
        <button type="button" className={styles.modeCard} onClick={() => alJugar('Partida20')}>
          <span className={styles.modeIcon}>
            <Icono nombre="diana" tam="lg" />
          </span>
          <span className={styles.modeTitle}>Partida de 10</span>
          <span className={styles.modeText}>10 preguntas. Escrita = 3 pts, con opciones = 1 pt. Máximo {PUNTAJE_MAXIMO}.</span>
          <span className={styles.modeCta}>
            Jugar <Icono nombre="flecha" tam="sm" />
          </span>
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div className={styles.tabs} role="tablist" aria-label="Ranking">
            {pestaniaBoton('supervivencia', 'Top supervivencia')}
            {pestaniaBoton('puntaje', 'Top 10 preguntas')}
          </div>
          <button type="button" className={styles.linkButton} onClick={alRecargar} disabled={cargando}>
            <Icono nombre="refrescar" tam="sm" />
            {cargando ? 'Cargando…' : 'Actualizar'}
          </button>
        </div>
        <p className={styles.panelIntro}>
          {sup
            ? 'La mayor cantidad de respuestas correctas seguidas en modo supervivencia. Se muestra la mejor marca de cada persona.'
            : `El mayor puntaje en una partida de 10 preguntas (máximo ${PUNTAJE_MAXIMO}). Se muestra la mejor marca de cada persona.`}
        </p>
        {error ? (
          <div className={`${styles.notice} ${styles.panelNotice}`} role="alert">
            <Icono nombre="alerta" />
            <span className={styles.noticeText}>{error}</span>
            <button type="button" className={styles.noticeAction} onClick={alRecargar}>
              Reintentar
            </button>
          </div>
        ) : null}
        {cargando && registros.length === 0 ? (
          <Esqueleto />
        ) : sup ? (
          <TablaRanking filas={filasSup} login={usuario.login} columna="Correctas seguidas" />
        ) : (
          <TablaRanking filas={filasPuntaje} login={usuario.login} columna="Puntaje" maximo={PUNTAJE_MAXIMO} />
        )}
      </section>
      <p className={styles.footnote}>{totalPreguntas} preguntas en el banco · Podés jugar todas las veces que quieras.</p>
    </div>
  );
}
