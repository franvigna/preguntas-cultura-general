import * as React from 'react';
import { PREGUNTAS_POR_PARTIDA, PUNTAJE_MAXIMO, resumir } from '../../../domain/puntaje';
import type { Actualizacion } from '../../../domain/registro';
import type { Categoria, ModoJuego, RespuestaRegistrada } from '../../../domain/types';
import { Icono, IconoCategoria } from './Iconos';
import styles from './Trivia.module.scss';

export type EstadoGuardado = 'guardando' | 'ok' | 'error';

export interface ResultadoProps {
  modo: ModoJuego;
  respuestas: readonly RespuestaRegistrada[];
  /** Como quedo el registro de la persona (null mientras se guarda o si fallo). */
  actualizacion: Actualizacion | null;
  categorias: readonly Categoria[];
  guardado: EstadoGuardado;
  posicion: number | null;
  alJugarDeNuevo(): void;
  alInicio(): void;
}

/** Tono de la barra según el porcentaje de aciertos: más oscuro cuanto mejor. */
function tonoBarra(proporcion: number): string {
  if (proporcion >= 1) return '#A8CF45';
  if (proporcion >= 0.6) return '#C0DD78';
  return '#D6EAA8';
}

function EstadoDelGuardado(props: { guardado: EstadoGuardado }): JSX.Element {
  if (props.guardado === 'guardando') {
    return (
      <span className={styles.saveStatus}>
        <span className={styles.spinner} aria-hidden="true" />
        Guardando resultado…
      </span>
    );
  }
  if (props.guardado === 'ok') {
    return (
      <span className={`${styles.saveStatus} ${styles.saveOk}`}>
        <Icono nombre="check" />
        Resultado guardado
      </span>
    );
  }
  return (
    <span className={`${styles.saveStatus} ${styles.saveError}`} role="alert">
      <Icono nombre="alerta" />
      No se pudo guardar en SharePoint
    </span>
  );
}

export function Resultado(props: ResultadoProps): JSX.Element {
  const { modo, respuestas, actualizacion, categorias, guardado, posicion, alJugarDeNuevo, alInicio } = props;
  const r = resumir(respuestas);
  const sup = modo === 'Supervivencia';
  const unidad = sup ? '' : ' pts';
  const conDatos = categorias.filter((c) => r.porCategoria[c.id]);

  return (
    <div className={styles.webpartNarrow}>
      <section className={styles.resultCard}>
        <span className={`${styles.modeChip} ${styles.resultMode}`}>
          <Icono nombre={sup ? 'olas' : 'diana'} />
          {sup ? 'Supervivencia' : `Partida de ${PREGUNTAS_POR_PARTIDA}`}
        </span>
        {sup ? (
          <>
            <p className={styles.resultBig}>{r.racha}</p>
            <p className={styles.resultSub}>
              {r.racha === 1 ? 'respuesta correcta seguida' : 'respuestas correctas seguidas'} antes de caer a la pileta
            </p>
          </>
        ) : (
          <>
            <p className={styles.resultBig}>
              {r.puntaje}
              <span className={styles.resultUnit}>/{PUNTAJE_MAXIMO}</span>
            </p>
            <p className={styles.resultSub}>
              {r.aciertosEscritos} escritas · {r.aciertosOpciones} con opciones · {r.errores} errores
            </p>
          </>
        )}

        {actualizacion ? (
          <div>
            {actualizacion.nuevoRecord ? (
              <span className={styles.recordBadge}>
                <Icono nombre="trofeo" />
                {actualizacion.mejorAnterior === null
                  ? '¡Primera marca registrada!'
                  : `¡Nuevo récord personal! (antes: ${actualizacion.mejorAnterior}${unidad})`}
              </span>
            ) : (
              <span className={`${styles.recordBadge} ${styles.recordBadgeNeutral}`}>
                Tu mejor marca sigue siendo {sup ? actualizacion.registro.mejorRacha : actualizacion.registro.mejorPuntaje}
                {unidad}: en el ranking queda tu mejor resultado.
              </span>
            )}
          </div>
        ) : null}

        {posicion !== null ? (
          <p className={styles.rankLine}>
            Estás <span className={styles.rankLineNum}>#{posicion}</span> en el ranking
          </p>
        ) : null}
        <div>
          <EstadoDelGuardado guardado={guardado} />
        </div>

        {conDatos.length > 0 ? (
          <div className={styles.catSection}>
            <p className={styles.catTitle}>Aciertos por categoría</p>
            <div className={styles.catList}>
              {conDatos.map((c) => {
                const d = r.porCategoria[c.id];
                const proporcion = d.aciertos / d.total;
                return (
                  <div key={c.id} className={styles.catRow}>
                    <span className={styles.catIcon}>
                      <IconoCategoria id={c.id} />
                    </span>
                    <span className={styles.catName}>{c.corto}</span>
                    <span className={styles.catTrack} aria-hidden="true">
                      <span className={styles.catFill} style={{ width: `${proporcion * 100}%`, background: tonoBarra(proporcion) }} />
                    </span>
                    <span className={styles.catScore}>
                      {d.aciertos}/{d.total}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className={styles.resultActions}>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnLg}`} onClick={alJugarDeNuevo}>
            Jugar de nuevo
          </button>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnLg}`} onClick={alInicio}>
            Ver ranking
          </button>
        </div>
      </section>
    </div>
  );
}
