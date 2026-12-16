import { describe, expect, it } from 'vitest';
import { equiposConocidos, rankingPuntaje, rankingSupervivencia } from '../src/domain/ranking';
import type { Intento } from '../src/domain/types';

const intento = (login: string, puntaje: number, extra: Partial<Intento> = {}): Intento => ({
  jugadorLogin: login, jugadorNombre: login.toUpperCase(), equipo: 'Equipo A', modo: 'Partida20', puntaje, racha: 0,
  aciertosEscritos: 0, aciertosOpciones: 0, errores: 0, duracionSeg: 60, detalle: [], fecha: '2026-12-16T10:00:00Z', ...extra,
});

describe('ranking', () => {
  it('toma el mejor puntaje por persona, ordena y promedia', () => {
    const r = rankingPuntaje([intento('ana', 30), intento('ana', 50), intento('beto', 40), intento('cami', 10, { modo: 'Supervivencia' })]);
    expect(r.map((f) => [f.login, f.mejor, f.intentos, f.promedio])).toEqual([['ana', 50, 2, 40], ['beto', 40, 1, 40]]);
  });
  it('desempata por aciertos escritos y luego por fecha', () => {
    const r = rankingPuntaje([
      intento('ana', 40, { aciertosEscritos: 10, fecha: '2026-12-16T12:00:00Z' }),
      intento('beto', 40, { aciertosEscritos: 12, fecha: '2026-12-16T13:00:00Z' }),
      intento('cami', 40, { aciertosEscritos: 10, fecha: '2026-12-16T11:00:00Z' }),
    ]);
    expect(r.map((f) => f.login)).toEqual(['beto', 'cami', 'ana']);
  });
  it('ranking de supervivencia por racha', () => {
    const r = rankingSupervivencia([intento('ana', 0, { modo: 'Supervivencia', racha: 7 }), intento('beto', 0, { modo: 'Supervivencia', racha: 12 })]);
    expect(r[0].login).toBe('beto');
    expect(r[0].mejor).toBe(12);
  });
  it('ignora partidas viejas de 20 preguntas', () => {
    const detalle = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, categoria: 'historia', modo: 'escrita' as const, correcta: true, puntos: 3 }));
    expect(rankingPuntaje([intento('ana', 60, { detalle }), intento('beto', 20)]).map((f) => f.login)).toEqual(['beto']);
  });
  it('lista equipos sin duplicar mayusculas', () => {
    expect(equiposConocidos([intento('a', 1, { equipo: 'Zeta' }), intento('b', 1, { equipo: 'zeta' }), intento('c', 1, { equipo: 'Alfa' })])).toEqual(['Alfa', 'Zeta']);
  });
});
