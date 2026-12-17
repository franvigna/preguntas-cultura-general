// @vitest-environment jsdom
import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CATEGORIAS, PREGUNTAS } from '../src/content/banco.generado';
import { RankingEnMemoria } from '../src/infra/ranking-repo';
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

function montar(repo = new RankingEnMemoria(), esAdmin = false) {
  render(<TriviaApp repo={repo} usuario={usuario} categorias={CATEGORIAS} preguntas={PREGUNTAS} esAdmin={esAdmin} />);
  return repo;
}

function opcionesVisibles(): HTMLElement[] {
  return screen.queryAllByRole('button').filter((b) => /^\d /.test(b.textContent ?? ''));
}

async function girarHastaPregunta() {
  fireEvent.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));
  await screen.findByRole('button', { name: /Escribir respuesta/ }, { timeout: 4000 });
}

describe('reiniciar ranking', () => {
  it('sin permiso de administrador no aparece el botón', async () => {
    montar();
    await screen.findByRole('button', { name: /Modo supervivencia/ });
    expect(screen.queryByRole('button', { name: /Reiniciar ranking/ })).toBeNull();
  });

  it('el administrador reinicia todo y el ranking queda vacío', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado({ login: 'beto', nombre: 'Beto' }, { modo: 'Supervivencia', puntaje: 4, racha: 4, fecha: '2026-12-16T10:00:00Z' });
    montar(repo, true);
    expect(within(await screen.findByRole('table')).getByText('Beto')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar ranking/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar todo' }));
    await screen.findByText(/se reinició todo el ranking/);
    expect(await repo.listar()).toEqual([]);
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('flujo completo de la UI', () => {
  it('supervivencia: va directo a las opciones y una mal termina la partida', async () => {
    const repo = montar();
    fireEvent.click(await screen.findByRole('button', { name: /Modo supervivencia/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));
    // Sin paso de elegir: aparecen las 4 opciones.
    await waitFor(() => expect(opcionesVisibles()).toHaveLength(4), { timeout: 4000 });
    expect(screen.queryByRole('button', { name: /Escribir respuesta/ })).toBeNull();
    const texto = (await screen.findByRole('heading', { level: 2 })).textContent ?? '';
    const pregunta = PREGUNTAS.find((p) => p.pregunta === texto)!;
    const mala = opcionesVisibles().find((b) => !b.textContent!.endsWith(pregunta.respuesta))!;
    fireEvent.click(mala);
    expect(await screen.findByText(/a la pileta/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver resultado' }));
    await screen.findByText('Resultado guardado');
    const [registro] = await repo.listar();
    expect(registro).toMatchObject({ mejorRacha: 0, intentosSupervivencia: 1, nombre: 'Ana' });
  });

  it('partida de 20: después de elegir escribir se puede pasar a ver las opciones', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    await girarHastaPregunta();
    fireEvent.click(screen.getByRole('button', { name: /Escribir respuesta/ }));
    expect(await screen.findByLabelText('Tu respuesta')).toBeTruthy();
    expect(opcionesVisibles()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Mejor ver opciones/ }));
    await waitFor(() => expect(opcionesVisibles()).toHaveLength(4));
    expect(screen.queryByLabelText('Tu respuesta')).toBeNull();
    fireEvent.click(opcionesVisibles()[0]);
    expect(await screen.findByRole('status')).toBeTruthy();
  });

  it('partida de 20 con opciones: 20 preguntas y vuelve al ranking', async () => {
    const repo = montar();
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    for (let i = 0; i < 20; i++) {
      await girarHastaPregunta();
      fireEvent.click(screen.getByRole('button', { name: /Ver opciones/ }));
      const opciones = opcionesVisibles();
      expect(opciones).toHaveLength(4);
      fireEvent.click(opciones[0]);
      fireEvent.click(await screen.findByRole('button', { name: i === 19 ? 'Ver resultado' : 'Siguiente' }));
    }
    await screen.findByText('Resultado guardado');
    const [registro] = await repo.listar();
    expect(registro.intentosPartida).toBe(1);
    expect(registro.mejorPuntaje).toBeLessThanOrEqual(20);
    expect(screen.getByText(/Primera marca registrada/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver ranking' }));
    await screen.findByRole('tab', { name: /Top 20 preguntas/ });
    fireEvent.click(screen.getByRole('tab', { name: /Top 20 preguntas/ }));
    expect(within(await screen.findByRole('table')).getByText('Ana')).toBeTruthy();
  }, 120000);


  it('si no supera su mejor puntaje, el ranking conserva el anterior', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado({ login: usuario.login, nombre: 'Ana' }, { modo: 'Partida20', puntaje: 60, racha: 10, fecha: '2026-12-16T10:00:00Z' });
    montar(repo);
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    for (let i = 0; i < 20; i++) {
      await girarHastaPregunta();
      fireEvent.click(screen.getByRole('button', { name: /Ver opciones/ }));
      fireEvent.click(opcionesVisibles()[0]);
      fireEvent.click(await screen.findByRole('button', { name: i === 19 ? 'Ver resultado' : 'Siguiente' }));
    }
    await screen.findByText('Resultado guardado');
    expect(screen.getByText(/Tu mejor marca sigue siendo/)).toBeTruthy();
    const [registro] = await repo.listar();
    expect(registro).toMatchObject({ mejorPuntaje: 60, intentosPartida: 2 });
  }, 120000);
});
