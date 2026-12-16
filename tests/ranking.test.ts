import { describe, expect, it } from 'vitest';
import { equiposConocidos, rankingPuntaje, rankingSupervivencia } from '../src/domain/ranking';
import type { RegistroJugador } from '../src/domain/types';

const reg = (login: string, extra: Partial<RegistroJugador> = {}): RegistroJugador => ({
  login, nombre: login.toUpperCase(), equipo: 'Equipo A',
  mejorPuntaje: 0, intentosPartida: 0, fechaMejorPuntaje: null,
  mejorRacha: 0, intentosSupervivencia: 0, fechaMejorRacha: null, ...extra,
});

describe('ranking', () => {
  it('top 10 preguntas: ordena por mejor puntaje y excluye a quien no jugo ese modo', () => {
    const r = rankingPuntaje([
      reg('ana', { mejorPuntaje: 22, intentosPartida: 4, fechaMejorPuntaje: '2026-12-16T10:00:00Z' }),
      reg('beto', { mejorPuntaje: 27, intentosPartida: 1, fechaMejorPuntaje: '2026-12-16T11:00:00Z' }),
      reg('cami', { mejorRacha: 9, intentosSupervivencia: 2, fechaMejorRacha: '2026-12-16T09:00:00Z' }),
    ]);
    expect(r.map((f) => [f.login, f.mejor, f.intentos])).toEqual([['beto', 27, 1], ['ana', 22, 4]]);
  });

  it('a igual marca gana quien la logro primero', () => {
    const r = rankingPuntaje([
      reg('ana', { mejorPuntaje: 20, intentosPartida: 1, fechaMejorPuntaje: '2026-12-16T12:00:00Z' }),
      reg('beto', { mejorPuntaje: 20, intentosPartida: 1, fechaMejorPuntaje: '2026-12-16T09:00:00Z' }),
    ]);
    expect(r.map((f) => f.login)).toEqual(['beto', 'ana']);
  });

  it('top supervivencia por mejor racha', () => {
    const r = rankingSupervivencia([
      reg('ana', { mejorRacha: 7, intentosSupervivencia: 3, fechaMejorRacha: '2026-12-16T10:00:00Z' }),
      reg('beto', { mejorRacha: 12, intentosSupervivencia: 1, fechaMejorRacha: '2026-12-16T10:00:00Z' }),
      reg('cami', { mejorPuntaje: 30, intentosPartida: 1, fechaMejorPuntaje: '2026-12-16T10:00:00Z' }),
    ]);
    expect(r.map((f) => [f.login, f.mejor])).toEqual([['beto', 12], ['ana', 7]]);
  });

  it('lista equipos sin duplicar mayusculas', () => {
    expect(equiposConocidos([reg('a', { equipo: 'Zeta' }), reg('b', { equipo: 'zeta' }), reg('c', { equipo: 'Alfa' })])).toEqual(['Alfa', 'Zeta']);
  });
});
