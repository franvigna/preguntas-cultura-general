import { PREGUNTAS_POR_PARTIDA } from './puntaje';
import type { Intento } from './types';

export interface FilaRanking {
  readonly login: string;
  readonly nombre: string;
  readonly equipo: string;
  readonly mejor: number;
  readonly intentos: number;
  readonly promedio: number;
  readonly fechaMejor: string;
}

interface Acumulado {
  login: string;
  nombre: string;
  equipo: string;
  mejor: Intento;
  intentos: number;
  suma: number;
  fechaUltimo: string;
}

const clave = (i: Intento): string => i.jugadorLogin.toLowerCase();

function agrupar(
  intentos: readonly Intento[],
  valor: (i: Intento) => number,
  esMejor: (a: Intento, b: Intento) => boolean,
): Acumulado[] {
  const porJugador = new Map<string, Acumulado>();
  for (const i of intentos) {
    const k = clave(i);
    const a = porJugador.get(k);
    if (!a) {
      porJugador.set(k, {
        login: i.jugadorLogin,
        nombre: i.jugadorNombre,
        equipo: i.equipo,
        mejor: i,
        intentos: 1,
        suma: valor(i),
        fechaUltimo: i.fecha,
      });
      continue;
    }
    a.intentos++;
    a.suma += valor(i);
    if (esMejor(i, a.mejor)) a.mejor = i;
    // Nombre y equipo: los del intento mas reciente.
    if (i.fecha >= a.fechaUltimo) {
      a.fechaUltimo = i.fecha;
      a.nombre = i.jugadorNombre;
      a.equipo = i.equipo;
    }
  }
  return Array.from(porJugador.values());
}

/** Desempate: mejor puntaje, mas aciertos escritos, el que lo logro primero. */
function mejorPartida(a: Intento, b: Intento): boolean {
  if (a.puntaje !== b.puntaje) return a.puntaje > b.puntaje;
  if (a.aciertosEscritos !== b.aciertosEscritos) return a.aciertosEscritos > b.aciertosEscritos;
  return a.fecha < b.fecha;
}

function mejorRacha(a: Intento, b: Intento): boolean {
  if (a.racha !== b.racha) return a.racha > b.racha;
  if (a.aciertosEscritos !== b.aciertosEscritos) return a.aciertosEscritos > b.aciertosEscritos;
  return a.fecha < b.fecha;
}

function aFilas(
  acumulados: Acumulado[],
  valor: (i: Intento) => number,
  esMejor: (a: Intento, b: Intento) => boolean,
): FilaRanking[] {
  return acumulados
    .sort((x, y) => (esMejor(x.mejor, y.mejor) ? -1 : esMejor(y.mejor, x.mejor) ? 1 : 0))
    .map((a) => ({
      login: a.login,
      nombre: a.nombre,
      equipo: a.equipo,
      mejor: valor(a.mejor),
      intentos: a.intentos,
      promedio: Math.round((a.suma / a.intentos) * 10) / 10,
      fechaMejor: a.mejor.fecha,
    }));
}

/**
 * Ranking de la partida de 10 preguntas: mejor puntaje por persona.
 * Se ignoran las partidas viejas de 20 preguntas para que el puntaje sea comparable.
 */
export function rankingPuntaje(intentos: readonly Intento[]): FilaRanking[] {
  const valor = (i: Intento): number => i.puntaje;
  const p20 = intentos.filter((i) => i.modo === 'Partida20' && i.detalle.length <= PREGUNTAS_POR_PARTIDA);
  return aFilas(agrupar(p20, valor, mejorPartida), valor, mejorPartida);
}

/** Ranking de supervivencia: mejor racha por persona. */
export function rankingSupervivencia(intentos: readonly Intento[]): FilaRanking[] {
  const valor = (i: Intento): number => i.racha;
  const sup = intentos.filter((i) => i.modo === 'Supervivencia');
  return aFilas(agrupar(sup, valor, mejorRacha), valor, mejorRacha);
}

/** Equipos/clientes distintos que aparecen en los intentos, ordenados. */
export function equiposConocidos(intentos: readonly Intento[]): string[] {
  const vistos = new Map<string, string>();
  for (const i of intentos) {
    const nombre = i.equipo.trim();
    if (nombre !== '' && !vistos.has(nombre.toLowerCase())) vistos.set(nombre.toLowerCase(), nombre);
  }
  return Array.from(vistos.values()).sort((a, b) => a.localeCompare(b, 'es'));
}
