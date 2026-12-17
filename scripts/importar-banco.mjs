// Importa data/banco_cultura_general_opciones.json al formato de content/: node scripts/importar-banco.mjs
// Reescribe content/categorias.json y content/preguntas/*.json. Las categorias salen tal cual del banco.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const banco = JSON.parse(readFileSync(join(raiz, 'data', 'banco_cultura_general_opciones.json'), 'utf8'));
// Preguntas agregadas despues, ya en el formato del contenido (respuesta, aceptadas, distractores).
const leerAdicionales = (archivo) => JSON.parse(readFileSync(join(raiz, 'data', archivo), 'utf8')).preguntas;
const adicionales = [...leerAdicionales('preguntas_adicionales.json'), ...leerAdicionales('preguntas_ia_sustentabilidad.json'), ...leerAdicionales('preguntas_farandula.json')];
// Categoria agregada despues del banco original (informe y ensayos de circostudio.io).
const CATEGORIAS_NUEVAS = ['IA y sustentabilidad', 'Farándula argentina'];

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// El banco trae la respuesta correcta con punto final y casi todos los distractores sin punto: delataria la correcta.
const limpiar = (s) => s.trim().replace(/\.$/, '').trim();
const DIFICULTAD = { intermedia: 2 };

/**
 * Correcciones minimas sobre el banco original:
 * - aceptadas: otras formas de escribir la respuesta (modo "Escribir").
 * - soloOpciones: definiciones largas que no se pueden escribir; quedan solo para supervivencia.
 * - distractores/respuesta/pregunta: solo donde el original tenia dos opciones correctas o una que se delataba.
 */
const AJUSTES = {
  'CG-051': { aceptadas: ['Francia'] },
  'CG-054': { aceptadas: ['Open AI'] },
  'CG-055': { aceptadas: ['EE. UU.', 'EEUU', 'USA'] },
  'CG-067': { aceptadas: ['5'] },
  'CG-068': { aceptadas: ['Río'] },
  'CG-074': { aceptadas: ['Mercury'] },
  'CG-075': { aceptadas: ['Jackson'] },
  'CG-076': { aceptadas: ['Soda'] },
  'CG-077': { aceptadas: ['Elvis', 'Presley'] },
  'CG-080': { aceptadas: ['Bulsara'] },
  'CG-081': { aceptadas: ['Spinetta', 'Flaco Spinetta'] },
  'CG-084': { aceptadas: ['Guitarra eléctrica'] },
  'CG-085': { aceptadas: ['Sosa'] },
  'CG-086': { aceptadas: ['The Eagles'] },
  'CG-088': { aceptadas: ['Beethoven'] },
  'CG-089': { aceptadas: ['Beatles'] },
  'CG-091': { aceptadas: ['Soda'] },
  'CG-092': { aceptadas: ['Winehouse'] },
  'CG-093': { aceptadas: ['Cameron'] },
  'CG-094': { aceptadas: ['Depp'] },
  'CG-096': { aceptadas: ['Cranston'] },
  'CG-100': { aceptadas: ['Egipto', 'Antiguo Egipto', 'Egipcia', 'Egipcios'] },
  'CG-101': { aceptadas: ['Armstrong'] },
  'CG-104': { aceptadas: ['Napoleón'] },
  'CG-107': { aceptadas: ['Bizantino', 'Bizancio'] },
  'CG-108': {
    aceptadas: ['Llegada de Colón', 'Llegada de Colón a América', 'Descubrimiento de América', 'Viaje de Colón', 'Primer viaje de Colón'],
  },
  'CG-112': { aceptadas: ['Monte Everest'] },
  'CG-113': { aceptadas: ['23', 'Veintitrés'] },
  'CG-114': { aceptadas: ['Sáhara'] },
  'CG-116': { aceptadas: ['Pacífico'] },
  'CG-117': { aceptadas: ['Brasil y Argentina'] },
  'CG-119': { aceptadas: ['Los Andes', 'Cordillera de los Andes'] },
  'CG-120': { aceptadas: ['Kenya'] },
  'CG-124': { aceptadas: ['CO2', 'Anhídrido carbónico'] },
  'CG-125': { aceptadas: ['Einstein'] },
  'CG-127': { aceptadas: ['Darwin'] },
  'CG-131': { aceptadas: ['Gravedad', 'Fuerza de gravedad', 'Gravitación'] },
  'CG-132': { aceptadas: ['Ohm', 'Ohmio'] },
  'CG-133': { aceptadas: ['FMI', 'Fondo Monetario Internacional'] },
  // "La fase La Niña" no se parecia lo suficiente a "La Niña" escrito, que el corrector daba por bueno.
  'CG-134': { aceptadas: ['El Niño', 'Niño'], distractores: ['El dipolo del océano Índico', 'La Niña', 'El vórtice polar'] },
  'CG-135': {
    aceptadas: ['Argentina, Chile y Bolivia', 'Bolivia, Argentina y Chile', 'Bolivia, Chile y Argentina', 'Chile, Argentina y Bolivia', 'Chile, Bolivia y Argentina'],
  },
  'CG-136': { aceptadas: ['Canal de Panamá', 'Panamá'] },
  'CG-137': {
    respuesta: 'El Acuerdo de París',
    aceptadas: ['Acuerdo de París'],
    distractores: ['El Protocolo de Montreal', 'El Convenio sobre la Diversidad Biológica', 'El Protocolo de Kioto'],
  },
  'CG-138': { aceptadas: ['OMS', 'Organización Mundial de la Salud'] },
  'CG-139': { aceptadas: ['IA generativa', 'Generativa'] },
  'CG-140': { aceptadas: ['Guerra de Ucrania', 'Guerra Rusia-Ucrania', 'Guerra ruso-ucraniana', 'Guerra entre Rusia y Ucrania'] },
  'CG-141': { aceptadas: ['Mercosur'] },
  'CG-143': { soloOpciones: true },
  'CG-144': { aceptadas: ['BRICS'] },
  'CG-146': { aceptadas: ['CO2', 'Dióxido de carbono'] },
  'CG-147': { soloOpciones: true },
  'CG-148': { respuesta: 'Energía eólica', aceptadas: ['Eólica'], distractores: ['Energía geotérmica', 'Energía solar', 'Energía hidráulica'] },
  'CG-149': { respuesta: 'Energía solar', aceptadas: ['Solar'], distractores: ['Energía eólica', 'Energía geotérmica', 'Energía hidráulica'] },
  'CG-150': { soloOpciones: true },
  'CG-151': { soloOpciones: true },
  'CG-152': { aceptadas: ['Protocolo de Montreal', 'Montreal'] },
  'CG-153': { soloOpciones: true },
  'CG-154': { soloOpciones: true },
  'CG-155': { soloOpciones: true },
  'CG-156': { aceptadas: ['Amazonía', 'Amazonas', 'Selva amazónica'] },
  'CG-157': { soloOpciones: true },
  'CG-158': { aceptadas: ['Agricultura sostenible', 'Agricultura regenerativa', 'Regenerativa'] },
  'CG-159': { aceptadas: ['Geotérmica'] },
  'CG-160': { soloOpciones: true },
  'CG-161': { soloOpciones: true },
  'CG-162': { aceptadas: ['Manglar'] },
};

/**
 * El banco repite 42 hechos con otra redaccion (12 con el texto identico). Se descarta una de
 * cada par y queda la de mejores distractores o texto mas preciso. Entre parentesis, la que queda.
 */
const REPETIDAS = new Set([
  'CG-001', // (061)
  'CG-063', 'CG-064', 'CG-065', // (003, 005, 006)
  'CG-007', 'CG-008', 'CG-009', // (066, 067, 068)
  'CG-053', // (070)
  'CG-011', 'CG-012', 'CG-095', 'CG-015', // (093, 094, 013, 096)
  'CG-097', 'CG-022', 'CG-099', 'CG-024', 'CG-025', // (021, 098, 023, 100, 101)
  'CG-102', 'CG-027', 'CG-028', 'CG-029', 'CG-030', // (026, 103, 104, 105, 106)
  'CG-031', 'CG-110', 'CG-111', 'CG-034', 'CG-035', // (109, 032, 033, 112, 113)
  'CG-036', 'CG-115', 'CG-038', 'CG-039', 'CG-118', // (114, 037, 116, 117, 040)
  'CG-121', 'CG-122', 'CG-123', 'CG-044', 'CG-045', // (041, 042, 043, 124, 125)
  'CG-126', 'CG-047', 'CG-048', 'CG-129', 'CG-050', // (046, 127, 128, 049, 130)
]);

const categorias = [...banco.categorias, ...CATEGORIAS_NUEVAS].map((nombre) => ({ id: slug(nombre), nombre, corto: nombre, color: '#A8CF45', icono: '' }));
const porCategoria = new Map(categorias.map((c) => [c.id, []]));

for (const p of banco.preguntas) {
  if (REPETIDAS.has(p.id)) continue;
  // Todas las preguntas tienen que ser de dificultad media: las "básicas" del banco original quedan afuera.
  if (p.dificultad === 'básica') continue;
  const aj = AJUSTES[p.id] ?? {};
  const cat = slug(p.categoria);
  if (!porCategoria.has(cat)) throw new Error(`${p.id}: categoria desconocida "${p.categoria}"`);
  const respuesta = aj.respuesta ?? limpiar(p.respuesta);
  const distractores = aj.distractores ?? p.opciones.filter((o) => o !== p.respuesta).map(limpiar);
  const dificultad = DIFICULTAD[p.dificultad];
  if (!dificultad) throw new Error(`${p.id}: dificultad desconocida "${p.dificultad}"`);
  const pregunta = {
    id: p.id,
    categoria: cat,
    pregunta: aj.pregunta ?? p.pregunta,
    respuesta,
    aceptadas: [...new Set([respuesta, ...(aj.aceptadas ?? [])])],
    distractores,
    dificultad,
  };
  if (aj.soloOpciones) pregunta.soloOpciones = true;
  porCategoria.get(cat).push(pregunta);
}

for (const p of adicionales) {
  const cat = slug(p.categoria);
  if (!porCategoria.has(cat)) throw new Error(`${p.id}: categoria desconocida "${p.categoria}"`);
  const dificultad = DIFICULTAD[p.dificultad];
  if (!dificultad) throw new Error(`${p.id}: dificultad desconocida "${p.dificultad}"`);
  const pregunta = {
    id: p.id,
    categoria: cat,
    pregunta: p.pregunta,
    respuesta: p.respuesta,
    aceptadas: [...new Set([p.respuesta, ...(p.aceptadas ?? [])])],
    distractores: p.distractores,
    dificultad,
  };
  if (p.soloOpciones) pregunta.soloOpciones = true;
  porCategoria.get(cat).push(pregunta);
}

const dirPreguntas = join(raiz, 'content', 'preguntas');
mkdirSync(dirPreguntas, { recursive: true });
for (const f of readdirSync(dirPreguntas)) rmSync(join(dirPreguntas, f));
for (const [id, preguntas] of porCategoria) {
  writeFileSync(join(dirPreguntas, `${id}.json`), `${JSON.stringify(preguntas, null, 2)}\n`);
}
writeFileSync(join(raiz, 'content', 'categorias.json'), `${JSON.stringify(categorias, null, 2)}\n`);
const total = [...porCategoria.values()].reduce((n, ps) => n + ps.length, 0);
const basicas = banco.preguntas.filter((p) => p.dificultad === 'básica' && !REPETIDAS.has(p.id)).length;
console.log(`✓ ${total} preguntas importadas (${REPETIDAS.size} repetidas y ${basicas} básicas descartadas) en ${categorias.length} categorias.`);
