import type { Pregunta } from './types';

const ARTICULOS = /^(el|la|los|las|lo|un|una|unos|unas|the|a|an)\s+/;

/**
 * Forma canonica para comparar: sin tildes, minusculas, sin puntuacion,
 * espacios simples y sin articulo inicial ("La Gioconda" = "gioconda").
 */
export function normalizar(texto: string): string {
  const base = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  // Simbolos sin letras ASCII (por ejemplo "Ω"): se comparan tal cual.
  if (base === '') return texto.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const sinArticulo = base.replace(ARTICULOS, '');
  return sinArticulo === '' ? base : sinArticulo;
}

/** Distancia de Damerau-Levenshtein (transposiciones adyacentes cuentan 1). */
export function distancia(a: string, b: string): number {
  const d: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    d.push([]);
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 || j === 0) {
        d[i].push(i + j);
        continue;
      }
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, d[i - 2][j - 2] + 1);
      }
      d[i].push(v);
    }
  }
  return d[a.length][b.length];
}

const esNumerica = (s: string): boolean => /^[0-9 ]+$/.test(s);

/** Errores de tipeo tolerados segun el largo (sin espacios) del texto mas corto. */
export function tolerancia(largo: number): number {
  if (largo <= 3) return 0;
  if (largo <= 7) return 1;
  return 2;
}

/** Que tan lejos esta la entrada de un texto de referencia (Infinity = no coincide). */
function lejania(entrada: string, referencia: string): number {
  if (entrada === referencia) return 0;
  if (esNumerica(entrada) || esNumerica(referencia)) {
    return entrada.replace(/ /g, '') === referencia.replace(/ /g, '') ? 0 : Infinity;
  }
  // "napoleon bonaparte emperador" contiene "napoleon bonaparte" como palabras enteras.
  if (referencia.length >= 4 && ` ${entrada} `.includes(` ${referencia} `)) return 0;
  const corto = Math.min(entrada.replace(/ /g, '').length, referencia.replace(/ /g, '').length);
  const dist = distancia(entrada, referencia);
  return dist <= tolerancia(corto) ? dist : Infinity;
}

const RELLENO = ['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en'];

/** Saca "de", "del", "la"...: "jose de san martin" = "jose san martin". */
function sinRelleno(t: string): string {
  const util = t.split(' ').filter((w) => RELLENO.indexOf(w) < 0);
  return util.length > 0 ? util.join(' ') : t;
}

/** Plural simple: "ohms" = "ohm", "leones" = "leon", "ohmios" = "ohmio". */
function raizPalabra(w: string): string {
  if (w.length <= 3 || !w.endsWith('s')) return w;
  return w.length > 4 && /[^aeiou]es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
}
const raiz = (t: string): string => t.split(' ').map(raizPalabra).join(' ');

/** Formas equivalentes de lo que escribio la persona: tal cual, sin relleno, en singular. */
function formas(t: string): string[] {
  const lleno = sinRelleno(t);
  return Array.from(new Set([t, lleno, raiz(t), raiz(lleno)]));
}

/**
 * Otras formas validas de escribir una respuesta de varias palabras, ya normalizada:
 * el apellido o el final ("san martin" por "jose de san martin") y el comienzo con 2 palabras o mas
 * ("estados unidos" por "estados unidos de america"). Si una variante tambien se parece a un
 * distractor, esCorrecta no la da por buena.
 */
function variantes(ref: string): string[] {
  const out = [ref];
  if (/[0-9]/.test(ref)) return out;
  const palabras = sinRelleno(ref).split(' ');
  if (palabras.length < 2) return out;
  out.push(palabras.join(' '));
  for (let k = 1; k < palabras.length; k++) {
    const final = palabras.slice(k).join(' ');
    if (final.length >= 4) out.push(final);
  }
  for (let k = 2; k < palabras.length; k++) out.push(palabras.slice(0, k).join(' '));
  return out;
}

function mejorLejania(entrada: string, referencias: readonly string[], conVariantes: boolean): number {
  let mejor = Infinity;
  const fe = formas(entrada);
  for (const r of referencias) {
    const n = normalizar(r);
    for (const v of conVariantes ? variantes(n) : [n]) {
      for (const f of fe) {
        mejor = Math.min(mejor, lejania(f, v));
        if (f !== entrada) mejor = Math.min(mejor, lejania(f, raiz(v)));
      }
    }
  }
  return mejor;
}

/**
 * Corrige una respuesta escrita. Es correcta si se parece lo suficiente a alguna
 * aceptada y no se parece igual o mas a un distractor.
 */
export function esCorrecta(entrada: string, pregunta: Pick<Pregunta, 'respuesta' | 'aceptadas' | 'distractores'>): boolean {
  const e = normalizar(entrada);
  if (e === '') return false;
  const aceptadas = pregunta.aceptadas.length > 0 ? pregunta.aceptadas : [pregunta.respuesta];
  const aDeLaCorrecta = mejorLejania(e, [pregunta.respuesta, ...aceptadas], true);
  if (aDeLaCorrecta === Infinity) return false;
  const aDeDistractor = mejorLejania(e, pregunta.distractores, false);
  return aDeLaCorrecta < aDeDistractor;
}
