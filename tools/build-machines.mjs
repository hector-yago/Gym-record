// Genera prototipos/maquinas-salter.json a partir del catálogo público de Salter (salter.es, B2B).
// Uso: node tools/build-machines.mjs   (necesita red; las fotos se embeben como data URL, ~236 px)
// Solo se guardan las máquinas con código «M-NNNN». Uso personal: las fotos pertenecen a Salter.
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'prototipos', 'maquinas-salter.json');
const BASE = 'https://www.salter.es/b2b/en';
const CATEGORIES = ['109-strength', '388-selectorized', '392-plate-loaded-machines'];
const UA = { 'user-agent': 'Mozilla/5.0 (inventario personal de gimnasio)' };

const get = async (url, bin) => {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return bin ? Buffer.from(await r.arrayBuffer()) : r.text();
};

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#039;/g, "'").replace(/&quot;/g, '"').trim();

// Cada tarjeta de producto: enlace + <img data-src=...home_default...> con alt "Buy <nombre>".
function parseListing(html) {
  const out = [];
  const re = /<img[^>]*data-src="([^"]+-home_default\/[^"]+)"[^>]*alt="Buy ([^"]+)"[^>]*product-thumbnail-first/gs;
  const re2 = /<img\s+data-src="([^"]+)"[\s\S]*?alt="Buy ([^"]+)"[\s\S]*?product-thumbnail-first/g;
  for (const m of html.matchAll(re2)) out.push({ img: m[1], name: decode(m[2]) });
  void re;
  const urls = new Map();
  for (const m of html.matchAll(/"name": "([^"]+)",\s*"url": "([^"]+)"/g)) urls.set(decode(m[1]), m[2]);
  return out.map((o) => ({ ...o, url: urls.get(o.name) ?? '' }));
}

const found = new Map();
for (const cat of CATEGORIES) {
  for (let page = 1; page <= 15; page++) {
    let html;
    try { html = await get(`${BASE}/${cat}${page > 1 ? `?page=${page}` : ''}`); } catch { break; }
    const items = parseListing(html);
    if (!items.length) break;
    let nuevos = 0;
    for (const it of items) {
      const code = /^(M-\d{4}(?:\/\d+)?)\s+(.*)$/.exec(it.name);
      if (!code || found.has(code[1])) continue;
      found.set(code[1], { code: code[1], title: code[2], img: it.img, url: it.url, category: cat });
      nuevos++;
    }
    console.log(cat, 'pág', page, items.length, 'tarjetas,', nuevos, 'nuevas');
    if (!/rel="next"/.test(html)) break;
  }
}

// --- Traducción y músculos (por frases; si no hay equivalencia se deja el título original) ---
const PHRASES = {
  'ABS': 'Abdominales', 'DIPS': 'Fondos', 'HYPEREXTENSION BENCH': 'Banco de hiperextensiones', 'MULTIPOWER SMITH MACHINE': 'Multipower (Smith)',
  'HACK SQUAT': 'Hack squat', 'DUAL LEG PRESS': 'Prensa de piernas', 'LEG PRESS': 'Prensa de piernas', 'HORIZONTAL LEG PRESS': 'Prensa horizontal',
  'SEATED CALF': 'Gemelos sentado', 'STANDING CALF': 'Gemelos de pie', 'SQUAT': 'Sentadilla', 'HIP THRUST': 'Hip thrust', 'GLUTEUS': 'Glúteos',
  'LEG EXTENSION': 'Extensión de cuádriceps', 'LEG CURL': 'Curl femoral', 'KNEELING LEG CURL': 'Curl femoral de rodillas', 'SEATED LEG CURL': 'Curl femoral sentado',
  'LEG EXTENSION / CURL': 'Extensión de cuádriceps / curl femoral', 'ABDUCTORS': 'Abductores', 'ABDUCTOR': 'Abductores', 'ADDUCTORS': 'Aductores', 'ADDUCTOR': 'Aductores',
  'CHEST PRESS': 'Press de pecho', 'HORIZONTAL CHEST PRESS': 'Press de pecho horizontal', 'INCLINED CHEST PRESS': 'Press de pecho inclinado', 'SHOULDER PRESS': 'Press de hombros',
  'MULTI CHEST & SHOULDER PRESS': 'Press multi pecho y hombros', 'SEATED ROW': 'Remo sentado', 'LOW ROW': 'Remo bajo', 'T-BAR ROW': 'Remo en T',
  'PULLDOWN': 'Jalón al pecho', 'LAT PULLDOWN': 'Jalón al pecho', 'BICEPS CURL': 'Curl de bíceps', 'BICEPS': 'Bíceps', 'TRICEPS': 'Tríceps',
  'ROTARY TORSO': 'Rotación de torso', 'ABDOMINAL': 'Abdominales', 'ABDOMINAL CRUNCH': 'Abdominales (crunch)', 'LUMBAR': 'Lumbares', 'BACK EXTENSION': 'Extensión lumbar',
  'DIPS, CHIN BAR AND ABDOMINALS': 'Fondos, barra de dominadas y abdominales', 'DIP AND CHIN ASSIST': 'Dominadas y fondos asistidos', 'DIP': 'Fondos asistidos',
  'CHIN ASSIST': 'Dominadas asistidas', 'ASSISTED CHIN UP': 'Dominadas asistidas', 'LATERAL RAISE': 'Elevaciones laterales', 'PEC FLY': 'Aperturas (pec fly)',
  'PEC': 'Aperturas', 'BUTTERFLY': 'Mariposa', 'REAR DELT': 'Deltoides posterior', 'REAR DELT / PEC FLY': 'Deltoides posterior / aperturas', 'CROSS-OVER': 'Cruce de poleas',
  'HIGH PULLEY': 'Polea alta', 'LOW PULLEY': 'Polea baja', 'ADJUSTABLE PULLEY': 'Polea regulable', 'STRETCHING BENCH': 'Banco de estiramientos',
  '4 STATION MULTI-PULLEY': 'Multipolea de 4 estaciones', '6 STATION MULTI-PULLEY': 'Multipolea de 6 estaciones', '9 STATION MULTI-PULLEY': 'Multipolea de 9 estaciones',
};
const clean = (s) => s.replace(/\(DUAL\)/g, '').replace(/\bESSENCE CONNECT\b/g, '').replace(/\bESSENCE\b/g, '').replace(/\bPLATE LOADED\b/g, '').replace(/\s+/g, ' ').trim();
const translate = (title) => {
  const base = clean(title);
  if (PHRASES[base]) return PHRASES[base];
  const parts = base.split('/').map((p) => p.trim());
  const tr = parts.map((p) => PHRASES[p]);
  return tr.every(Boolean) ? tr.join(' / ') : base;
};
const MUSCLE_RULES = [
  [/CHEST|PEC|BUTTERFLY|CROSS-OVER/, 'chest'], [/SHOULDER|LATERAL RAISE|REAR DELT/, 'shoulders'], [/BICEPS/, 'biceps'], [/TRICEPS|DIP/, 'triceps'],
  [/ROW|PULLDOWN|CHIN/, 'lats'], [/ABDOMINAL|ABS|TORSO/, 'abs'], [/LUMBAR|BACK EXT|HYPEREXT/, 'lower_back'], [/GLUTEUS|HIP THRUST|ABDUCTOR/, 'glutes'],
  [/LEG EXTENSION|LEG PRESS|SQUAT/, 'quads'], [/LEG CURL/, 'hamstrings'], [/ADDUCTOR/, 'adductors'], [/CALF/, 'calves'],
];
const musclesOf = (title) => [...new Set(MUSCLE_RULES.filter(([re]) => re.test(title.toUpperCase())).map(([, id]) => id))];
const SERIES = { 1: 'Discos (plate loaded)', 2: 'Essence', 3: 'Dual', 5: 'Serie 5', 6: 'Essence Connect', 0: 'Otras' };

const machines = [];
for (const m of [...found.values()].sort((a, b) => a.code.localeCompare(b.code))) {
  if (/^M-7/.test(m.code)) continue; // accesorios (asas, barras)
  let photo = '';
  try { photo = 'data:image/jpeg;base64,' + (await get(m.img, true)).toString('base64'); } catch (e) { console.warn('sin foto', m.code, e.message); }
  const series = SERIES[Number(m.code[2])] ?? 'Otras';
  machines.push({ id: `salter-${m.code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, brand: 'Salter', model: m.code, series, name: translate(m.title), title: m.title, muscles: musclesOf(m.title), source: m.url, verified: false, photo });
}
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), machines }));
console.log('Escritas', machines.length, 'máquinas en', OUT);

// --- Inserta el catálogo en la plantilla para obtener un único HTML offline ---
const SRC = join(dirname(OUT), 'mapa-gimnasio.src.html');
const HTML = join(dirname(OUT), 'mapa-gimnasio.html');
try {
  const tpl = await readFile(SRC, 'utf8');
  const data = JSON.stringify({ generatedAt: new Date().toISOString().slice(0, 10), machines }).replace(/</g, '\\u003c');
  await writeFile(HTML, tpl.replace('/*__CATALOG__*/null', () => data));
  console.log('HTML generado:', HTML);
} catch (e) { console.warn('Sin plantilla:', e.message); }
