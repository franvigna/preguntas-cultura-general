import { actualizarRegistro, type Actualizacion, type Jugador } from '../domain/registro';
import type { RegistroJugador, ResultadoPartida } from '../domain/types';

/** Donde vive el registro de cada persona (una fila por persona). */
export interface RankingRepositorio {
  listar(): Promise<RegistroJugador[]>;
  /** Lee el registro de la persona, aplica la partida y lo guarda. */
  registrarResultado(jugador: Jugador, resultado: ResultadoPartida): Promise<Actualizacion>;
}

/** Implementacion en memoria (tests, o si SharePoint no esta disponible). */
export class RankingEnMemoria implements RankingRepositorio {
  private readonly registros = new Map<string, RegistroJugador>();

  public async listar(): Promise<RegistroJugador[]> {
    return Array.from(this.registros.values());
  }

  public async registrarResultado(jugador: Jugador, resultado: ResultadoPartida): Promise<Actualizacion> {
    const clave = jugador.login.toLowerCase();
    const act = actualizarRegistro(this.registros.get(clave) ?? null, jugador, resultado);
    this.registros.set(clave, act.registro);
    return act;
  }
}
