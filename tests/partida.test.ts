import { describe, expect, it } from 'vitest';
import { armarOpciones, categoriasDisponibles, elegirPregunta, nuevaPartida, registrarRespuesta } from '../src/domain/partida';
import { crearRng } from '../src/domain/random';
import { resumir } from '../src/domain/puntaje';
import type { Pregunta } from '../src/domain/types';

const p = (id: string, categoria: string): Pregunta => ({
  id, categoria, pregunta: `¿${id}?`, respuesta: `r-${id}`, aceptadas: [`r-${id}`], distractores: ['a', 'b', 'c'], dificultad: 1,
});
const banco = [p('h1', 'historia'), p('h2', 'historia'), p('g1', 'geografia')];

describe('partida de 20', () => {
  it('termina a las 20 respuestas y suma 3 por escrita, 1 por opciones', () => {
    let e = nuevaPartida('Partida20');
    for (let i = 0; i < 25; i++) {
      e = registrarRespuesta(e, p(`x${i}`, 'historia'), i % 2 === 0 ? 'escrita' : 'opciones', i < 10);
    }
    expect(e.terminada).toBe(true);
    expect(e.respuestas).toHaveLength(20);
    const r = resumir(e.respuestas);
    expect(r.puntaje).toBe(5 * 3 + 5 * 1);
    expect(r.aciertosEscritos).toBe(5);
    expect(r.aciertosOpciones).toBe(5);
    expect(r.errores).toBe(10);
  });
});

describe('supervivencia', () => {
  it('termina en el primer error', () => {
    let e = nuevaPartida('Supervivencia');
    e = registrarRespuesta(e, p('a', 'historia'), 'escrita', true);
    e = registrarRespuesta(e, p('b', 'historia'), 'opciones', true);
    expect(e.terminada).toBe(false);
    e = registrarRespuesta(e, p('c', 'historia'), 'escrita', false);
    expect(e.terminada).toBe(true);
    e = registrarRespuesta(e, p('d', 'historia'), 'escrita', true);
    expect(e.respuestas).toHaveLength(3);
    expect(resumir(e.respuestas).racha).toBe(2);
  });
  it('termina si se acaban las preguntas', () => {
    const e = registrarRespuesta(nuevaPartida('Supervivencia'), p('a', 'h'), 'escrita', true, false);
    expect(e.terminada).toBe(true);
  });
});

describe('eleccion de preguntas', () => {
  it('no repite dentro de la partida y prioriza no vistas', () => {
    const rng = crearRng(1);
    expect(elegirPregunta('historia', banco, ['h1'], new Set(), rng)?.id).toBe('h2');
    expect(elegirPregunta('historia', banco, [], new Set(['h1']), rng)?.id).toBe('h2');
    expect(elegirPregunta('historia', banco, [], new Set(['h1', 'h2']), rng)).not.toBeNull();
    expect(elegirPregunta('historia', banco, ['h1', 'h2'], new Set(), rng)).toBeNull();
  });
  it('la ruleta solo ofrece categorias con preguntas pendientes', () => {
    expect(categoriasDisponibles(['historia', 'geografia'], banco, ['g1'])).toEqual([0]);
  });
  it('las opciones incluyen la respuesta y 3 distractores', () => {
    const o = armarOpciones(banco[0], crearRng(7));
    expect(o).toHaveLength(4);
    expect(o).toContain('r-h1');
  });
});
