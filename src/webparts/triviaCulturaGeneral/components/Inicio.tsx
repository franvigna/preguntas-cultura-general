import * as React from 'react';
import { rankingPuntaje, rankingSupervivencia, type FilaRanking } from '../../../domain/ranking';
import { PREGUNTAS_POR_PARTIDA, PUNTAJE_MAXIMO } from '../../../domain/puntaje';
import type { AlcanceReinicio } from '../../../domain/reinicio';
import type { Categoria, ModoJuego, RegistroJugador } from '../../../domain/types';
import { DetalleJugador } from './DetalleJugador';
import { VERSION_PAQUETE } from '../../../content/version.generado';
import { Copa, Icono } from './Iconos';
import styles from './Trivia.module.scss';

export interface InicioProps {
  usuario: { login: string; nombre: string };
  registros: readonly RegistroJugador[];
  categorias: readonly Categoria[];
  cargando: boolean;
  error: string | null;
  totalPreguntas: number;
  alJugar(modo: ModoJuego): void;
  alRecargar(): void;
  /** Solo llega para administradores: sin esto no se muestra el botón de reinicio. */
  alReiniciar?: (alcance: AlcanceReinicio) => Promise<void>;
}

type Pestania = 'puntaje' | 'supervivencia';

const TOP = 10;

function Posicion(props: { indice: number }): JSX.Element {
  const { indice } = props;
  if (indice < 3) {
    return (
      <span className={styles.cupCell}>
        <span className={styles.srOnly}>Puesto {indice + 1}</span>
        <Copa puesto={(indice + 1) as 1 | 2 | 3} />
      </span>
    );
  }
  return <span className={styles.rankNum}>{indice + 1}</span>;
}

function TablaRanking(props: {
  filas: FilaRanking[];
  login: string;
  columna: string;
  maximo?: number;
  alVerDetalle(login: string): void;
}): JSX.Element {
  const { filas, login, columna, maximo, alVerDetalle } = props;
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
          <button type="button" className={styles.playerButton} onClick={() => alVerDetalle(f.login)} aria-haspopup="dialog">
            <span className={styles.playerName}>
              <span>{f.nombre}</span>
              {i === propia ? <span className={styles.youTag}>Vos</span> : null}
            </span>
            <span className={styles.srOnly}> (ver aciertos por categoría)</span>
          </button>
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

type EstadoReinicio = { fase: 'cerrado' } | { fase: 'eligiendo' } | { fase: 'trabajando' } | { fase: 'listo'; texto: string } | { fase: 'error'; texto: string };

const NOMBRE_ALCANCE: Record<AlcanceReinicio, string> = {
  partida: `el Top ${PREGUNTAS_POR_PARTIDA} preguntas`,
  supervivencia: 'el Top supervivencia',
  todo: 'todo el ranking',
};

/** Panel de administración: reinicia mejores marcas e intentos. Solo se monta para administradores. */
function ReiniciarRanking(props: { alReiniciar: (alcance: AlcanceReinicio) => Promise<void> }): JSX.Element {
  const [estado, setEstado] = React.useState<EstadoReinicio>({ fase: 'cerrado' });
  const ejecutar = (alcance: AlcanceReinicio): void => {
    setEstado({ fase: 'trabajando' });
    props
      .alReiniciar(alcance)
      .then(() => setEstado({ fase: 'listo', texto: `Listo: se reinició ${NOMBRE_ALCANCE[alcance]}.` }))
      .catch((e: unknown) =>
        setEstado({ fase: 'error', texto: `No se pudo reiniciar (${e instanceof Error ? e.message : String(e)}).` }),
      );
  };

  if (estado.fase === 'cerrado' || estado.fase === 'listo') {
    return (
      <div className={styles.adminBar}>
        {estado.fase === 'listo' ? <span className={styles.adminOk}>{estado.texto}</span> : null}
        <button type="button" className={`${styles.linkButton} ${styles.linkButtonMuted}`} onClick={() => setEstado({ fase: 'eligiendo' })}>
          <Icono nombre="refrescar" tam="sm" />
          Reiniciar ranking
        </button>
      </div>
    );
  }

  const trabajando = estado.fase === 'trabajando';
  return (
    <div className={styles.adminBox} role="group" aria-label="Reiniciar ranking">
      <p className={styles.adminTitle}>¿Qué querés reiniciar?</p>
      <p className={styles.adminText}>Se borran las mejores marcas y los intentos de todas las personas. No se puede deshacer.</p>
      {estado.fase === 'error' ? <p className={styles.adminError}>{estado.texto}</p> : null}
      <div className={styles.adminActions}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} disabled={trabajando} onClick={() => ejecutar('partida')}>
          Reiniciar Top {PREGUNTAS_POR_PARTIDA} preguntas
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} disabled={trabajando} onClick={() => ejecutar('supervivencia')}>
          Reiniciar Top supervivencia
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnDanger}`} disabled={trabajando} onClick={() => ejecutar('todo')}>
          Reiniciar todo
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnGhost}`} disabled={trabajando} onClick={() => setEstado({ fase: 'cerrado' })}>
          Cancelar
        </button>
      </div>
      {trabajando ? (
        <p className={styles.saveStatus}>
          <span className={styles.spinner} aria-hidden="true" />
          Reiniciando…
        </p>
      ) : null}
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
  const { usuario, registros, categorias, cargando, error, totalPreguntas, alJugar, alRecargar, alReiniciar } = props;
  const [pestania, setPestania] = React.useState<Pestania>('supervivencia');
  const [detalle, setDetalle] = React.useState<{ login: string; modo: ModoJuego } | null>(null);
  const registroDetalle = detalle ? registros.find((r) => r.login.toLowerCase() === detalle.login.toLowerCase()) : undefined;
  const cerrarDetalle = React.useCallback(() => setDetalle(null), []);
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
          Hola <span className={styles.greetingName}>{usuario.nombre}</span>
        </p>
      </header>

      <div className={styles.modeGrid}>
        <button type="button" className={styles.modeCard} onClick={() => alJugar('Partida20')}>
          <span className={styles.modeIcon}>
            <Icono nombre="diana" tam="lg" />
          </span>
          <span className={styles.modeTitle}>Partida de {PREGUNTAS_POR_PARTIDA}</span>
          <span className={styles.modeText}>{PREGUNTAS_POR_PARTIDA} preguntas. Escrita = 3 pts, con opciones = 1 pt.</span>
          <span className={styles.modeCta}>
            Jugar <Icono nombre="flecha" tam="sm" />
          </span>
        </button>
        <button type="button" className={styles.modeCard} onClick={() => alJugar('Supervivencia')}>
          <span className={styles.modeIcon}>
            <Icono nombre="olas" tam="lg" />
          </span>
          <span className={styles.modeTitle}>Modo supervivencia</span>
          <span className={styles.modeText}>
            Con opciones. Una respuesta mal y a la pileta.
            <br />
            ¿Cuántas seguidas aguantás?
          </span>
          <span className={styles.modeCta}>
            Jugar <Icono nombre="flecha" tam="sm" />
          </span>
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div className={styles.tabs} role="tablist" aria-label="Ranking">
            {pestaniaBoton('supervivencia', 'Top supervivencia')}
            {pestaniaBoton('puntaje', `Top ${PREGUNTAS_POR_PARTIDA} preguntas`)}
          </div>
          <button type="button" className={styles.linkButton} onClick={alRecargar} disabled={cargando}>
            <Icono nombre="refrescar" tam="sm" />
            {cargando ? 'Cargando…' : 'Actualizar'}
          </button>
        </div>
        <p className={styles.panelIntro}>
          {sup
            ? 'La mayor cantidad de respuestas correctas seguidas en modo supervivencia. Se muestra la mejor marca de cada persona.'
            : `El mayor puntaje en una partida de ${PREGUNTAS_POR_PARTIDA} preguntas (máximo ${PUNTAJE_MAXIMO}). Se muestra la mejor marca de cada persona.`}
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
          <TablaRanking
            filas={filasSup}
            login={usuario.login}
            columna="Correctas seguidas"
            alVerDetalle={(login) => setDetalle({ login, modo: 'Supervivencia' })}
          />
        ) : (
          <TablaRanking
            filas={filasPuntaje}
            login={usuario.login}
            columna="Puntaje"
            maximo={PUNTAJE_MAXIMO}
            alVerDetalle={(login) => setDetalle({ login, modo: 'Partida20' })}
          />
        )}
      </section>
      {alReiniciar ? <ReiniciarRanking alReiniciar={alReiniciar} /> : null}
      <p className={styles.footnote}>{totalPreguntas} preguntas en el banco · Podés jugar todas las veces que quieras. Tocá un nombre del top para ver sus aciertos por categoría.</p>
      <p className={styles.version}>Versión {VERSION_PAQUETE}</p>
      {detalle && registroDetalle ? (
        <DetalleJugador registro={registroDetalle} modo={detalle.modo} categorias={categorias} alCerrar={cerrarDetalle} />
      ) : null}
    </div>
  );
}
