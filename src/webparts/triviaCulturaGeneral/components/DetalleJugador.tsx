import * as React from 'react';
import { PREGUNTAS_POR_PARTIDA, PUNTAJE_MAXIMO } from '../../../domain/puntaje';
import type { Categoria, ModoJuego, RegistroJugador } from '../../../domain/types';
import { Icono, IconoCategoria } from './Iconos';
import { Modal } from './Modal';
import styles from './Trivia.module.scss';

export interface DetalleJugadorProps {
  registro: RegistroJugador;
  modo: ModoJuego;
  categorias: readonly Categoria[];
  alCerrar(): void;
}

const porcentaje = (bien: number, total: number): number => (total > 0 ? Math.round((bien / total) * 100) : 0);

/** Popup con el porcentaje de aciertos por categoría de una persona, en el modo del top abierto. */
export function DetalleJugador(props: DetalleJugadorProps): JSX.Element {
  const { registro, modo, categorias, alCerrar } = props;
  const sup = modo === 'Supervivencia';
  const datos = sup ? registro.categoriasSupervivencia : registro.categoriasPartida;
  const intentos = sup ? registro.intentosSupervivencia : registro.intentosPartida;
  const hayDatos = categorias.some((c) => (datos[c.id]?.total ?? 0) > 0);
  const refCerrar = React.useRef<HTMLButtonElement>(null);
  const idTitulo = 'trivia-detalle-titulo';

  return (
    <Modal tituloId={idTitulo} foco={refCerrar} alCerrar={alCerrar}>
        <div className={styles.modalHead}>
          <div>
            <p className={styles.modalEyebrow}>{sup ? 'Top supervivencia' : `Top ${PREGUNTAS_POR_PARTIDA} preguntas`}</p>
            <h2 id={idTitulo} className={styles.modalTitle}>
              {registro.nombre}
            </h2>
          </div>
          <button ref={refCerrar} type="button" className={styles.modalClose} aria-label="Cerrar detalle" onClick={alCerrar}>
            <Icono nombre="cruz" tam="sm" />
          </button>
        </div>

        <dl className={styles.modalStats}>
          <div>
            <dt>{sup ? 'Mejor racha' : 'Mejor puntaje'}</dt>
            <dd>
              {sup ? registro.mejorRacha : registro.mejorPuntaje}
              {sup ? null : <span className={styles.scoreMax}>/{PUNTAJE_MAXIMO}</span>}
            </dd>
          </div>
          <div>
            <dt>Partidas</dt>
            <dd>{intentos}</dd>
          </div>
        </dl>

        <p className={styles.catTitle}>Aciertos por categoría</p>
        {hayDatos ? (
          <>
            <ul className={styles.detailList}>
              {categorias.map((c) => {
                const d = datos[c.id];
                const total = d?.total ?? 0;
                const bien = d?.bien ?? 0;
                const pct = porcentaje(bien, total);
                const texto = total > 0 ? `${c.nombre}: ${bien} de ${total} correctas (${pct}%)` : `${c.nombre}: sin preguntas respondidas`;
                return (
                  <li key={c.id} className={styles.detailRow} title={texto}>
                    <span className={styles.catIcon}>
                      <IconoCategoria id={c.id} />
                    </span>
                    <span className={styles.detailName}>{c.nombre}</span>
                    <span className={styles.detailTrack} aria-hidden="true">
                      {total > 0 ? <span className={styles.detailFill} style={{ width: `${Math.max(pct, 2)}%` }} /> : null}
                    </span>
                    <span className={styles.detailValue}>
                      {total > 0 ? (
                        <>
                          <span className={styles.detailPct}>{pct}%</span>
                          <span className={styles.detailCount}>
                            {bien}/{total}
                          </span>
                        </>
                      ) : (
                        <span className={styles.detailCount}>Sin datos</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className={styles.modalNote}>Suma todas sus partidas de {sup ? 'supervivencia' : `${PREGUNTAS_POR_PARTIDA} preguntas`}.</p>
          </>
        ) : (
          <p className={styles.modalEmpty}>
            Todavía no hay datos por categoría. Se empiezan a registrar desde esta versión, en la próxima partida de este modo.
          </p>
        )}
    </Modal>
  );
}
