import type { AciertosPorCategoria, RegistroJugador, RespuestaRegistrada, ResultadoPartida } from './types';

export interface Jugador {
  readonly login: string;
  readonly nombre: string;
}

export interface Actualizacion {
  readonly registro: RegistroJugador;
  /** El resultado supero la mejor marca anterior (o es la primera). */
  readonly nuevoRecord: boolean;
  /** Mejor marca anterior en ese modo (null si es su primer intento en el modo). */
  readonly mejorAnterior: number | null;
}

export function registroVacio(j: Jugador): RegistroJugador {
  return {
    login: j.login,
    nombre: j.nombre,
    mejorPuntaje: 0,
    intentosPartida: 0,
    fechaMejorPuntaje: null,
    mejorRacha: 0,
    intentosSupervivencia: 0,
    fechaMejorRacha: null,
    categoriasPartida: {},
    categoriasSupervivencia: {},
  };
}

/** Aciertos por categoria de una partida. */
export function aciertosPorCategoria(respuestas: readonly RespuestaRegistrada[]): AciertosPorCategoria {
  const r: Record<string, { bien: number; total: number }> = {};
  for (const x of respuestas) {
    const c = r[x.categoria] ?? { bien: 0, total: 0 };
    r[x.categoria] = { bien: c.bien + (x.correcta ? 1 : 0), total: c.total + 1 };
  }
  return r;
}

export function sumarCategorias(a: AciertosPorCategoria, b: AciertosPorCategoria | undefined): AciertosPorCategoria {
  if (!b) return a;
  const r: Record<string, { bien: number; total: number }> = { ...a };
  for (const cat of Object.keys(b)) {
    const v = b[cat];
    const c = r[cat] ?? { bien: 0, total: 0 };
    r[cat] = { bien: c.bien + v.bien, total: c.total + v.total };
  }
  return r;
}

/**
 * Aplica una partida al registro de la persona: suma el intento y reescribe la mejor marca
 * del modo solo si la supera (empatar no la reescribe, asi se conserva la fecha original).
 */
export function actualizarRegistro(previo: RegistroJugador | null, jugador: Jugador, r: ResultadoPartida): Actualizacion {
  const base = { ...(previo ?? registroVacio(jugador)), nombre: jugador.nombre };
  if (r.modo === 'Supervivencia') {
    const primero = base.intentosSupervivencia === 0;
    const supera = primero || r.racha > base.mejorRacha;
    return {
      registro: {
        ...base,
        intentosSupervivencia: base.intentosSupervivencia + 1,
        mejorRacha: supera ? r.racha : base.mejorRacha,
        fechaMejorRacha: supera ? r.fecha : base.fechaMejorRacha,
        categoriasSupervivencia: sumarCategorias(base.categoriasSupervivencia, r.porCategoria),
      },
      nuevoRecord: supera,
      mejorAnterior: primero ? null : base.mejorRacha,
    };
  }
  const primero = base.intentosPartida === 0;
  const supera = primero || r.puntaje > base.mejorPuntaje;
  return {
    registro: {
      ...base,
      intentosPartida: base.intentosPartida + 1,
      mejorPuntaje: supera ? r.puntaje : base.mejorPuntaje,
      fechaMejorPuntaje: supera ? r.fecha : base.fechaMejorPuntaje,
      categoriasPartida: sumarCategorias(base.categoriasPartida, r.porCategoria),
    },
    nuevoRecord: supera,
    mejorAnterior: primero ? null : base.mejorPuntaje,
  };
}
