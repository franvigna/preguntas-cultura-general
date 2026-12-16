import { describe, expect, it } from 'vitest';
import { aciertoComodin, CONFIG_EQUIPO_DEFECTO, perfiles, recomendarEquipo, supervivenciaConComodin } from '../src/domain/equipo';
import type { Intento, RespuestaRegistrada } from '../src/domain/types';

const CATS = ['historia', 'deportes'];

/** Genera un intento con n respuestas por categoria y la tasa de acierto indicada. */
function jugador(login: string, equipo: string, tasas: Record<string, number>, n = 20): Intento {
  const detalle: RespuestaRegistrada[] = [];
  for (const cat of CATS) {
    const aciertos = Math.round((tasas[cat] ?? 0) * n);
    for (let i = 0; i < n; i++) {
      const correcta = i < aciertos;
      detalle.push({ id: `${cat}-${i}`, categoria: cat, modo: 'escrita', correcta, puntos: correcta ? 3 : 0 });
    }
  }
  return {
    jugadorLogin: login, jugadorNombre: login, equipo, modo: 'Supervivencia', puntaje: 0, racha: 0,
    aciertosEscritos: 0, aciertosOpciones: 0, errores: 0, duracionSeg: 0, detalle, fecha: '2026-12-16T10:00:00Z',
  };
}

describe('perfiles', () => {
  it('pondera las respuestas con opciones por debajo de las escritas', () => {
    const base = jugador('x', 'A', { historia: 0, deportes: 0 }, 0);
    const escrita: Intento = { ...base, jugadorLogin: 'esc', detalle: Array.from({ length: 10 }, (_, i) => ({ id: `h${i}`, categoria: 'historia', modo: 'escrita' as const, correcta: true, puntos: 3 })) };
    const opciones: Intento = { ...base, jugadorLogin: 'opc', detalle: Array.from({ length: 10 }, (_, i) => ({ id: `h${i}`, categoria: 'historia', modo: 'opciones' as const, correcta: true, puntos: 1 })) };
    const [pe, po] = perfiles([escrita, opciones], CATS);
    expect(pe.precision.historia).toBeGreaterThan(po.precision.historia);
  });
});

describe('comodin', () => {
  it('suma supervivencia respecto de jugar sin comodin', () => {
    expect(supervivenciaConComodin(0.8, 0.9, 10)).toBeGreaterThan(Math.pow(0.8, 10));
    expect(supervivenciaConComodin(0.8, 0, 10)).toBeCloseTo(Math.pow(0.8, 10));
  });

  it('un comodin fuerte donde los representantes flojean le gana a uno todoterreno parecido', () => {
    // Representantes: muy buenos en historia, flojos en deportes.
    const reps = ['r1', 'r2', 'r3'].map((l) => jugador(l, 'A', { historia: 0.95, deportes: 0.5 }));
    const deportista = jugador('deportista', 'A', { historia: 0.3, deportes: 1 });
    const parecido = jugador('parecido', 'A', { historia: 1, deportes: 0.6 });
    const ps = perfiles([...reps, deportista, parecido], CATS);
    const r1 = ps.find((p) => p.login === 'r1')!;
    const qDep = aciertoComodin(r1, ps.find((p) => p.login === 'deportista')!, CATS);
    const qPar = aciertoComodin(r1, ps.find((p) => p.login === 'parecido')!, CATS);
    expect(qDep).toBeGreaterThan(qPar);
  });

  it('elige los mejores representantes y el comodin complementario', () => {
    const intentos = [
      ...['r1', 'r2', 'r3'].map((l) => jugador(l, 'A', { historia: 0.95, deportes: 0.6 })),
      jugador('flojo', 'A', { historia: 0.4, deportes: 0.4 }),
      jugador('deportista', 'A', { historia: 0.3, deportes: 1 }),
      jugador('otro-equipo', 'B', { historia: 1, deportes: 1 }),
    ];
    const ps = perfiles(intentos, CATS);
    const r = recomendarEquipo('a', ps, CATS, { ...CONFIG_EQUIPO_DEFECTO, minimoRespondidas: 10 });
    const mejor = r.propuestas[0];
    expect(mejor.representantes.map((p) => p.login).sort()).toEqual(['r1', 'r2', 'r3']);
    expect(mejor.comodin?.login).toBe('deportista');
    expect(mejor.cobertura.find((c) => c.categoria === 'deportes')?.comodinAporta).toBe(true);
    expect(r.propuestas.every((p) => p.representantes.every((j) => j.equipo === 'A'))).toBe(true);
  });

  it('separa a quienes no respondieron lo minimo', () => {
    const ps = perfiles([jugador('nuevo', 'A', { historia: 1, deportes: 1 }, 2)], CATS);
    const r = recomendarEquipo('A', ps, CATS);
    expect(r.propuestas).toHaveLength(0);
    expect(r.faltanDatos.map((p) => p.login)).toEqual(['nuevo']);
  });
});
