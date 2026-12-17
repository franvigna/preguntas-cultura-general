/** Generador de numeros en [0, 1). Se inyecta para que el dominio sea determinista en tests. */
export type Rng = () => number;

export interface Categoria {
  readonly id: string;
  readonly nombre: string;
  /** Nombre corto para la ruleta. */
  readonly corto: string;
  readonly color: string;
  readonly icono: string;
}

export type Dificultad = 1 | 2 | 3;

export interface Pregunta {
  readonly id: string;
  readonly categoria: string;
  readonly pregunta: string;
  readonly respuesta: string;
  readonly aceptadas: readonly string[];
  readonly distractores: readonly string[];
  readonly dificultad: Dificultad;
  /** No se puede responder escribiendo (definiciones largas): solo sale en supervivencia. */
  readonly soloOpciones?: boolean;
}

/** Como se respondio: escribiendo (3 pts) o eligiendo entre opciones (1 pt). */
export type ModoRespuesta = 'escrita' | 'opciones';

/** Tipo de partida: 'Partida20' es la partida de 20 preguntas. */
export type ModoJuego = 'Partida20' | 'Supervivencia';

export interface RespuestaRegistrada {
  readonly id: string;
  readonly categoria: string;
  readonly modo: ModoRespuesta;
  readonly correcta: boolean;
  readonly puntos: number;
}

/** Respuestas correctas y respondidas por id de categoria. */
export type AciertosPorCategoria = Readonly<Record<string, { readonly bien: number; readonly total: number }>>;

/** Lo que deja una partida terminada. */
export interface ResultadoPartida {
  readonly modo: ModoJuego;
  /** Puntaje de la partida de 20 (escrita = 3, opciones = 1). */
  readonly puntaje: number;
  /** Respuestas correctas seguidas desde el inicio. */
  readonly racha: number;
  /** ISO 8601. */
  readonly fecha: string;
  /** Aciertos de esta partida por categoria (se suman al acumulado de la persona). */
  readonly porCategoria?: AciertosPorCategoria;
}

/**
 * Una fila por persona: su mejor puntaje en la partida de 20 y su mejor racha de supervivencia.
 * Los "mejor" solo se reescriben cuando se superan; los intentos se suman siempre.
 */
export interface RegistroJugador {
  readonly login: string;
  readonly nombre: string;
  readonly mejorPuntaje: number;
  readonly intentosPartida: number;
  /** ISO 8601 de cuando logro su mejor puntaje (desempate: quien lo logro primero). */
  readonly fechaMejorPuntaje: string | null;
  readonly mejorRacha: number;
  readonly intentosSupervivencia: number;
  readonly fechaMejorRacha: string | null;
  /** Acumulado de todas sus partidas de 20, por categoria. */
  readonly categoriasPartida: AciertosPorCategoria;
  /** Acumulado de todas sus partidas de supervivencia, por categoria. */
  readonly categoriasSupervivencia: AciertosPorCategoria;
}
