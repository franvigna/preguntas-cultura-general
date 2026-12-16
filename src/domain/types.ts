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
}

/** Como se respondio: escribiendo (3 pts) o eligiendo entre opciones (1 pt). */
export type ModoRespuesta = 'escrita' | 'opciones';

/** Tipo de partida. 'Partida20' es un nombre historico: hoy la partida es de 10 preguntas. */
export type ModoJuego = 'Partida20' | 'Supervivencia';

export interface RespuestaRegistrada {
  readonly id: string;
  readonly categoria: string;
  readonly modo: ModoRespuesta;
  readonly correcta: boolean;
  readonly puntos: number;
}

/** Lo que deja una partida terminada. */
export interface ResultadoPartida {
  readonly modo: ModoJuego;
  /** Puntaje de la partida de 10 (escrita = 3, opciones = 1). */
  readonly puntaje: number;
  /** Respuestas correctas seguidas desde el inicio. */
  readonly racha: number;
  /** ISO 8601. */
  readonly fecha: string;
}

/**
 * Una fila por persona: su mejor puntaje en la partida de 10 y su mejor racha de supervivencia.
 * Los "mejor" solo se reescriben cuando se superan; los intentos se suman siempre.
 */
export interface RegistroJugador {
  readonly login: string;
  readonly nombre: string;
  readonly equipo: string;
  readonly mejorPuntaje: number;
  readonly intentosPartida: number;
  /** ISO 8601 de cuando logro su mejor puntaje (desempate: quien lo logro primero). */
  readonly fechaMejorPuntaje: string | null;
  readonly mejorRacha: number;
  readonly intentosSupervivencia: number;
  readonly fechaMejorRacha: string | null;
}
