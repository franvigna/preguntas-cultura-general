import { elegir, mezclar } from './random';
import { puntos, PREGUNTAS_POR_PARTIDA } from './puntaje';
import type { ModoJuego, ModoRespuesta, Pregunta, RespuestaRegistrada, Rng } from './types';

export interface EstadoPartida {
  readonly modo: ModoJuego;
  readonly respuestas: readonly RespuestaRegistrada[];
  readonly usadas: readonly string[];
  readonly terminada: boolean;
}

export function nuevaPartida(modo: ModoJuego): EstadoPartida {
  return { modo, respuestas: [], usadas: [], terminada: false };
}

/** Indices de las categorias que todavia tienen preguntas sin usar en esta partida. */
export function categoriasDisponibles(
  categorias: readonly string[],
  banco: readonly Pregunta[],
  usadas: readonly string[],
): number[] {
  const usadasSet = new Set(usadas);
  const conPendientes = new Set(banco.filter((p) => !usadasSet.has(p.id)).map((p) => p.categoria));
  const r: number[] = [];
  categorias.forEach((c, i) => {
    if (conPendientes.has(c)) r.push(i);
  });
  return r;
}

/**
 * Elige una pregunta de la categoria sin repetir dentro de la partida.
 * Prioriza las que el jugador no vio en intentos anteriores; si ya vio todas, recicla.
 */
export function elegirPregunta(
  categoria: string,
  banco: readonly Pregunta[],
  usadas: readonly string[],
  vistasAntes: ReadonlySet<string>,
  rng: Rng,
): Pregunta | null {
  const usadasSet = new Set(usadas);
  const candidatas = banco.filter((p) => p.categoria === categoria && !usadasSet.has(p.id));
  if (candidatas.length === 0) return null;
  const nuevas = candidatas.filter((p) => !vistasAntes.has(p.id));
  return elegir(nuevas.length > 0 ? nuevas : candidatas, rng);
}

/** Respuesta + 3 distractores, mezclados. */
export function armarOpciones(pregunta: Pregunta, rng: Rng): string[] {
  return mezclar([pregunta.respuesta, ...pregunta.distractores.slice(0, 3)], rng);
}

export function registrarRespuesta(
  estado: EstadoPartida,
  pregunta: Pregunta,
  modo: ModoRespuesta,
  correcta: boolean,
  hayMasPreguntas = true,
): EstadoPartida {
  if (estado.terminada) return estado;
  const respuesta: RespuestaRegistrada = {
    id: pregunta.id,
    categoria: pregunta.categoria,
    modo,
    correcta,
    puntos: puntos(modo, correcta),
  };
  const respuestas = [...estado.respuestas, respuesta];
  const terminada =
    !hayMasPreguntas ||
    (estado.modo === 'Partida20' ? respuestas.length >= PREGUNTAS_POR_PARTIDA : !correcta);
  return { ...estado, respuestas, usadas: [...estado.usadas, pregunta.id], terminada };
}

/** Pregunta n de un total (Infinity en supervivencia). */
export function totalPreguntas(modo: ModoJuego): number {
  return modo === 'Partida20' ? PREGUNTAS_POR_PARTIDA : Infinity;
}
