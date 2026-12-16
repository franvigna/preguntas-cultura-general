import * as React from 'react';
import { PUNTAJE_MAXIMO, resumir } from '../../../domain/puntaje';
import type { Actualizacion } from '../../../domain/registro';
import type { Categoria, ModoJuego, RespuestaRegistrada } from '../../../domain/types';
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

export function Resultado(props: ResultadoProps): JSX.Element {
  const { modo, respuestas, actualizacion, categorias, guardado, posicion, alJugarDeNuevo, alInicio } = props;
  const r = resumir(respuestas);
  const sup = modo === 'Supervivencia';
  const unidad = sup ? '' : ' pts';
  return (
    <div className={styles.inicio}>
      <section className={`${styles.panel} ${styles.resultado}`}>
        <p className={styles.sobretitulo}>{sup ? '🏊 Modo supervivencia' : '🎯 Partida de 10'}</p>
        {sup ? (
          <>
            <h2 className={styles.numeroGrande}>{r.racha}</h2>
            <p className={styles.bajada}>{r.racha === 1 ? 'respuesta correcta seguida' : 'respuestas correctas seguidas'} antes de caer a la pileta</p>
          </>
        ) : (
          <>
            <h2 className={styles.numeroGrande}>
              {r.puntaje}
              <small>/{PUNTAJE_MAXIMO}</small>
            </h2>
            <p className={styles.bajada}>
              {r.aciertosEscritos} escritas · {r.aciertosOpciones} con opciones · {r.errores} errores
            </p>
          </>
        )}
        {actualizacion ? (
          actualizacion.nuevoRecord ? (
            <p className={styles.record}>
              🏆 {actualizacion.mejorAnterior === null ? '¡Primera marca registrada!' : `¡Nuevo récord personal! (antes: ${actualizacion.mejorAnterior}${unidad})`}
            </p>
          ) : (
            <p className={styles.bajada}>
              Tu mejor marca sigue siendo <b>{sup ? actualizacion.registro.mejorRacha : actualizacion.registro.mejorPuntaje}{unidad}</b>: en el ranking queda tu mejor resultado.
            </p>
          )
        ) : null}
        {posicion !== null ? <p className={styles.posicionRanking}>Estás #{posicion} en el ranking</p> : null}
        <p className={styles.guardado}>
          {guardado === 'guardando' ? 'Guardando resultado…' : guardado === 'ok' ? '✓ Resultado guardado' : '⚠ No se pudo guardar en SharePoint'}
        </p>

        <div className={styles.barrasCategoria}>
          {categorias
            .filter((c) => r.porCategoria[c.id])
            .map((c) => {
              const d = r.porCategoria[c.id];
              return (
                <div key={c.id} className={styles.barraFila}>
                  <span className={styles.barraEtiqueta}>
                    {c.icono} {c.nombre}
                  </span>
                  <span className={styles.barra}>
                    <span style={{ width: `${(d.aciertos / d.total) * 100}%`, background: c.color }} />
                  </span>
                  <span className={styles.num}>
                    {d.aciertos}/{d.total}
                  </span>
                </div>
              );
            })}
        </div>

        <div className={styles.acciones}>
          <button type="button" className={styles.botonPrincipal} onClick={alJugarDeNuevo}>
            Jugar de nuevo
          </button>
          <button type="button" className={styles.botonSecundario} onClick={alInicio}>
            Ver ranking
          </button>
        </div>
      </section>
    </div>
  );
}
