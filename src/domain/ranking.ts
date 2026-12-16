import type { RegistroJugador } from './types';

export interface FilaRanking {
  readonly login: string;
  readonly nombre: string;
  readonly equipo: string;
  readonly mejor: number;
  readonly intentos: number;
  readonly fechaMejor: string;
}

function ordenar(filas: FilaRanking[]): FilaRanking[] {
  // Mejor marca primero; a igual marca, quien la logro antes.
  return filas.sort((a, b) => b.mejor - a.mejor || (a.fechaMejor < b.fechaMejor ? -1 : a.fechaMejor > b.fechaMejor ? 1 : 0));
}

/** Top de la partida de 10 preguntas: el mejor puntaje de cada persona. */
export function rankingPuntaje(registros: readonly RegistroJugador[]): FilaRanking[] {
  return ordenar(
    registros
      .filter((r) => r.intentosPartida > 0)
      .map((r) => ({
        login: r.login,
        nombre: r.nombre,
        equipo: r.equipo,
        mejor: r.mejorPuntaje,
        intentos: r.intentosPartida,
        fechaMejor: r.fechaMejorPuntaje ?? '',
      })),
  );
}

/** Top de supervivencia: la mayor cantidad de respuestas correctas seguidas de cada persona. */
export function rankingSupervivencia(registros: readonly RegistroJugador[]): FilaRanking[] {
  return ordenar(
    registros
      .filter((r) => r.intentosSupervivencia > 0)
      .map((r) => ({
        login: r.login,
        nombre: r.nombre,
        equipo: r.equipo,
        mejor: r.mejorRacha,
        intentos: r.intentosSupervivencia,
        fechaMejor: r.fechaMejorRacha ?? '',
      })),
  );
}

/** Equipos/clientes distintos cargados, ordenados (mayusculas unificadas). */
export function equiposConocidos(registros: readonly RegistroJugador[]): string[] {
  const vistos = new Map<string, string>();
  for (const r of registros) {
    const nombre = r.equipo.trim();
    if (nombre !== '' && !vistos.has(nombre.toLowerCase())) vistos.set(nombre.toLowerCase(), nombre);
  }
  return Array.from(vistos.values()).sort((a, b) => a.localeCompare(b, 'es'));
}
