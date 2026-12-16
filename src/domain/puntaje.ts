import type { ModoRespuesta, RespuestaRegistrada } from './types';

export const PUNTOS_ESCRITA = 3;
export const PUNTOS_OPCIONES = 1;
export const PREGUNTAS_POR_PARTIDA = 10;
export const PUNTAJE_MAXIMO = PREGUNTAS_POR_PARTIDA * PUNTOS_ESCRITA;

export function puntos(modo: ModoRespuesta, correcta: boolean): number {
  if (!correcta) return 0;
  return modo === 'escrita' ? PUNTOS_ESCRITA : PUNTOS_OPCIONES;
}

export interface Resumen {
  readonly puntaje: number;
  /** Aciertos consecutivos desde el inicio (en supervivencia, hasta el primer error). */
  readonly racha: number;
  readonly aciertosEscritos: number;
  readonly aciertosOpciones: number;
  readonly errores: number;
  readonly porCategoria: Readonly<Record<string, { readonly puntos: number; readonly aciertos: number; readonly total: number }>>;
}

export function resumir(respuestas: readonly RespuestaRegistrada[]): Resumen {
  let puntaje = 0;
  let racha = 0;
  let cortada = false;
  let aciertosEscritos = 0;
  let aciertosOpciones = 0;
  let errores = 0;
  const porCategoria: Record<string, { puntos: number; aciertos: number; total: number }> = {};
  for (const r of respuestas) {
    puntaje += r.puntos;
    if (r.correcta) {
      if (!cortada) racha++;
      if (r.modo === 'escrita') aciertosEscritos++;
      else aciertosOpciones++;
    } else {
      cortada = true;
      errores++;
    }
    const c = porCategoria[r.categoria] ?? { puntos: 0, aciertos: 0, total: 0 };
    porCategoria[r.categoria] = {
      puntos: c.puntos + r.puntos,
      aciertos: c.aciertos + (r.correcta ? 1 : 0),
      total: c.total + 1,
    };
  }
  return { puntaje, racha, aciertosEscritos, aciertosOpciones, errores, porCategoria };
}
