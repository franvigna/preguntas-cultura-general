// @vitest-environment jsdom
import * as React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CATEGORIAS, PREGUNTAS } from '../src/content/banco.generado';
import { CONFIG_EQUIPO_DEFECTO } from '../src/domain/equipo';
import { IntentosEnMemoria } from '../src/infra/intentos-repo';
import TriviaApp from '../src/webparts/triviaCulturaGeneral/components/TriviaApp';

beforeAll(() => {
  // Movimiento reducido: la ruleta gira en 0,7 s.
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia;
  window.requestAnimationFrame = (cb: FrameRequestCallback): number => window.setTimeout(() => cb(performance.now()), 16);
  window.cancelAnimationFrame = (id: number): void => window.clearTimeout(id);
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const usuario = { login: 'ana@circo.com', nombre: 'Ana' };

function montar(repo = new IntentosEnMemoria()) {
  render(<TriviaApp repo={repo} usuario={usuario} categorias={CATEGORIAS} preguntas={PREGUNTAS} config={CONFIG_EQUIPO_DEFECTO} />);
  return repo;
}

async function elegirEquipo(nombre: string) {
  fireEvent.change(await screen.findByLabelText('Equipo'), { target: { value: nombre } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
}

async function girarHastaPregunta() {
  fireEvent.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));
  await screen.findByRole('button', { name: /Escribir respuesta/ }, { timeout: 4000 });
}

describe('flujo completo de la UI', () => {
  it('supervivencia: una respuesta mal termina la partida y se guarda', async () => {
    const repo = montar();
    await elegirEquipo('Equipo Test');
    fireEvent.click(await screen.findByRole('button', { name: /Modo supervivencia/ }));
    await girarHastaPregunta();
    fireEvent.click(screen.getByRole('button', { name: /Escribir respuesta/ }));
    fireEvent.change(screen.getByLabelText('Tu respuesta'), { target: { value: 'qwxz respuesta imposible' } });
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    expect(await screen.findByText(/a la pileta/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver resultado' }));
    await screen.findByText('✓ Resultado guardado');
    const guardados = await repo.listarTodos();
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ modo: 'Supervivencia', racha: 0, equipo: 'Equipo Test', jugadorNombre: 'Ana' });
  });

  it('partida de 20 con opciones: 20 preguntas y vuelve al ranking', async () => {
    const repo = montar();
    await elegirEquipo('Equipo Test');
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    for (let i = 0; i < 20; i++) {
      await girarHastaPregunta();
      fireEvent.click(screen.getByRole('button', { name: /Ver opciones/ }));
      const opciones = screen.getAllByRole('button').filter((b) => /^\d /.test(b.textContent ?? ''));
      expect(opciones).toHaveLength(4);
      fireEvent.click(opciones[0]);
      fireEvent.click(await screen.findByRole('button', { name: i === 19 ? 'Ver resultado' : 'Siguiente' }));
    }
    await screen.findByText('✓ Resultado guardado');
    const [intento] = await repo.listarTodos();
    expect(intento.modo).toBe('Partida20');
    expect(intento.detalle).toHaveLength(20);
    expect(new Set(intento.detalle.map((d) => d.id)).size).toBe(20);
    expect(intento.puntaje).toBe(intento.aciertosOpciones);
    fireEvent.click(screen.getByRole('button', { name: 'Ver ranking' }));
    await screen.findByRole('tab', { name: /Top partida de 20/ });
    fireEvent.click(screen.getByRole('tab', { name: /Top partida de 20/ }));
    expect(within(await screen.findByRole('table')).getByText('Ana')).toBeTruthy();
  }, 120000);

  it('armar equipo muestra la recomendación con datos suficientes', async () => {
    const repo = new IntentosEnMemoria();
    const detalle = (tasa: number) =>
      PREGUNTAS.slice(0, 40).map((p, i) => ({ id: p.id, categoria: p.categoria, modo: 'escrita' as const, correcta: i / 40 < tasa, puntos: 3 }));
    for (const [n, t] of [['Beto', 0.9], ['Cami', 0.7], ['Dani', 0.6], ['Eli', 0.5]] as const) {
      await repo.guardar({
        jugadorLogin: n, jugadorNombre: n, equipo: 'Equipo Test', modo: 'Supervivencia', puntaje: 0, racha: 3,
        aciertosEscritos: 0, aciertosOpciones: 0, errores: 1, duracionSeg: 30, detalle: detalle(t), fecha: '2026-12-16T10:00:00Z',
      });
    }
    window.localStorage.setItem('trivia-cg:equipo:ana@circo.com', 'Equipo Test');
    montar(repo);
    fireEvent.click(await screen.findByRole('button', { name: /Armar mi equipo/ }));
    expect(await screen.findByText('Formación recomendada')).toBeTruthy();
    expect(screen.getByText('🃏 Comodín (no juega)')).toBeTruthy();
    await act(async () => undefined);
  });
});
