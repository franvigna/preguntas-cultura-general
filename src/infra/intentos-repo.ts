import type { Intento } from '../domain/types';

/** Donde se guardan y leen las partidas terminadas. */
export interface IntentosRepositorio {
  guardar(intento: Intento): Promise<void>;
  listarTodos(): Promise<Intento[]>;
}

/** Implementacion en memoria (workbench local o si SharePoint falla). */
export class IntentosEnMemoria implements IntentosRepositorio {
  private readonly intentos: Intento[] = [];
  public async guardar(intento: Intento): Promise<void> {
    this.intentos.push(intento);
  }
  public async listarTodos(): Promise<Intento[]> {
    return this.intentos.slice();
  }
}
