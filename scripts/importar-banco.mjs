// Importa data/banco_cultura_general_opciones.json al formato de content/: node scripts/importar-banco.mjs
// Reescribe content/categorias.json y content/preguntas/*.json. Las categorias salen tal cual del banco.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const banco = JSON.parse(readFileSync(join(raiz, 'data', 'banco_cultura_general_opciones.json'), 'utf8'));

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// El banco trae la respuesta correcta con punto final y casi todos los distractores sin punto: delataria la correcta.
const limpiar = (s) => s.trim().replace(/\.$/, '').trim();
const DIFICULTAD = { 'básica': 1, intermedia: 2, avanzada: 3 };

/**
 * Correcciones minimas sobre el banco original:
 * - aceptadas: otras formas de escribir la respuesta (modo "Escribir").
 * - soloOpciones: definiciones largas que no se pueden escribir; quedan solo para supervivencia.
 * - distractores/respuesta/pregunta: solo donde el original tenia dos opciones correctas o una que se delataba.
 */
const AJUSTES = {
  'CG-003': { aceptadas: ['Messi'] },
  'CG-004': {
    pregunta: '¿Cuántos títulos de Grand Slam tenía Novak Djokovic al terminar 2024?',
    respuesta: '24 títulos',
    aceptadas: ['24', 'Veinticuatro'],
    distractores: ['12 títulos', '22 títulos', '18 títulos'],
  },
  'CG-005': { aceptadas: ['Fangio'] },
  'CG-006': { aceptadas: ['Básquet', 'Basket', 'Básquetbol', 'Baloncesto'] },
  'CG-008': { aceptadas: ['5'] },
  'CG-009': { aceptadas: ['Río'] },
  'CG-010': { aceptadas: ['Argentina'] },
  'CG-011': { aceptadas: ['Cameron'] },
  'CG-012': { aceptadas: ['Depp'] },
  'CG-014': { aceptadas: ['Beatles'] },
  'CG-015': { aceptadas: ['Cranston'] },
  'CG-018': { aceptadas: ['Jackson'] },
  'CG-019': { aceptadas: ['La guerra de las galaxias'] },
  'CG-024': { aceptadas: ['Egipto', 'Antiguo Egipto', 'Egipcia', 'Egipcios', 'La civilización egipcia'] },
  'CG-025': { aceptadas: ['Armstrong'] },
  'CG-028': { aceptadas: ['Napoleón'] },
  'CG-034': { aceptadas: ['Monte Everest'] },
  'CG-035': { aceptadas: ['23', 'Veintitrés'], distractores: ['21 provincias', '22 provincias', '24 provincias'] },
  'CG-036': { aceptadas: ['Sáhara'] },
  'CG-038': { aceptadas: ['Pacífico'] },
  'CG-039': { aceptadas: ['Brasil y Argentina'] },
  'CG-044': { aceptadas: ['CO2', 'Anhídrido carbónico'] },
  'CG-045': { aceptadas: ['Einstein'] },
  'CG-047': { aceptadas: ['Darwin'] },
  'CG-050': { aceptadas: ['Sputnik'], distractores: ['Explorer 1', 'Telstar 1', 'Luna 1'] },
  'CG-051': { aceptadas: ['Francia'] },
  'CG-054': { aceptadas: ['Open AI'] },
  'CG-055': { aceptadas: ['EE. UU.', 'EEUU', 'USA'] },
  'CG-063': { aceptadas: ['Messi'] },
  'CG-064': { aceptadas: ['Fangio'] },
  'CG-065': { aceptadas: ['Básquet', 'Basket', 'Básquetbol', 'Baloncesto'] },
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
  // Los distractores traian el nombre del elemento entre parentesis, y uno era "Au (oro)": otra correcta.
  'CG-121': { distractores: ['Na', 'Cu', 'Ag'] },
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
 * El banco repite varios hechos con otra redaccion (por ejemplo CG-001 y CG-061).
 * Se cargan todas, pero dentro de una misma partida no sale el mismo hecho dos veces.
 */
const MISMO_HECHO = [
  ['CG-001', 'CG-061'], ['CG-003', 'CG-063'], ['CG-005', 'CG-064'], ['CG-006', 'CG-065'], ['CG-007', 'CG-066'],
  ['CG-008', 'CG-067'], ['CG-009', 'CG-068'], ['CG-053', 'CG-070'], ['CG-011', 'CG-093'], ['CG-012', 'CG-094'],
  ['CG-013', 'CG-095'], ['CG-015', 'CG-096'], ['CG-021', 'CG-097'], ['CG-022', 'CG-098'], ['CG-023', 'CG-099'],
  ['CG-024', 'CG-100'], ['CG-025', 'CG-101'], ['CG-026', 'CG-102'], ['CG-027', 'CG-103'], ['CG-028', 'CG-104'],
  ['CG-029', 'CG-105'], ['CG-030', 'CG-106'], ['CG-031', 'CG-109'], ['CG-032', 'CG-110'], ['CG-033', 'CG-111'],
  ['CG-034', 'CG-112'], ['CG-035', 'CG-113'], ['CG-036', 'CG-114'], ['CG-037', 'CG-115'], ['CG-038', 'CG-116'],
  ['CG-039', 'CG-117'], ['CG-040', 'CG-118'], ['CG-041', 'CG-121'], ['CG-042', 'CG-122'], ['CG-043', 'CG-123'],
  ['CG-044', 'CG-124'], ['CG-045', 'CG-125'], ['CG-046', 'CG-126'], ['CG-047', 'CG-127'], ['CG-048', 'CG-128'],
  ['CG-049', 'CG-129'], ['CG-050', 'CG-130'],
];
const grupoDe = new Map(MISMO_HECHO.flatMap((ids) => ids.map((id) => [id, ids[0]])));

const categorias = banco.categorias.map((nombre) => ({ id: slug(nombre), nombre, corto: nombre, color: '#A8CF45', icono: '' }));
const porCategoria = new Map(categorias.map((c) => [c.id, []]));

for (const p of banco.preguntas) {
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
  if (grupoDe.has(p.id)) pregunta.grupo = grupoDe.get(p.id);
  if (aj.soloOpciones) pregunta.soloOpciones = true;
  porCategoria.get(cat).push(pregunta);
}

const dirPreguntas = join(raiz, 'content', 'preguntas');
mkdirSync(dirPreguntas, { recursive: true });
for (const f of readdirSync(dirPreguntas)) rmSync(join(dirPreguntas, f));
for (const [id, preguntas] of porCategoria) {
  writeFileSync(join(dirPreguntas, `${id}.json`), `${JSON.stringify(preguntas, null, 2)}\n`);
}
writeFileSync(join(raiz, 'content', 'categorias.json'), `${JSON.stringify(categorias, null, 2)}\n`);
console.log(`✓ ${banco.preguntas.length} preguntas importadas en ${categorias.length} categorias.`);
