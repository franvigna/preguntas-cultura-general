// Valida el banco de preguntas: node scripts/content-check.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
const MINIMO = Number(process.env.MINIMO_POR_CATEGORIA ?? 20);
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const categorias = JSON.parse(readFileSync(join(raiz, 'categorias.json'), 'utf8'));
const errores = [];
const ids = new Set();
const textos = new Map();
let total = 0;

for (const cat of categorias) {
  let preguntas;
  try {
    preguntas = JSON.parse(readFileSync(join(raiz, 'preguntas', `${cat.id}.json`), 'utf8'));
  } catch (e) {
    errores.push(`${cat.id}: no se pudo leer (${e.message})`);
    continue;
  }
  if (!Array.isArray(preguntas)) { errores.push(`${cat.id}: no es un array`); continue; }
  if (preguntas.length < MINIMO) errores.push(`${cat.id}: tiene ${preguntas.length} preguntas (minimo ${MINIMO})`);
  total += preguntas.length;
  for (const p of preguntas) {
    const donde = `${cat.id}/${p.id ?? '?'}`;
    for (const campo of ['id', 'categoria', 'pregunta', 'respuesta']) {
      if (typeof p[campo] !== 'string' || p[campo].trim() === '') errores.push(`${donde}: falta ${campo}`);
    }
    if (p.categoria !== cat.id) errores.push(`${donde}: categoria "${p.categoria}" no coincide con el archivo`);
    if (ids.has(p.id)) errores.push(`${donde}: id duplicado`);
    ids.add(p.id);
    if (![1, 2, 3].includes(p.dificultad)) errores.push(`${donde}: dificultad ${p.dificultad}; tiene que ser 1, 2 o 3`);
    if (p.grupo !== undefined && typeof p.grupo !== 'string') errores.push(`${donde}: grupo tiene que ser texto`);
    if (p.soloOpciones !== undefined && typeof p.soloOpciones !== 'boolean') errores.push(`${donde}: soloOpciones tiene que ser true o false`);
    if (!Array.isArray(p.aceptadas) || p.aceptadas.length === 0) errores.push(`${donde}: sin aceptadas`);
    else if (!p.aceptadas.some((a) => norm(a) === norm(p.respuesta))) errores.push(`${donde}: aceptadas no incluye la respuesta`);
    if (!Array.isArray(p.distractores) || p.distractores.length !== 3) errores.push(`${donde}: necesita 3 distractores`);
    else {
      const d = p.distractores.map(norm);
      if (new Set(d).size !== 3) errores.push(`${donde}: distractores repetidos`);
      const acept = new Set((p.aceptadas ?? []).map(norm));
      for (const x of d) if (acept.has(x)) errores.push(`${donde}: distractor "${x}" figura como aceptada`);
    }
    const t = norm(p.pregunta ?? '');
    // El banco repite algunas preguntas tal cual: se aceptan solo si comparten grupo (no salen en la misma partida).
    const previa = textos.get(t);
    if (previa && (!p.grupo || previa.grupo !== p.grupo)) errores.push(`${donde}: pregunta duplicada de ${previa.donde}`);
    textos.set(t, { donde, grupo: p.grupo });
  }
}

if (errores.length > 0) {
  console.error(errores.map((e) => `✗ ${e}`).join('\n'));
  console.error(`\n${errores.length} error(es).`);
  process.exit(1);
}
console.log(`✓ ${total} preguntas en ${categorias.length} categorias.`);
