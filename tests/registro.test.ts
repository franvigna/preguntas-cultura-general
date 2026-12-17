import { describe, expect, it } from 'vitest';
import { aciertosPorCategoria, actualizarRegistro } from '../src/domain/registro';
import { leerCategorias } from '../src/infra/ranking-categorias';
import type { RegistroJugador, ResultadoPartida } from '../src/domain/types';
import { RankingEnMemoria } from '../src/infra/ranking-repo';

const ana = { login: 'ana@circo.com', nombre: 'Ana' };
const partida = (puntaje: number, fecha: string): ResultadoPartida => ({ modo: 'Partida20', puntaje, racha: 0, fecha });
const sup = (racha: number, fecha: string): ResultadoPartida => ({ modo: 'Supervivencia', puntaje: racha, racha, fecha });

describe('registro por persona', () => {
  it('10 y despues 15 reescribe el mejor puntaje; despues 12 no lo toca', () => {
    let r: RegistroJugador | null = null;
    const a1 = actualizarRegistro(r, ana, partida(10, '2026-12-16T10:00:00Z'));
    expect(a1).toMatchObject({ nuevoRecord: true, mejorAnterior: null });
    r = a1.registro;
    const a2 = actualizarRegistro(r, ana, partida(15, '2026-12-16T11:00:00Z'));
    expect(a2).toMatchObject({ nuevoRecord: true, mejorAnterior: 10 });
    r = a2.registro;
    const a3 = actualizarRegistro(r, ana, partida(12, '2026-12-16T12:00:00Z'));
    expect(a3).toMatchObject({ nuevoRecord: false, mejorAnterior: 15 });
    expect(a3.registro).toMatchObject({ mejorPuntaje: 15, intentosPartida: 3, fechaMejorPuntaje: '2026-12-16T11:00:00Z' });
  });

  it('empatar la marca no la reescribe (se conserva la fecha original)', () => {
    const r1 = actualizarRegistro(null, ana, partida(20, '2026-12-16T10:00:00Z')).registro;
    const a = actualizarRegistro(r1, ana, partida(20, '2026-12-16T12:00:00Z'));
    expect(a.nuevoRecord).toBe(false);
    expect(a.registro.fechaMejorPuntaje).toBe('2026-12-16T10:00:00Z');
  });

  it('supervivencia y partida de 20 se llevan por separado', () => {
    const r1 = actualizarRegistro(null, ana, sup(7, '2026-12-16T10:00:00Z')).registro;
    const r2 = actualizarRegistro(r1, ana, partida(18, '2026-12-16T11:00:00Z')).registro;
    const r3 = actualizarRegistro(r2, ana, sup(4, '2026-12-16T12:00:00Z')).registro;
    expect(r3).toMatchObject({ mejorRacha: 7, intentosSupervivencia: 2, mejorPuntaje: 18, intentosPartida: 1 });
  });

  it('una primera partida con 0 cuenta como marca', () => {
    const a = actualizarRegistro(null, ana, sup(0, '2026-12-16T10:00:00Z'));
    expect(a.nuevoRecord).toBe(true);
    expect(a.registro).toMatchObject({ mejorRacha: 0, intentosSupervivencia: 1, fechaMejorRacha: '2026-12-16T10:00:00Z' });
  });

  it('actualiza el nombre con los ultimos datos', () => {
    const r1 = actualizarRegistro(null, ana, partida(5, '2026-12-16T10:00:00Z')).registro;
    const r2 = actualizarRegistro(r1, { ...ana, nombre: 'Ana García' }, partida(3, '2026-12-16T11:00:00Z')).registro;
    expect(r2.nombre).toBe('Ana García');
  });

  it('el repositorio guarda una sola fila por persona', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado(ana, partida(10, '2026-12-16T10:00:00Z'));
    await repo.registrarResultado({ ...ana, login: 'ANA@circo.com' }, partida(15, '2026-12-16T11:00:00Z'));
    const todos = await repo.listar();
    expect(todos).toHaveLength(1);
    expect(todos[0].mejorPuntaje).toBe(15);
  });
});

describe('aciertos por categoria', () => {
  const resp = (categoria: string, correcta: boolean) => ({ id: 'x', categoria, modo: 'opciones' as const, correcta, puntos: correcta ? 1 : 0 });

  it('cuenta las correctas y las respondidas de una partida', () => {
    expect(aciertosPorCategoria([resp('historia', true), resp('historia', false), resp('deportes', true)])).toEqual({
      historia: { bien: 1, total: 2 },
      deportes: { bien: 1, total: 1 },
    });
  });

  it('se acumulan por modo en todas las partidas, no solo en la mejor', () => {
    const p1 = { ...sup(3, '2026-12-16T10:00:00Z'), porCategoria: { historia: { bien: 3, total: 4 } } };
    const p2 = { ...sup(1, '2026-12-16T11:00:00Z'), porCategoria: { historia: { bien: 1, total: 2 }, deportes: { bien: 0, total: 1 } } };
    const p3 = { ...partida(30, '2026-12-16T12:00:00Z'), porCategoria: { geografia: { bien: 5, total: 5 } } };
    let r = actualizarRegistro(null, ana, p1).registro;
    r = actualizarRegistro(r, ana, p2).registro;
    r = actualizarRegistro(r, ana, p3).registro;
    expect(r.categoriasSupervivencia).toEqual({ historia: { bien: 4, total: 6 }, deportes: { bien: 0, total: 1 } });
    expect(r.categoriasPartida).toEqual({ geografia: { bien: 5, total: 5 } });
  });

  it('el JSON guardado en la lista se lee con tolerancia a basura', () => {
    expect(leerCategorias('{"historia":{"bien":2,"total":3}}')).toEqual({ historia: { bien: 2, total: 3 } });
    expect(leerCategorias(null)).toEqual({});
    expect(leerCategorias('no es json')).toEqual({});
    expect(leerCategorias('{"historia":{"bien":"x","total":0}}')).toEqual({});
  });
});
