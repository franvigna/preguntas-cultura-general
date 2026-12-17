import { describe, expect, it } from 'vitest';
import { CATEGORIAS, PREGUNTAS } from '../src/content/banco.generado';
import { esCorrecta } from '../src/domain/corregir';

describe('banco de preguntas vs. corrector', () => {
  it('cada categoria del banco existe en la ruleta', () => {
    const ids = new Set(CATEGORIAS.map((c) => c.id));
    expect(PREGUNTAS.every((p) => ids.has(p.categoria))).toBe(true);
  });

  it('toda respuesta aceptada se corrige como correcta', () => {
    const fallan = PREGUNTAS.flatMap((p) =>
      [p.respuesta, ...p.aceptadas].filter((a) => !esCorrecta(a, p)).map((a) => `${p.id}: "${a}"`),
    );
    expect(fallan).toEqual([]);
  });

  it('ningun distractor se corrige como correcto', () => {
    const pasan = PREGUNTAS.flatMap((p) => p.distractores.filter((d) => esCorrecta(d, p)).map((d) => `${p.id}: "${d}"`));
    expect(pasan).toEqual([]);
  });

  it('las categorias son las del banco original, tal cual', () => {
    expect(CATEGORIAS.map((c) => c.nombre)).toEqual([
      'Deportes', 'Entretenimiento', 'Historia', 'Geografía', 'Ciencia y tecnología', 'Actualidad',
    ]);
  });

  it('ninguna opcion termina en punto (delataria la correcta)', () => {
    const conPunto = PREGUNTAS.flatMap((p) => [p.respuesta, ...p.distractores].filter((o) => o.endsWith('.')).map((o) => `${p.id}: "${o}"`));
    expect(conPunto).toEqual([]);
  });

  it('cada grupo de mismo hecho tiene al menos dos preguntas', () => {
    const cuenta = new Map<string, number>();
    for (const p of PREGUNTAS) if (p.grupo) cuenta.set(p.grupo, (cuenta.get(p.grupo) ?? 0) + 1);
    expect([...cuenta].filter(([, n]) => n < 2)).toEqual([]);
  });

  it('la partida de 20 tiene preguntas para escribir en todas las categorias', () => {
    for (const c of CATEGORIAS) {
      expect(PREGUNTAS.filter((p) => p.categoria === c.id && !p.soloOpciones).length).toBeGreaterThanOrEqual(20);
    }
  });
});
