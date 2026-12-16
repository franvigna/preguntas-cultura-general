/** Preferencias del jugador en este navegador: equipo elegido y preguntas ya vistas. */
const PREFIJO = 'trivia-cg';

function leer(clave: string): string | null {
  try {
    return window.localStorage.getItem(`${PREFIJO}:${clave}`);
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: string): void {
  try {
    window.localStorage.setItem(`${PREFIJO}:${clave}`, valor);
  } catch {
    // Sin localStorage (modo privado estricto): se sigue sin recordar.
  }
}

export function leerEquipo(login: string): string {
  return leer(`equipo:${login}`) ?? '';
}

export function guardarEquipo(login: string, equipo: string): void {
  escribir(`equipo:${login}`, equipo);
}

export function leerVistas(login: string): Set<string> {
  const v = leer(`vistas:${login}`);
  if (!v) return new Set();
  try {
    const arr: unknown = JSON.parse(v);
    return new Set(Array.isArray(arr) ? (arr as string[]) : []);
  } catch {
    return new Set();
  }
}

export function agregarVistas(login: string, ids: readonly string[]): void {
  const vistas = leerVistas(login);
  for (const id of ids) vistas.add(id);
  escribir(`vistas:${login}`, JSON.stringify(Array.from(vistas)));
}

export function reiniciarVistas(login: string): void {
  escribir(`vistas:${login}`, '[]');
}
