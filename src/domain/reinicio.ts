import type { RegistroJugador } from './types';

/** Qué parte del ranking se reinicia. */
export type AlcanceReinicio = 'partida' | 'supervivencia' | 'todo';

/**
 * Cómo queda el registro de una persona después de reiniciar.
 * Devuelve null cuando la fila ya no tiene datos de ningún modo y conviene borrarla.
 */
export function reiniciarRegistro(r: RegistroJugador, alcance: AlcanceReinicio): RegistroJugador | null {
  if (alcance === 'todo') return null;
  if (alcance === 'partida') {
    if (r.intentosSupervivencia === 0) return null;
    return { ...r, mejorPuntaje: 0, intentosPartida: 0, fechaMejorPuntaje: null, categoriasPartida: {} };
  }
  if (r.intentosPartida === 0) return null;
  return { ...r, mejorRacha: 0, intentosSupervivencia: 0, fechaMejorRacha: null, categoriasSupervivencia: {} };
}

/**
 * Indica si alguna identidad del usuario (email o loginName de SharePoint, por ejemplo
 * "i:0#.f|membership|persona@dominio.com") figura en la lista de administradores configurada:
 * emails separados por coma, punto y coma o espacios. Sin configuración no hay administradores.
 */
export function esAdministrador(identidades: ReadonlyArray<string | undefined>, configuracion: string | undefined): boolean {
  const admins = (configuracion ?? '')
    .split(/[\s,;]+/)
    .map((a) => a.trim().toLowerCase())
    .filter((a) => a !== '');
  if (admins.length === 0) return false;
  return identidades.some((id) => {
    const x = (id ?? '').trim().toLowerCase();
    return x !== '' && admins.some((a) => x === a || x.endsWith(`|${a}`));
  });
}
