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

/** Tipo de partida. 'Partida20' es el valor historico guardado en la lista (hoy la partida es de 10). */
export type ModoJuego = 'Partida20' | 'Supervivencia';

export interface RespuestaRegistrada {
  readonly id: string;
  readonly categoria: string;
  readonly modo: ModoRespuesta;
  readonly correcta: boolean;
  readonly puntos: number;
}

/** Una partida terminada, tal como se guarda en la lista de SharePoint. */
export interface Intento {
  readonly jugadorLogin: string;
  readonly jugadorNombre: string;
  readonly equipo: string;
  readonly modo: ModoJuego;
  readonly puntaje: number;
  readonly racha: number;
  readonly aciertosEscritos: number;
  readonly aciertosOpciones: number;
  readonly errores: number;
  readonly duracionSeg: number;
  readonly detalle: readonly RespuestaRegistrada[];
  /** ISO 8601. */
  readonly fecha: string;
}
