// Genera src/content/banco.generado.ts a partir de content/: node scripts/content-build.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const categorias = JSON.parse(readFileSync(join(raiz, 'content', 'categorias.json'), 'utf8'));
const preguntas = categorias.flatMap((c) =>
  JSON.parse(readFileSync(join(raiz, 'content', 'preguntas', `${c.id}.json`), 'utf8')),
);
const salida = `// Archivo generado por scripts/content-build.mjs. No editar a mano: editar content/.
import type { Categoria, Pregunta } from '../domain/types';

export const CATEGORIAS: readonly Categoria[] = ${JSON.stringify(categorias, null, 2)};

export const PREGUNTAS: readonly Pregunta[] = ${JSON.stringify(preguntas, null, 2)};
`;
mkdirSync(join(raiz, 'src', 'content'), { recursive: true });
writeFileSync(join(raiz, 'src', 'content', 'banco.generado.ts'), salida);
console.log(`✓ src/content/banco.generado.ts: ${preguntas.length} preguntas, ${categorias.length} categorias.`);

// Versión del paquete (se muestra en la home): se toma de config/package-solution.json.
const solucion = JSON.parse(readFileSync(join(raiz, 'config', 'package-solution.json'), 'utf8'));
const version = solucion.solution.version;
writeFileSync(
  join(raiz, 'src', 'content', 'version.generado.ts'),
  `// Archivo generado por scripts/content-build.mjs desde config/package-solution.json. No editar a mano.\nexport const VERSION_PAQUETE = '${version}';\n`,
);
console.log(`✓ src/content/version.generado.ts: ${version}`);
