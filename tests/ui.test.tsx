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

async function verSupervivencia(): Promise<void> {
  fireEvent.click(await screen.findByRole('tab', { name: /Top supervivencia/ }));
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
    await screen.findByRole('button', { name: /Modo Pileta/ });
    expect(screen.queryByRole('button', { name: /Reiniciar ranking/ })).toBeNull();
  });

  it('el administrador reinicia todo y el ranking queda vacío', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado({ login: 'beto', nombre: 'Beto' }, { modo: 'Supervivencia', puntaje: 4, racha: 4, fecha: '2026-12-16T10:00:00Z' });
    montar(repo, true);
    await verSupervivencia();
    expect(within(await screen.findByRole('table')).getByText('Beto')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reiniciar ranking/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar todo' }));
    await screen.findByText(/se reinició todo el ranking/);
    expect(await repo.listar()).toEqual([]);
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('detalle por categoría en el top', () => {
  it('al tocar una persona se abre el popup con el porcentaje de cada categoría', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado(
      { login: 'beto', nombre: 'Beto' },
      {
        modo: 'Supervivencia', puntaje: 4, racha: 4, fecha: '2026-12-16T10:00:00Z',
        porCategoria: { historia: { bien: 3, total: 4 }, deportes: { bien: 1, total: 1 } },
      },
    );
    montar(repo);
    await verSupervivencia();
    const tabla = await screen.findByRole('table');
    fireEvent.click(within(tabla).getByRole('button', { name: /Beto/ }));
    const dialogo = await screen.findByRole('dialog', { name: 'Beto' });
    expect(within(dialogo).getByText('Top supervivencia')).toBeTruthy();
    const historia = within(dialogo).getByTitle('Historia: 3 de 4 correctas (75%)');
    expect(historia.textContent).toContain('75%');
    expect(historia.textContent).toContain('3/4');
    expect(within(dialogo).getByTitle('Deportes: 1 de 1 correctas (100%)')).toBeTruthy();
    expect(within(dialogo).getByTitle('Geografía: sin preguntas respondidas').textContent).toContain('Sin datos');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('una persona sin datos por categoría ve el aviso en lugar del gráfico', async () => {
    const repo = new RankingEnMemoria();
    await repo.registrarResultado({ login: 'beto', nombre: 'Beto' }, { modo: 'Supervivencia', puntaje: 2, racha: 2, fecha: '2026-12-16T10:00:00Z' });
    montar(repo);
    await verSupervivencia();
    fireEvent.click(within(await screen.findByRole('table')).getByRole('button', { name: /Beto/ }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText(/Todavía no hay datos por categoría/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar detalle' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('flujo completo de la UI', () => {
  it('supervivencia: va directo a las opciones y una mal termina la partida', async () => {
    const repo = montar();
    fireEvent.click(await screen.findByRole('button', { name: /Modo Pileta/ }));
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
    // La pregunta errada queda en el acumulado de su categoría.
    const respondidas = Object.keys(registro.categoriasSupervivencia).map((c) => registro.categoriasSupervivencia[c]);
    expect(respondidas).toEqual([{ bien: 0, total: 1 }]);
    expect(registro.categoriasPartida).toEqual({});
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
    const totales = Object.keys(registro.categoriasPartida).reduce((n, c) => n + registro.categoriasPartida[c].total, 0);
    expect(totales).toBe(20);
    expect(screen.getByText(/Primera marca registrada/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver ranking' }));
    await screen.findByRole('tab', { name: /Top 20 preguntas/ });
    fireEvent.click(screen.getByRole('tab', { name: /Top 20 preguntas/ }));
    expect(within(await screen.findByRole('table')).getByText('Ana')).toBeTruthy();
  }, 120000);


  it('la flecha de volver pide confirmación y, si se confirma, se pierde el progreso', async () => {
    const repo = montar();
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    await girarHastaPregunta();
    fireEvent.click(screen.getByRole('button', { name: /Ver opciones/ }));
    fireEvent.click(opcionesVisibles()[0]);
    await screen.findByRole('button', { name: 'Siguiente' });
    expect(screen.queryByRole('button', { name: /Abandonar/ })).toBeNull();

    // Cancelar: sigue en la partida.
    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    const aviso = await screen.findByRole('alertdialog', { name: '¿Querés volver al inicio?' });
    expect(within(aviso).getByText(/Vas a perder el progreso/)).toBeTruthy();
    fireEvent.click(within(aviso).getByRole('button', { name: 'Seguir jugando' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeTruthy();

    // Confirmar: vuelve al inicio sin guardar.
    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Volver y perder el progreso' }));
    await screen.findByRole('button', { name: /Modo Pileta/ });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(await repo.listar()).toEqual([]);
  });

  it('en supervivencia también está la flecha de volver', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /Modo Pileta/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Volver al inicio' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Girar la ruleta' })).toBeTruthy();
  });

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

describe('home', () => {
  it('muestra la versión del paquete, Partida de 20 antes que Supervivencia y copas en el top 3', async () => {
    const repo = new RankingEnMemoria();
    for (const [login, nombre, racha] of [['a@x.com', 'A', 5], ['b@x.com', 'B', 4], ['c@x.com', 'C', 3], ['d@x.com', 'D', 2]] as const) {
      await repo.registrarResultado({ login, nombre }, { modo: 'Supervivencia', puntaje: racha, racha, fecha: '2026-12-16T10:00:00Z' });
    }
    montar(repo);
    await verSupervivencia();
    const partida = await screen.findByRole('button', { name: /Partida de 20/ });
    const superv = screen.getByRole('button', { name: /Modo Pileta/ });
    expect(partida.compareDocumentPosition(superv) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/^Versión \d+\.\d+\.\d+\.\d+$/)).toBeTruthy();
    await waitFor(() => expect(screen.getByText('Puesto 3')).toBeTruthy());
    expect(screen.getByText('Puesto 1')).toBeTruthy();
    expect(screen.queryByText('Puesto 4')).toBeNull();
  });
});

describe('ruleta', () => {
  it('después de frenar no se puede volver a girar: el botón sigue bloqueado hasta que aparece la pregunta', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    const boton = await screen.findByRole('button', { name: 'Girar la ruleta' });
    fireEvent.click(boton);
    const habilitadoSinPregunta: number[] = [];
    const t0 = Date.now();
    while (!screen.queryByRole('button', { name: /Escribir respuesta/ }) && Date.now() - t0 < 6000) {
      if (!(boton as HTMLButtonElement).disabled) habilitadoSinPregunta.push(Date.now() - t0);
      fireEvent.click(boton); // clics insistentes en el centro
      await new Promise((r) => setTimeout(r, 10));
    }
    expect(screen.queryByRole('button', { name: /Escribir respuesta/ })).not.toBeNull();
    expect(habilitadoSinPregunta).toEqual([]);
  });
});

describe('animaciones del feedback', () => {
  const hay = (clase: string): boolean => document.querySelector(`[class*="${clase}"]`) !== null;

  it('Modo Pileta: al perder aparece la salpicadura y no los brillitos', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /Modo Pileta/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Girar la ruleta' }));
    await waitFor(() => expect(opcionesVisibles()).toHaveLength(4), { timeout: 4000 });
    const texto = (await screen.findByRole('heading', { level: 2 })).textContent ?? '';
    const pregunta = PREGUNTAS.find((p) => p.pregunta === texto)!;
    expect(hay('splash')).toBe(false);
    fireEvent.click(opcionesVisibles().find((b) => !b.textContent!.endsWith(pregunta.respuesta))!);
    await screen.findByText(/a la pileta/);
    expect(hay('splash')).toBe(true);
    expect(hay('sparkles')).toBe(false);
  });

  it('Partida de 20: al acertar aparecen los brillitos y al errar no', async () => {
    montar();
    fireEvent.click(await screen.findByRole('button', { name: /Partida de 20/ }));
    await girarHastaPregunta();
    fireEvent.click(screen.getByRole('button', { name: /Ver opciones/ }));
    const texto = (await screen.findByRole('heading', { level: 2 })).textContent ?? '';
    const pregunta = PREGUNTAS.find((p) => p.pregunta === texto)!;
    expect(hay('sparkles')).toBe(false);
    fireEvent.click(opcionesVisibles().find((b) => b.textContent!.endsWith(pregunta.respuesta))!);
    await screen.findByText(/Correcto/);
    expect(hay('sparkles')).toBe(true);
    expect(hay('splash')).toBe(false);
  });
});

describe('ranking completo', () => {
  it('muestra a todas las personas (no solo las 10 primeras) y el Top 20 preguntas va primero', async () => {
    const repo = new RankingEnMemoria();
    for (let i = 1; i <= 15; i++) {
      await repo.registrarResultado(
        { login: `p${i}@x.com`, nombre: `Persona${i}` },
        { modo: 'Supervivencia', puntaje: i, racha: i, fecha: '2026-12-16T10:00:00Z' },
      );
      await repo.registrarResultado(
        { login: `p${i}@x.com`, nombre: `Persona${i}` },
        { modo: 'Partida20', puntaje: i, racha: 0, fecha: '2026-12-16T10:00:00Z' },
      );
    }
    montar(repo);
    const pestanias = await screen.findAllByRole('tab');
    expect(pestanias.map((p) => p.textContent)).toEqual(['Top 20 preguntas', 'Top supervivencia']);
    expect(pestanias[0].getAttribute('aria-selected')).toBe('true');
    expect(within(await screen.findByRole('table')).getByText('Persona1')).toBeTruthy();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(16);
    await verSupervivencia();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(16);
    expect(within(screen.getByRole('table')).getByText('Persona1')).toBeTruthy();
  });
});
