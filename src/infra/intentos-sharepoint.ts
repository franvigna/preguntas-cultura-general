import { spfi, SPFI, SPFx } from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import '@pnp/sp/items';
import '@pnp/sp/fields';
import type { WebPartContext } from '@microsoft/sp-webpart-base';
import type { Intento, ModoJuego, RespuestaRegistrada } from '../domain/types';
import type { IntentosRepositorio } from './intentos-repo';

export const LISTA_INTENTOS = 'TriviaIntentos';

interface FilaLista {
  Title: string | null;
  JugadorLogin: string | null;
  Equipo: string | null;
  Modo: string | null;
  Puntaje: number | null;
  Racha: number | null;
  AciertosEscritos: number | null;
  AciertosOpciones: number | null;
  Errores: number | null;
  DuracionSeg: number | null;
  Detalle: string | null;
  Created: string;
}

const CAMPOS = [
  'Title', 'JugadorLogin', 'Equipo', 'Modo', 'Puntaje', 'Racha', 'AciertosEscritos',
  'AciertosOpciones', 'Errores', 'DuracionSeg', 'Detalle', 'Created',
];

function parsearDetalle(texto: string | null): RespuestaRegistrada[] {
  if (!texto) return [];
  try {
    const v: unknown = JSON.parse(texto);
    return Array.isArray(v) ? (v as RespuestaRegistrada[]) : [];
  } catch {
    return [];
  }
}

export function filaAIntento(f: FilaLista): Intento {
  const modo: ModoJuego = f.Modo === 'Supervivencia' ? 'Supervivencia' : 'Partida20';
  return {
    jugadorLogin: f.JugadorLogin ?? f.Title ?? '?',
    jugadorNombre: f.Title ?? f.JugadorLogin ?? '?',
    equipo: f.Equipo ?? '',
    modo,
    puntaje: f.Puntaje ?? 0,
    racha: f.Racha ?? 0,
    aciertosEscritos: f.AciertosEscritos ?? 0,
    aciertosOpciones: f.AciertosOpciones ?? 0,
    errores: f.Errores ?? 0,
    duracionSeg: f.DuracionSeg ?? 0,
    detalle: parsearDetalle(f.Detalle),
    fecha: f.Created,
  };
}

/** Guarda cada partida como un item de la lista TriviaIntentos del sitio actual. */
export class IntentosSharePoint implements IntentosRepositorio {
  private readonly sp: SPFI;

  public constructor(context: WebPartContext, private readonly nombreLista: string = LISTA_INTENTOS) {
    this.sp = spfi().using(SPFx(context));
  }

  /**
   * Verifica que la lista exista. Normalmente la crea el paquete al instalar la app;
   * si no existe (por ejemplo, probando en el workbench), intenta crearla con sus columnas.
   * Lanza error si no existe y no hay permisos para crearla.
   */
  public async asegurarLista(): Promise<void> {
    const listas = this.sp.web.lists;
    try {
      await listas.getByTitle(this.nombreLista).select('Id')();
      return;
    } catch {
      // No existe: se intenta crear.
    }
    const { list } = await listas.ensure(this.nombreLista, 'Partidas de la Trivia de Cultura General (CircoFest 2026)', 100);
    const campos = list.fields;
    await campos.addText('JugadorLogin', { MaxLength: 255 });
    await campos.addText('Equipo', { MaxLength: 255 });
    await campos.addChoice('Modo', { Choices: ['Partida20', 'Supervivencia'] });
    for (const n of ['Puntaje', 'Racha', 'AciertosEscritos', 'AciertosOpciones', 'Errores', 'DuracionSeg']) {
      await campos.addNumber(n);
    }
    await campos.addMultilineText('Detalle', { NumberOfLines: 6, RichText: false });
  }

  public async guardar(i: Intento): Promise<void> {
    await this.sp.web.lists.getByTitle(this.nombreLista).items.add({
      Title: i.jugadorNombre,
      JugadorLogin: i.jugadorLogin,
      Equipo: i.equipo,
      Modo: i.modo,
      Puntaje: i.puntaje,
      Racha: i.racha,
      AciertosEscritos: i.aciertosEscritos,
      AciertosOpciones: i.aciertosOpciones,
      Errores: i.errores,
      DuracionSeg: i.duracionSeg,
      Detalle: JSON.stringify(i.detalle),
    });
  }

  public async listarTodos(): Promise<Intento[]> {
    // Una sola pagina de hasta 5000 (el umbral de vista de SharePoint): sobra para el concurso.
    const filas: unknown[] = await this.sp.web.lists
      .getByTitle(this.nombreLista)
      .items.select(...CAMPOS)
      .orderBy('Created', false)
      .top(5000)();
    return (filas as FilaLista[]).map(filaAIntento);
  }
}
