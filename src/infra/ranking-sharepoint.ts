import { spfi, SPFI, SPFx } from '@pnp/sp';
import '@pnp/sp/webs';
import '@pnp/sp/lists';
import type { IList } from '@pnp/sp/lists';
import '@pnp/sp/items';
import '@pnp/sp/fields';
import '@pnp/sp/batching';
import { DateTimeFieldFormatType } from '@pnp/sp/fields';
import type { WebPartContext } from '@microsoft/sp-webpart-base';
import { actualizarRegistro, type Actualizacion, type Jugador } from '../domain/registro';
import { reiniciarRegistro, type AlcanceReinicio } from '../domain/reinicio';
import type { RegistroJugador, ResultadoPartida } from '../domain/types';
import { leerCategorias } from './ranking-categorias';
import type { RankingRepositorio } from './ranking-repo';

export const LISTA_RANKING = 'TriviaRanking';

interface FilaLista {
  Id: number;
  Title: string | null;
  JugadorLogin: string | null;
  MejorPuntaje: number | null;
  IntentosPartida: number | null;
  FechaMejorPuntaje: string | null;
  MejorRacha: number | null;
  IntentosSupervivencia: number | null;
  FechaMejorRacha: string | null;
  CategoriasPartida?: string | null;
  CategoriasSupervivencia?: string | null;
}

const CAMPOS = [
  'Id', 'Title', 'JugadorLogin', 'MejorPuntaje', 'IntentosPartida', 'FechaMejorPuntaje',
  'MejorRacha', 'IntentosSupervivencia', 'FechaMejorRacha',
];
/** Columnas de texto con el acumulado por categoria en JSON (desde la v1.0.0.11). */
const CAMPOS_CATEGORIAS = ['CategoriasPartida', 'CategoriasSupervivencia'];

export function filaARegistro(f: FilaLista): RegistroJugador {
  return {
    login: f.JugadorLogin ?? f.Title ?? '?',
    nombre: f.Title ?? f.JugadorLogin ?? '?',
    mejorPuntaje: f.MejorPuntaje ?? 0,
    intentosPartida: f.IntentosPartida ?? 0,
    fechaMejorPuntaje: f.FechaMejorPuntaje,
    mejorRacha: f.MejorRacha ?? 0,
    intentosSupervivencia: f.IntentosSupervivencia ?? 0,
    fechaMejorRacha: f.FechaMejorRacha,
    categoriasPartida: leerCategorias(f.CategoriasPartida),
    categoriasSupervivencia: leerCategorias(f.CategoriasSupervivencia),
  };
}

function registroAFila(r: RegistroJugador, conCategorias: boolean): Record<string, unknown> {
  const fila: Record<string, unknown> = {
    Title: r.nombre,
    JugadorLogin: r.login,
    MejorPuntaje: r.mejorPuntaje,
    IntentosPartida: r.intentosPartida,
    FechaMejorPuntaje: r.fechaMejorPuntaje,
    MejorRacha: r.mejorRacha,
    IntentosSupervivencia: r.intentosSupervivencia,
    FechaMejorRacha: r.fechaMejorRacha,
  };
  if (conCategorias) {
    fila.CategoriasPartida = JSON.stringify(r.categoriasPartida);
    fila.CategoriasSupervivencia = JSON.stringify(r.categoriasSupervivencia);
  }
  return fila;
}

/** Una fila por persona en la lista TriviaRanking del sitio actual. */
export class RankingSharePoint implements RankingRepositorio {
  private readonly sp: SPFI;
  /** La lista tiene las columnas de categorias (una lista vieja las recibe cuando la abre un propietario). */
  private conCategorias = false;

  public constructor(context: WebPartContext, private readonly nombreLista: string = LISTA_RANKING) {
    this.sp = spfi().using(SPFx(context));
  }

  private get lista(): IList {
    return this.sp.web.lists.getByTitle(this.nombreLista);
  }

  private get campos(): string[] {
    return this.conCategorias ? [...CAMPOS, ...CAMPOS_CATEGORIAS] : CAMPOS;
  }

  /**
   * Verifica que la lista exista y, si no, la crea con sus columnas.
   * Lanza error si no existe y no hay permisos para crearla.
   */
  public async asegurarLista(): Promise<void> {
    let existe = true;
    try {
      await this.lista.select('Id')();
    } catch {
      existe = false;
    }
    if (existe) {
      await this.asegurarColumnasCategorias();
      return;
    }
    const { list } = await this.sp.web.lists.ensure(
      this.nombreLista,
      'Mejor resultado de cada persona en la Trivia de Cultura General (CircoFest 2026)',
      100,
    );
    const campos = list.fields;
    await campos.addText('JugadorLogin', { MaxLength: 255, Indexed: true });
    await campos.addNumber('MejorPuntaje');
    await campos.addNumber('IntentosPartida');
    await campos.addDateTime('FechaMejorPuntaje', { DisplayFormat: DateTimeFieldFormatType.DateTime });
    await campos.addNumber('MejorRacha');
    await campos.addNumber('IntentosSupervivencia');
    await campos.addDateTime('FechaMejorRacha', { DisplayFormat: DateTimeFieldFormatType.DateTime });
    await this.asegurarColumnasCategorias();
  }

  /**
   * Agrega las columnas de categorias si faltan. Sin permiso para agregarlas (no propietarios)
   * se sigue sin ellas: el ranking funciona igual, solo que sin el detalle por categoria.
   */
  private async asegurarColumnasCategorias(): Promise<void> {
    try {
      const filtro = CAMPOS_CATEGORIAS.map((c) => `InternalName eq '${c}'`).join(' or ');
      const existentes = (await this.lista.fields.filter(filtro).select('InternalName')()) as { InternalName: string }[];
      const nombres = new Set(existentes.map((f) => f.InternalName));
      for (const c of CAMPOS_CATEGORIAS) {
        if (!nombres.has(c)) await this.lista.fields.addMultilineText(c, { NumberOfLines: 6, RichText: false });
      }
      this.conCategorias = true;
    } catch (e) {
      this.conCategorias = false;
      console.warn('[Trivia] La lista no tiene las columnas de categorías y no se pudieron crear', e);
    }
  }

  public async listar(): Promise<RegistroJugador[]> {
    // Una fila por persona: 5000 (el umbral de vista) sobra.
    const filas: unknown[] = await this.lista.items.select(...this.campos).top(5000)();
    return (filas as FilaLista[]).map(filaARegistro);
  }

  public async registrarResultado(jugador: Jugador, resultado: ResultadoPartida): Promise<Actualizacion> {
    const login = jugador.login.replace(/'/g, "''");
    const filas: unknown[] = await this.lista.items.select(...this.campos).filter(`JugadorLogin eq '${login}'`).top(1)();
    const fila = (filas as FilaLista[])[0];
    const act = actualizarRegistro(fila ? filaARegistro(fila) : null, jugador, resultado);
    if (fila) await this.lista.items.getById(fila.Id).update(registroAFila(act.registro, this.conCategorias));
    else await this.lista.items.add(registroAFila(act.registro, this.conCategorias));
    return act;
  }

  /** Borra o pone en cero las filas según el alcance, en lotes de 100 operaciones. */
  public async reiniciar(alcance: AlcanceReinicio): Promise<void> {
    const filas = (await this.lista.items.select(...this.campos).top(5000)()) as FilaLista[];
    for (let i = 0; i < filas.length; i += 100) {
      const [lote, ejecutar] = this.sp.batched();
      const listaLote = lote.web.lists.getByTitle(this.nombreLista);
      const pendientes: Promise<unknown>[] = [];
      for (const f of filas.slice(i, i + 100)) {
        const nuevo = reiniciarRegistro(filaARegistro(f), alcance);
        const item = listaLote.items.getById(f.Id);
        pendientes.push(nuevo ? item.update(registroAFila(nuevo, this.conCategorias)) : item.delete());
      }
      await ejecutar();
      await Promise.all(pendientes);
    }
  }
}
