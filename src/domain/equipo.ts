import type { Intento } from './types';

export interface ConfigEquipo {
  /** Credito de un acierto con opciones (uno escrito vale 1). */
  readonly pesoOpciones: number;
  /** Rondas que se asume que hay que superar para ganar. */
  readonly rondas: number;
  /** Peso del prior bayesiano, en preguntas. */
  readonly pesoPrior: number;
  /** Preguntas respondidas minimas para que alguien entre en el calculo. */
  readonly minimoRespondidas: number;
  /** Representantes por equipo. */
  readonly representantes: number;
}

export const CONFIG_EQUIPO_DEFECTO: ConfigEquipo = {
  pesoOpciones: 0.4,
  rondas: 10,
  pesoPrior: 3,
  minimoRespondidas: 15,
  representantes: 3,
};

export interface PerfilJugador {
  readonly login: string;
  readonly nombre: string;
  readonly equipo: string;
  readonly respondidas: number;
  /** Precision suavizada por categoria, en [0, 1]. */
  readonly precision: Readonly<Record<string, number>>;
  /** Probabilidad de acertar una pregunta al azar (promedio de categorias). */
  readonly p: number;
}

interface Conteo {
  login: string;
  nombre: string;
  equipo: string;
  fecha: string;
  respondidas: number;
  vistas: Record<string, number>;
  credito: Record<string, number>;
}

/** Arma el perfil de cada jugador a partir del detalle de todas sus partidas. */
export function perfiles(
  intentos: readonly Intento[],
  categorias: readonly string[],
  config: ConfigEquipo = CONFIG_EQUIPO_DEFECTO,
): PerfilJugador[] {
  const conteos = new Map<string, Conteo>();
  const globalVistas: Record<string, number> = {};
  const globalCredito: Record<string, number> = {};
  for (const i of intentos) {
    const k = i.jugadorLogin.toLowerCase();
    let c = conteos.get(k);
    if (!c) {
      c = { login: i.jugadorLogin, nombre: i.jugadorNombre, equipo: i.equipo, fecha: i.fecha, respondidas: 0, vistas: {}, credito: {} };
      conteos.set(k, c);
    } else if (i.fecha >= c.fecha) {
      c.fecha = i.fecha;
      c.nombre = i.jugadorNombre;
      c.equipo = i.equipo;
    }
    for (const r of i.detalle) {
      const credito = r.correcta ? (r.modo === 'escrita' ? 1 : config.pesoOpciones) : 0;
      c.respondidas++;
      c.vistas[r.categoria] = (c.vistas[r.categoria] ?? 0) + 1;
      c.credito[r.categoria] = (c.credito[r.categoria] ?? 0) + credito;
      globalVistas[r.categoria] = (globalVistas[r.categoria] ?? 0) + 1;
      globalCredito[r.categoria] = (globalCredito[r.categoria] ?? 0) + credito;
    }
  }
  const suma = (r: Record<string, number>): number => Object.keys(r).reduce((a, k) => a + r[k], 0);
  const totalVistas = suma(globalVistas);
  const totalCredito = suma(globalCredito);
  const mediaGlobal = totalVistas > 0 ? totalCredito / totalVistas : 0.5;
  const prior = (cat: string): number =>
    (globalVistas[cat] ?? 0) > 0 ? globalCredito[cat] / globalVistas[cat] : mediaGlobal;

  return Array.from(conteos.values()).map((c) => {
    const precision: Record<string, number> = {};
    for (const cat of categorias) {
      const v = c.vistas[cat] ?? 0;
      const cr = c.credito[cat] ?? 0;
      precision[cat] = (cr + config.pesoPrior * prior(cat)) / (v + config.pesoPrior);
    }
    const p = categorias.length > 0 ? categorias.reduce((s, cat) => s + precision[cat], 0) / categorias.length : 0;
    return { login: c.login, nombre: c.nombre, equipo: c.equipo, respondidas: c.respondidas, precision, p };
  });
}

/** Probabilidad de sobrevivir sin comodin. */
export function supervivencia(p: number, rondas: number): number {
  return Math.pow(p, rondas);
}

/**
 * Probabilidad de que el comodin acierte cuando el representante falla:
 * promedio de la precision del comodin ponderada por donde falla el representante.
 */
export function aciertoComodin(rep: PerfilJugador, comodin: PerfilJugador, categorias: readonly string[]): number {
  let peso = 0;
  let suma = 0;
  for (const cat of categorias) {
    const falla = 1 - rep.precision[cat];
    peso += falla;
    suma += falla * comodin.precision[cat];
  }
  return peso > 0 ? suma / peso : 0;
}

/**
 * Supervivencia con un uso de comodin: sobrevive sin fallar, o falla exactamente
 * una vez (en cualquiera de las R rondas) y el comodin la salva.
 */
export function supervivenciaConComodin(p: number, q: number, rondas: number): number {
  if (rondas <= 0) return 1;
  return Math.pow(p, rondas) + rondas * Math.pow(p, rondas - 1) * (1 - p) * q;
}

export interface CoberturaCategoria {
  readonly categoria: string;
  /** Representante mas fuerte en la categoria. */
  readonly mejor: string;
  readonly precisionMejor: number;
  /** Precision del comodin en la categoria (null si no hay comodin). */
  readonly precisionComodin: number | null;
  /** El comodin supera al mejor representante en esta categoria. */
  readonly comodinAporta: boolean;
}

export interface PropuestaEquipo {
  readonly representantes: readonly PerfilJugador[];
  readonly comodin: PerfilJugador | null;
  /** Representante que conviene que use el comodin. */
  readonly usaComodin: PerfilJugador | null;
  /** Probabilidad estimada de que al menos uno sobreviva. */
  readonly probabilidad: number;
  readonly cobertura: readonly CoberturaCategoria[];
}

function combinaciones<T>(items: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (items.length < k) return [];
  const [primero, ...resto] = items;
  return [...combinaciones(resto, k - 1).map((c) => [primero, ...c]), ...combinaciones(resto, k)];
}

function evaluar(
  reps: readonly PerfilJugador[],
  comodin: PerfilJugador | null,
  categorias: readonly string[],
  rondas: number,
): { probabilidad: number; usa: PerfilJugador | null } {
  const sinComodin = reps.map((r) => supervivencia(r.p, rondas));
  const perderTodos = (s: number[]): number => s.reduce((acc, x) => acc * (1 - x), 1);
  let mejor = 1 - perderTodos(sinComodin);
  let usa: PerfilJugador | null = null;
  if (comodin) {
    reps.forEach((r, i) => {
      const s = sinComodin.slice();
      s[i] = supervivenciaConComodin(r.p, aciertoComodin(r, comodin, categorias), rondas);
      const prob = 1 - perderTodos(s);
      if (prob > mejor || usa === null) {
        mejor = Math.max(mejor, prob);
        usa = r;
      }
    });
  }
  return { probabilidad: mejor, usa };
}

function cobertura(
  reps: readonly PerfilJugador[],
  comodin: PerfilJugador | null,
  categorias: readonly string[],
): CoberturaCategoria[] {
  return categorias.map((cat) => {
    let mejor = reps[0];
    for (const r of reps) if (r.precision[cat] > mejor.precision[cat]) mejor = r;
    const pc = comodin ? comodin.precision[cat] : null;
    return {
      categoria: cat,
      mejor: mejor.nombre,
      precisionMejor: mejor.precision[cat],
      precisionComodin: pc,
      comodinAporta: pc !== null && pc > mejor.precision[cat],
    };
  });
}

export interface ResultadoEquipo {
  readonly equipo: string;
  readonly propuestas: readonly PropuestaEquipo[];
  /** Integrantes que todavia no respondieron lo minimo. */
  readonly faltanDatos: readonly PerfilJugador[];
}

/**
 * Recomienda representantes y comodin para un equipo/cliente probando todas las
 * combinaciones. Devuelve las mejores `cuantas` propuestas.
 */
export function recomendarEquipo(
  equipo: string,
  todos: readonly PerfilJugador[],
  categorias: readonly string[],
  config: ConfigEquipo = CONFIG_EQUIPO_DEFECTO,
  cuantas = 3,
): ResultadoEquipo {
  const delEquipo = todos.filter((j) => j.equipo.trim().toLowerCase() === equipo.trim().toLowerCase());
  const aptos = delEquipo.filter((j) => j.respondidas >= config.minimoRespondidas);
  const faltanDatos = delEquipo.filter((j) => j.respondidas < config.minimoRespondidas);
  if (aptos.length === 0) return { equipo, propuestas: [], faltanDatos };

  const k = Math.min(config.representantes, aptos.length);
  const propuestas: PropuestaEquipo[] = [];
  for (const reps of combinaciones(aptos, k)) {
    const resto = aptos.filter((j) => reps.indexOf(j) < 0);
    const comodines: (PerfilJugador | null)[] = resto.length > 0 ? resto : [null];
    for (const comodin of comodines) {
      const { probabilidad, usa } = evaluar(reps, comodin, categorias, config.rondas);
      propuestas.push({
        representantes: reps.slice().sort((a, b) => b.p - a.p),
        comodin,
        usaComodin: usa,
        probabilidad,
        cobertura: cobertura(reps, comodin, categorias),
      });
    }
  }
  propuestas.sort((a, b) => b.probabilidad - a.probabilidad);
  return { equipo, propuestas: propuestas.slice(0, cuantas), faltanDatos };
}
