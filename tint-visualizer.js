/*!
 * Coastal Tint – Window Tint Visualizer (v9 photo mode)
 * Mounts into <div id="ct-tint-visualizer" data-quote-url="https://tintgrow.lovable.app/quote"></div>
 * Photo Mode is the default. Three.js and .glb models load only after the 3D 360° toggle.
 *
 * Optional data attributes:
 *   data-asset-base    folder that holds sedan.glb … van.glb (default: next to this file)
 *   data-quote-url     TintGrow quote form (default: /contact/)
 *   data-pricing-url   optional JSON override for CTV_PRICING
 *   data-sticky-top    px height of the site's fixed header
 *   data-autorotate    "true" to enable idle 3D spin (off by default)
 */
const THREE_VER = '0.170.0';
const CDN = 'https://cdn.jsdelivr.net/npm/three@' + THREE_VER;
const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const ROOT_ID = 'ct-tint-visualizer';
const CTV_BUILD = 'v9-photo-mode';
const QUOTE_DEFAULT = 'https://tintgrow.lovable.app/quote';

/**
 * Coastal Tint price book used by the live estimate.
 * Levi: please verify every constant before merge.
 * Source of the base rates: TintGrow quote engine (door $75, rear glass $125,
 * full windshield $175, sun strip $75, large-SUV extra window $25,
 * sunroof $100 / $250 / $350, Tesla glass as listed).
 */
const CTV_PRICING = {
  doorWindow: 75,
  rearWindshield: 125,
  frontWindshield: 175,
  sunStrip: 75,
  largeSuvExtraWindow: 25,
  sunroof: { normal: 100, panoramic: 250, modelXPanoramic: 350 },
  tesla: { rearXY: 250, model3RearBottom: 200, model3RearFullPano: 400, front3Y: 200, frontX: 500 },
  standardFullVehicle: 425,
  sale: {
    start: '2026-12-11',
    end: '2027-01-02',
    timeZone: 'America/Los_Angeles',
    standardSalePrice: 375,
    offDollars: 50,
    excludeTesla: true,
  },
  bodyGlass: {
    sedan: { doors: 4, extra: 0, rear: true },
    coupe: { doors: 2, extra: 0, rear: true },
    hatchback: { doors: 4, extra: 0, rear: true },
    suv: { doors: 4, extra: 0, rear: true },
    large_suv: { doors: 4, extra: 2, rear: true },
    minivan: { doors: 4, extra: 2, rear: true },
    cargo_van: { doors: 2, extra: 0, rear: true },
    single_cab: { doors: 2, extra: 0, rear: true },
    crew_cab: { doors: 4, extra: 0, rear: true },
    ev: { doors: 4, extra: 0, rear: true },
  },
};

const BODIES = [
  { key: 'sedan', model: 'sedan', quote: 'sedan' },
  { key: 'coupe', model: 'coupe', quote: 'coupe' },
  { key: 'hatchback', model: 'hatchback', quote: 'hatchback' },
  { key: 'suv', model: 'suv', quote: 'suv' },
  { key: 'large_suv', model: 'suv', quote: 'suv' },
  { key: 'minivan', model: 'van', quote: 'van' },
  { key: 'cargo_van', model: 'van', quote: 'van' },
  { key: 'single_cab', model: 'truck', quote: 'truck' },
  { key: 'crew_cab', model: 'truck', quote: 'truck' },
  { key: 'ev', model: 'sedan', quote: 'sedan' },
];
const BODY_MAP = Object.fromEntries(BODIES.map((b) => [b.key, b]));
const FACTORY_BODIES = new Set(['suv', 'large_suv', 'minivan', 'cargo_van', 'single_cab', 'crew_cab']);
const PHOTO_GROUPS = ['front', 'rear', 'back', 'windshield', 'sunstrip', 'sunroof'];
const SHADES = [5, 15, 20, 35, 50, 75];
const CLEAR = 100;
const DEFAULT_VLT = 35;
const VIEWS = ['front', 'side', 'rear'];
const PACKAGES = ['full', 'front_two', 'rear_half'];
const SUNROOF_TYPES = ['none', 'normal', 'panoramic', 'model_x_panoramic'];

const I18N = {
  en: {
    title: 'Window Tint Visualizer',
    photo: 'Photo',
    threeD: '3D 360°',
    frontView: 'Front',
    sideView: 'Side',
    rearView: 'Rear',
    before: 'Before',
    after: 'After',
    compare: 'Before / After',
    undo: 'Undo',
    reset: 'Reset',
    save: 'Save picture',
    share: 'Share',
    lang: 'Español',
    vehicle: '1 · Your vehicle',
    year: 'Year', make: 'Make', model: 'Model',
    bodyShown: 'Body type shown',
    vinSummary: 'Have your VIN? Find the exact body style',
    vinPlaceholder: '17-character VIN',
    lookup: 'Look up',
    package: '2 · Package',
    full: 'Full vehicle',
    frontTwo: '2 front windows only',
    rearHalf: 'Rear half',
    addons: 'Add-ons',
    windshieldFull: 'Full windshield',
    sunstrip: 'Sun strip / eyebrow',
    sunroof: 'Sunroof',
    sunroofNone: 'None',
    sunroofNormal: 'Normal',
    sunroofPano: 'Panoramic',
    sunroofMx: 'Model X panoramic',
    factory: 'Factory privacy glass on rear windows',
    noFactory: 'No factory tint',
    shade: '3 · Geoshield ceramic film shade',
    shadeHelp: 'VLT = visible light transmission. Lower % = darker. Clear / None leaves that glass untinted.',
    all: 'All selected',
    front: 'Front sides',
    rear: 'Rear sides',
    back: 'Back glass',
    windshield: 'Windshield',
    sunroofGlass: 'Sunroof',
    clear: 'Clear',
    none: 'None',
    estimate: 'Estimated total',
    estimateNote: 'Final pricing is confirmed on the quote form.',
    saleNote: 'End-of-year sale: $50 off a full vehicle through Jan 2, 2027 PT. Teslas and add-ons stay regular price.',
    quote: 'Get my quote',
    legal: 'California limits tint on the windshield and front side windows. Check current CA law, or ask us what fits your vehicle.',
    foot: 'Studio previews use generic body styles, not exact replicas. On-screen shades are approximate. Vehicle data: NHTSA vPIC. Film: Geoshield ceramic film.',
    pickVehicle: 'Pick your vehicle, or choose a body type',
    shownAs: 'Shown as:',
    loadingPhoto: 'Loading preview…',
    loading3d: 'Loading 3D viewer…',
    drag3d: 'Drag to rotate · Front / Side / Rear snap the camera',
    photoHint: 'Drag the slider to compare clear glass with the selected tint',
    film: 'Geoshield ceramic film',
    brandLine: 'Coastal Tint · Lompoc, CA',
    shareTitle: 'My Coastal Tint preview',
    copied: 'Preview link copied',
    saved: 'Picture saved',
    bodies: {
      sedan: 'Sedan', coupe: 'Coupe', hatchback: 'Hatchback', suv: 'SUV', large_suv: 'Large SUV',
      minivan: 'Minivan / Van', cargo_van: 'Cargo Van', single_cab: 'Single Cab Truck',
      crew_cab: 'Crew Cab Truck', ev: 'EV / Tesla',
    },
    shades: { 5: '5% · limo', 15: '15% · dark', 20: '20% · popular', 35: '35% · medium', 50: '50% · light', 75: '75% · nearly clear' },
  },
  es: {
    title: 'Visualizador de polarizado',
    photo: 'Foto',
    threeD: '3D 360°',
    frontView: 'Frente',
    sideView: 'Lado',
    rearView: 'Atrás',
    before: 'Antes',
    after: 'Después',
    compare: 'Antes / Después',
    undo: 'Deshacer',
    reset: 'Restablecer',
    save: 'Guardar foto',
    share: 'Compartir',
    lang: 'English',
    vehicle: '1 · Su vehículo',
    year: 'Año', make: 'Marca', model: 'Modelo',
    bodyShown: 'Tipo de carrocería',
    vinSummary: '¿Tiene el VIN? Encuentre el estilo exacto',
    vinPlaceholder: 'VIN de 17 caracteres',
    lookup: 'Buscar',
    package: '2 · Paquete',
    full: 'Vehículo completo',
    frontTwo: 'Solo 2 ventanas delanteras',
    rearHalf: 'Mitad trasera',
    addons: 'Complementos',
    windshieldFull: 'Parabrisas completo',
    sunstrip: 'Franja solar / visera',
    sunroof: 'Quemacocos',
    sunroofNone: 'Ninguno',
    sunroofNormal: 'Normal',
    sunroofPano: 'Panorámico',
    sunroofMx: 'Panorámico Model X',
    factory: 'Vidrio de privacidad de fábrica en ventanas traseras',
    noFactory: 'Sin polarizado de fábrica',
    shade: '3 · Tono de película cerámica Geoshield',
    shadeHelp: 'VLT = transmisión de luz visible. Un % más bajo es más oscuro. Claro / Ninguno deja ese vidrio sin polarizar.',
    all: 'Todo lo seleccionado',
    front: 'Lados delanteros',
    rear: 'Lados traseros',
    back: 'Vidrio trasero',
    windshield: 'Parabrisas',
    sunroofGlass: 'Quemacocos',
    clear: 'Claro',
    none: 'Ninguno',
    estimate: 'Total estimado',
    estimateNote: 'El precio final se confirma en el formulario de cotización.',
    saleNote: 'Oferta de fin de año: $50 de descuento en vehículo completo hasta el 2 de enero de 2027, hora del Pacífico. Los Tesla y los complementos mantienen el precio regular.',
    quote: 'Quiero mi cotización',
    legal: 'California limita el polarizado en el parabrisas y las ventanas delanteras. Consulte la ley vigente o pregúntenos qué le conviene a su vehículo.',
    foot: 'Las vistas de estudio usan carrocerías genéricas, no réplicas exactas. Los tonos en pantalla son aproximados. Datos del vehículo: NHTSA vPIC. Película: cerámica Geoshield.',
    pickVehicle: 'Elija su vehículo o un tipo de carrocería',
    shownAs: 'Se muestra como:',
    loadingPhoto: 'Cargando vista previa…',
    loading3d: 'Cargando visor 3D…',
    drag3d: 'Arrastre para girar · Frente / Lado / Atrás fijan la cámara',
    photoHint: 'Arrastre el control para comparar el vidrio claro con el polarizado elegido',
    film: 'Película cerámica Geoshield',
    brandLine: 'Coastal Tint · Lompoc, CA',
    shareTitle: 'Mi vista previa de Coastal Tint',
    copied: 'Enlace de la vista previa copiado',
    saved: 'Foto guardada',
    bodies: {
      sedan: 'Sedán', coupe: 'Cupé', hatchback: 'Hatchback', suv: 'SUV', large_suv: 'SUV grande',
      minivan: 'Minivan / Van', cargo_van: 'Van de carga', single_cab: 'Pickup cabina sencilla',
      crew_cab: 'Pickup cabina doble', ev: 'EV / Tesla',
    },
    shades: { 5: '5% · limusina', 15: '15% · oscuro', 20: '20% · popular', 35: '35% · medio', 50: '50% · claro', 75: '75% · casi claro' },
  },
};

const TINT_OPACITY = { 5: 0.96, 15: 0.90, 20: 0.84, 35: 0.70, 50: 0.52, 75: 0.30, 100: 0 };

const POPULAR_MAKES = ['Acura', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge', 'Ford', 'Genesis', 'GMC',
  'Honda', 'Hyundai', 'Infiniti', 'Jeep', 'Kia', 'Lexus', 'Lincoln', 'Mazda', 'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan',
  'Porsche', 'Ram', 'Rivian', 'Subaru', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'];

const vpicCache = new Map();
function vpic(path) {
  if (vpicCache.has(path)) return vpicCache.get(path);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  const url = VPIC + '/' + path + (path.indexOf('?') >= 0 ? '&' : '?') + 'format=json';
  const p = fetch(url, { signal: ctrl.signal })
    .then((r) => { if (!r.ok) throw new Error('vPIC HTTP ' + r.status); return r.json(); })
    .then((j) => j.Results || [])
    .finally(() => clearTimeout(timer));
  vpicCache.set(path, p);
  p.catch(() => vpicCache.delete(path));
  return p;
}
const VTYPES = { car: 'passenger car', mpv: 'multipurpose passenger vehicle (mpv)', truck: 'truck' };
const pretty = (n) => n.toLowerCase().replace(/(^|[\s\-\/])([a-z])/g, (m, a, b) => a + b.toUpperCase())
  .replace(/\bBmw\b/, 'BMW').replace(/\bGmc\b/, 'GMC').replace(/\bMini\b/, 'Mini');

async function getMakes() {
  const lists = await Promise.all(Object.values(VTYPES).map((t) => vpic('GetMakesForVehicleType/' + encodeURIComponent(t))));
  const map = new Map();
  for (const l of lists) for (const m of l) { const n = (m.MakeName || '').trim(); if (n) map.set(n.toUpperCase(), pretty(n)); }
  return [...map.values()].sort((a, b) => a.localeCompare(b));
}
async function getModels(make, year) {
  const mk = encodeURIComponent(make.toLowerCase());
  let failures = 0;
  const lists = await Promise.all(Object.entries(VTYPES).map(([k, t]) =>
    vpic('GetModelsForMakeYear/make/' + mk + '/modelyear/' + year + '/vehicletype/' + encodeURIComponent(t))
      .then((r) => r.map((x) => ({ name: String(x.Model_Name).trim(), vtype: k })))
      .catch(() => { failures++; return []; })));
  if (failures === lists.length) throw new Error('vPIC unreachable');
  const byName = new Map();
  for (const l of lists) for (const x of l) {
    const prev = byName.get(x.name);
    if (!prev) byName.set(x.name, x); else if (!prev.vtypes) prev.vtypes = [prev.vtype, x.vtype]; else prev.vtypes.push(x.vtype);
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}
async function decodeVin(vin) { const r = await vpic('DecodeVinValues/' + encodeURIComponent(vin)); return r[0] || null; }

const words = (list) => new RegExp('(^|[^a-z0-9])(' + list.join('|') + ')([^a-z0-9]|$)', 'i');
const RX_VAN = words(['transit', 'express', 'savana', 'sprinter', 'promaster', 'nv\\d*', 'e-series', 'econoline', 'metris',
  'city express', 'van', 'transit connect', 'astro', 'safari', 'id\\.? ?buzz']);
const RX_MINIVAN = words(['odyssey', 'sienna', 'pacifica', 'carnival', 'sedona', 'caravan', 'grand caravan', 'town (and|&) country',
  'quest', 'voyager', 'routan', 'previa', 'entourage', 'uplander', 'montana', 'freestar', 'windstar', 'mazda5', 'mazda 5', 'mpv']);
const RX_COUPE = words(['mustang', 'camaro', 'corvette', 'challenger', 'brz', '86', 'gr86', 'fr-s', 'supra', 'gr supra', 'mx-5',
  'miata', '370z', '350z', 'z', 'rc', 'rc f', 'lc', '911', '718', 'cayman', 'boxster', 'tt', 'r8', 'genesis coupe', 's2000',
  'viper', 'solstice', 'sky', 'm2', 'm4', 'm8', '2 series', '4 series', '8 series', 'z4', 'f-type', 'sl', 'slk', 'slc',
  'amg gt', 'gt-r', 'nsx', 'q60', 'tc', 'eclipse', 'crossfire', 'cr-z', 'coupe', 'convertible', 'cabrio(let)?',
  'roadster', 'spider', 'spyder']);
const RX_HATCH = words(['fit', 'golf', 'gti', 'golf r', 'e-golf', 'bolt', 'bolt ev', 'leaf', 'prius', 'prius c', 'prius prime',
  'versa note', 'spark', 'sonic', 'mirage', 'veloster', 'hardtop', 'cooper', 'clubman', '500', '500e', 'fiesta', 'i3',
  'elantra gt', 'rio 5-door', 'soul', 'cube', 'xb', 'matrix', 'vibe', 'c-max', 'ioniq', 'gr corolla', 'corolla im', 'im',
  'polestar 2', 'beetle', 'type r', 'model 3 hatch', 'hatch(back)?', 'sportback', 'liftback', '5-door']);
const RX_WAGON = words(['wagon', 'sportwagen', 'alltrack', 'outback', 'v60', 'v90', 'estate', 'avant', 'touring']);
const RX_XOVER = words(['c-hr', 'crosstrek', 'kona', 'niro', 'juke', 'hr-v', 'kicks', 'encore', 'trax', 'venue', 'seltos']);
const RX_LARGE_SUV = words(['suburban', 'yukon xl', 'escalade esv', 'expedition max', 'expedition el', 'sequoia', 'armada',
  'wagoneer l', 'grand wagoneer', 'navigator l', 'tahoe', 'yukon', 'expedition', 'sequoia', 'lx', 'qx80', 'land cruiser']);
const RX_CARGO = words(['transit', 'sprinter', 'promaster', 'express', 'savana', 'nv cargo', 'nv1500', 'nv2500', 'nv3500', 'metris']);
const RX_SINGLE = words(['regular cab', 'single cab', 'standard cab']);
const RX_MULTI = words(['civic', 'corolla', 'impreza', 'mazda3', '3', 'elantra', 'focus', 'cruze', 'accent', 'rio', 'yaris',
  'a3', 'a5', 'integra', 'golf']);

function inferBodyClass(model, vtype) {
  const n = model.toLowerCase();
  const types = model.vtypes || [vtype];
  if (vtype === 'truck' || types.includes('truck')) {
    if (RX_MINIVAN.test(n)) return { bodyClass: 'Minivan', why: 'vPIC type Truck, minivan model' };
    if (RX_VAN.test(n)) return { bodyClass: 'Van', why: 'vPIC type Truck, van model' };
    if (vtype === 'truck') return { bodyClass: 'Pickup', why: 'vPIC type Truck' };
  }
  if (vtype === 'mpv') {
    if (RX_MINIVAN.test(n)) return { bodyClass: 'Minivan', why: 'vPIC type MPV, minivan model' };
    if (RX_VAN.test(n)) return { bodyClass: 'Van', why: 'vPIC type MPV, van model' };
    return { bodyClass: 'Sport Utility Vehicle (SUV)/Multi-Purpose Vehicle (MPV)', why: 'vPIC type MPV (SUV / crossover)' };
  }
  if (vtype === 'car') {
    if (/convertible|cabrio|roadster|spyder|spider/.test(n)) return { bodyClass: 'Convertible/Cabriolet', why: 'vPIC type Passenger Car, convertible model' };
    if (/coupe/.test(n)) return { bodyClass: 'Coupe', why: 'vPIC type Passenger Car, coupe model' };
    if (RX_WAGON.test(n)) return { bodyClass: 'Wagon', why: 'vPIC type Passenger Car, wagon model' };
    if (/hatch/.test(n)) return { bodyClass: 'Hatchback/Liftback/Notchback', why: 'vPIC type Passenger Car, hatchback model' };
    if (RX_XOVER.test(n)) return { bodyClass: 'Crossover Utility Vehicle (CUV)', why: 'vPIC type Passenger Car, crossover model' };
    if (RX_COUPE.test(n)) return { bodyClass: 'Coupe', why: 'vPIC type Passenger Car, coupe model' };
    if (RX_HATCH.test(n)) return { bodyClass: 'Hatchback/Liftback/Notchback', why: 'vPIC type Passenger Car, hatchback model' };
    return { bodyClass: 'Sedan/Saloon', why: 'vPIC type Passenger Car' };
  }
  return { bodyClass: '', why: 'body style unknown' };
}

function teslaModelOf(make, model) {
  if (!/^tesla$/i.test(String(make || '').trim())) return null;
  const m = String(model || '');
  if (/model\s*x/i.test(m)) return 'X';
  if (/model\s*y/i.test(m)) return 'Y';
  if (/model\s*3/i.test(m)) return '3';
  if (/model\s*s/i.test(m)) return 'S';
  if (/cybertruck/i.test(m)) return 'Cybertruck';
  return 'EV';
}
const isModelX = (make, model) => teslaModelOf(make, model) === 'X';

function bodyFromBodyClass(bc, make, model) {
  const tesla = teslaModelOf(make, model);
  if (tesla === 'X' || tesla === 'Y') return tesla === 'X' ? 'large_suv' : 'suv';
  if (tesla === '3' || tesla === 'S' || tesla === 'EV') return 'ev';
  if (tesla === 'Cybertruck') return 'crew_cab';
  const b = String(bc || '').toLowerCase();
  const n = String(model || '').toLowerCase();
  if (!b && !n) return 'sedan';
  if (b.includes('pickup') || b.includes('sport utility truck')) {
    if (RX_SINGLE.test(n) || /regular cab|single cab/.test(n)) return 'single_cab';
    return 'crew_cab';
  }
  if (RX_CARGO.test(n) || b.includes('cargo')) return 'cargo_van';
  if (b.includes('minivan') || RX_MINIVAN.test(n)) return 'minivan';
  if (b.includes('van')) return 'minivan';
  if (RX_LARGE_SUV.test(n) || b.includes('large')) return 'large_suv';
  if (b.includes('sport utility') || b.includes('suv') || b.includes('crossover') || b.includes('cuv') ||
      b.includes('multi-purpose') || b.includes('mpv')) return 'suv';
  if (b.includes('convertible') || b.includes('cabriolet') || b.includes('coupe') || b.includes('roadster')) return 'coupe';
  if (b.includes('hatchback') || b.includes('liftback') || b.includes('wagon')) return 'hatchback';
  return 'sedan';
}

const h = (tag, attrs, ...kids) => {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
};

function shopDate(d, tz) {
  return d.toLocaleDateString('en-CA', { timeZone: tz || 'America/Los_Angeles' });
}
function money(n) { return '$' + Math.round(n); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

function ensureCss() {
  const probe = document.getElementById(ROOT_ID);
  if (probe && getComputedStyle(probe).getPropertyValue('--ctv-css').trim()) return;
  if (document.querySelector('link[data-ctv-css]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = new URL('tint-visualizer.css', import.meta.url).href; link.setAttribute('data-ctv-css', '');
  document.head.append(link);
}

function mergePricing(base, over) {
  if (!over || typeof over !== 'object') return base;
  const out = clone(base);
  for (const k of Object.keys(over)) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && out[k] && typeof out[k] === 'object') {
      out[k] = mergePricing(out[k], over[k]);
    } else out[k] = over[k];
  }
  return out;
}

function mount(root) {
  if (root.__ctv) return root.__ctv;
  ensureCss();
  const fileBase = new URL('.', import.meta.url).href;
  let assetBase = root.getAttribute('data-asset-base') || fileBase;
  if (assetBase.slice(-1) !== '/') assetBase += '/';
  const quoteUrl = root.getAttribute('data-quote-url') || '/contact/';
  const pricingUrl = root.getAttribute('data-pricing-url');
  const autoRotateWanted = root.getAttribute('data-autorotate') === 'true';

  let pricing = clone(CTV_PRICING);
  let lang = 'en';
  const t = (k) => (I18N[lang][k] != null ? I18N[lang][k] : I18N.en[k]);
  const tb = (k) => (I18N[lang].bodies[k] || I18N.en.bodies[k] || k);

  const state = {
    mode: 'photo', view: 'side', body: 'sedan', group: 'all', pkg: 'full',
    windshieldMode: 'none', sunroofType: 'none', sunroofTypeByUser: false,
    factoryTint: false, compare: 0.5, compareOn: true,
    vlt: { windshield: DEFAULT_VLT, front: DEFAULT_VLT, rear: DEFAULT_VLT, back: DEFAULT_VLT, sunroof: DEFAULT_VLT },
    year: '', make: '', model: '', vin: '', bodyClass: '', bodySource: 'default',
  };
  const history = [];
  const snapshot = () => clone({
    body: state.body, group: state.group, pkg: state.pkg, windshieldMode: state.windshieldMode,
    sunroofType: state.sunroofType, factoryTint: state.factoryTint, vlt: state.vlt, view: state.view,
  });
  function pushHistory() {
    history.push(snapshot());
    if (history.length > 40) history.shift();
  }
  function restore(s) {
    Object.assign(state, s, { vlt: clone(s.vlt) });
    applyAll();
  }

  root.classList.add('ctv-root', 'ctv-mode-photo');
  root.textContent = '';

  const langBtn = h('button', { type: 'button', class: 'ctv-chip', 'data-ctv': 'lang' });
  const photoBtn = h('button', { type: 'button', class: 'ctv-chip', 'data-ctv': 'photo', 'aria-pressed': 'true' });
  const threeBtn = h('button', { type: 'button', class: 'ctv-chip', 'data-ctv': '3d', 'aria-pressed': 'false' });
  const viewBtns = {};
  const viewBar = h('div', { class: 'ctv-viewbar', role: 'group' },
    VIEWS.map((v) => (viewBtns[v] = h('button', { type: 'button', class: 'ctv-chip', 'data-view': v, 'aria-pressed': 'false' }, ''))));
  const undoBtn = h('button', { type: 'button', class: 'ctv-btn', 'data-ctv': 'undo' });
  const resetBtn = h('button', { type: 'button', class: 'ctv-btn', 'data-ctv': 'reset' });
  const saveBtn = h('button', { type: 'button', class: 'ctv-btn', 'data-ctv': 'save' });
  const shareBtn = h('button', { type: 'button', class: 'ctv-btn', 'data-ctv': 'share' });
  const compareToggle = h('button', { type: 'button', class: 'ctv-chip', 'data-ctv': 'compare', 'aria-pressed': 'true' });

  const stage = h('div', { class: 'ctv-stage', role: 'img' });
  const vehLabel = h('div', { class: 'ctv-veh' });
  const vehNote = h('div', { class: 'ctv-veh-note' });
  const loaderText = h('span', { class: 'ctv-loader-text' });
  const loader = h('div', { class: 'ctv-loader', 'aria-live': 'polite' }, h('span', { class: 'ctv-spinner', 'aria-hidden': 'true' }), loaderText);
  const hint = h('div', { class: 'ctv-hint' });
  const photoBase = h('img', { class: 'ctv-photo-base', alt: '' });
  const photoClear = h('img', { class: 'ctv-photo-clear', alt: '' });
  const tintLayer = h('div', { class: 'ctv-tint-layer' });
  const masks = {};
  for (const g of PHOTO_GROUPS) {
    masks[g] = h('div', { class: 'ctv-mask', 'data-mask': g });
    tintLayer.append(masks[g]);
  }
  const clearClip = h('div', { class: 'ctv-clear-clip' }, photoClear);
  const beforeTag = h('div', { class: 'ctv-compare-tag ctv-before' });
  const afterTag = h('div', { class: 'ctv-compare-tag ctv-after' });
  const compareBar = h('div', { class: 'ctv-compare-bar', role: 'slider', tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '100' },
    h('div', { class: 'ctv-compare-knob' }));
  const photoFrame = h('div', { class: 'ctv-photo-frame' }, photoBase, tintLayer, clearClip, beforeTag, afterTag, compareBar);
  const photoWrap = h('div', { class: 'ctv-photo' }, photoFrame);
  stage.append(photoWrap, h('div', { class: 'ctv-veh-wrap', 'aria-live': 'polite' }, vehLabel, vehNote), loader, hint);

  const priceValue = h('div', { class: 'ctv-price', 'data-ctv': 'price' });
  const priceNote = h('div', { class: 'ctv-price-note' });
  const saleNote = h('div', { class: 'ctv-sale' });
  const priceBar = h('div', { class: 'ctv-pricebar' },
    h('div', null, h('div', { class: 'ctv-small', 'data-ctv': 'estimate-label' }), priceValue, saleNote, priceNote));
  const cta = h('a', { class: 'ctv-cta', href: quoteUrl, 'data-ctv': 'quote' });
  let quoteBase, quoteExternal = false;
  try {
    quoteBase = new URL(quoteUrl, location.href);
    quoteExternal = quoteBase.origin !== location.origin;
  } catch (e) { quoteBase = null; }
  if (quoteExternal) { cta.target = '_blank'; cta.rel = 'noopener'; }

  const yearSel = h('select', { class: 'ctv-select', 'aria-label': 'Year' });
  const makeSel = h('select', { class: 'ctv-select', 'aria-label': 'Make', disabled: true });
  const modelSel = h('select', { class: 'ctv-select', 'aria-label': 'Model', disabled: true });
  yearSel.append(h('option', { value: '' }, 'Year'));
  const nowY = new Date().getFullYear();
  for (let y = nowY + 1; y >= 1990; y--) yearSel.append(h('option', { value: String(y) }, String(y)));
  makeSel.append(h('option', { value: '' }, 'Make'));
  modelSel.append(h('option', { value: '' }, 'Model'));
  const status = h('div', { class: 'ctv-status', role: 'status' });
  const bodyBtns = {};
  const bodyRow = h('div', { class: 'ctv-pills', role: 'group' },
    BODIES.map((b) => (bodyBtns[b.key] = h('button', { type: 'button', class: 'ctv-pill', 'aria-pressed': 'false', 'data-body': b.key,
      onclick: () => { pushHistory(); state.bodySource = 'manual'; setBody(b.key); } }))));
  const bodyNote = h('div', { class: 'ctv-small' });
  const vinInput = h('input', { type: 'text', class: 'ctv-input', maxlength: '17', autocomplete: 'off', spellcheck: 'false' });
  const vinMsg = h('div', { class: 'ctv-small' });
  const vinBtn = h('button', { type: 'button', class: 'ctv-btn' });
  const vinSummary = h('summary');
  const vinBox = h('details', { class: 'ctv-vin' }, vinSummary, h('div', { class: 'ctv-vin-row' }, vinInput, vinBtn), vinMsg);

  const pkgBtns = {};
  const pkgRow = h('div', { class: 'ctv-wrap' },
    PACKAGES.map((p) => (pkgBtns[p] = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-pkg': p, 'aria-pressed': 'false',
      onclick: () => { pushHistory(); setPackage(p); } }))));
  const addonFull = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-addon': 'windshield', 'aria-pressed': 'false' });
  const addonStrip = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-addon': 'sunstrip', 'aria-pressed': 'false' });
  const srBtns = {};
  const srRow = h('div', { class: 'ctv-wrap' },
    SUNROOF_TYPES.map((k) => (srBtns[k] = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-srtype': k, 'aria-pressed': 'false',
      onclick: () => { pushHistory(); setSunroofType(k, true); } }))));
  const factoryBtn = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-ctv': 'factory', 'aria-pressed': 'false' });
  const noFactoryBtn = h('button', { type: 'button', class: 'ctv-pill ctv-pill-sm', 'data-ctv': 'nofactory', 'aria-pressed': 'false' });
  const factoryRow = h('div', { class: 'ctv-wrap' }, factoryBtn, noFactoryBtn);

  const groupBtns = {};
  const groupKeys = ['all', 'front', 'rear', 'back', 'windshield', 'sunroof'];
  const groupRow = h('div', { class: 'ctv-tabs', role: 'tablist' },
    groupKeys.map((g) => (groupBtns[g] = h('button', { type: 'button', role: 'tab', class: 'ctv-tab', 'data-group': g,
      'aria-selected': 'false', onclick: () => selectGroup(g) }, h('span', { class: 'ctv-tab-l' }), h('span', { class: 'ctv-tab-v' })))));
  const presetBtns = [];
  const clearBtn = h('button', { type: 'button', class: 'ctv-preset', 'data-vlt': '100', 'aria-pressed': 'false' },
    h('span', { class: 'ctv-sw', 'aria-hidden': 'true', style: '--ctv-shade:0' }), h('span', { class: 'ctv-preset-l' }));
  const noneBtn = h('button', { type: 'button', class: 'ctv-preset', 'data-vlt': 'none', 'aria-pressed': 'false' },
    h('span', { class: 'ctv-sw', 'aria-hidden': 'true', style: '--ctv-shade:0' }), h('span', { class: 'ctv-preset-l' }));
  for (const v of SHADES) {
    presetBtns.push(h('button', { type: 'button', class: 'ctv-preset', 'data-vlt': String(v), 'aria-pressed': 'false',
      style: '--ctv-shade:' + TINT_OPACITY[v].toFixed(2), onclick: () => { pushHistory(); setTint(state.group, v); } },
    h('span', { class: 'ctv-sw', 'aria-hidden': 'true' }), v + '%'));
  }
  const shadeHelp = h('p', { class: 'ctv-small' });
  const legal = h('p', { class: 'ctv-note' });
  const filmNote = h('p', { class: 'ctv-small' });

  const yearLab = h('span'); const makeLab = h('span'); const modelLab = h('span');
  const hVehicle = h('h3', { class: 'ctv-h' });
  const hPackage = h('h3', { class: 'ctv-h' });
  const hShade = h('h3', { class: 'ctv-h' });
  const bodyShownLab = h('span');
  const addonLab = h('div', { class: 'ctv-small' });
  const sunroofLab = h('div', { class: 'ctv-small' });

  const panel = h('div', { class: 'ctv-panel' },
    h('section', { class: 'ctv-sec' }, hVehicle,
      h('div', { class: 'ctv-fields' }, h('label', { class: 'ctv-field' }, yearLab, yearSel),
        h('label', { class: 'ctv-field' }, makeLab, makeSel),
        h('label', { class: 'ctv-field ctv-full' }, modelLab, modelSel)),
      status, h('div', { class: 'ctv-field' }, bodyShownLab, bodyRow), bodyNote, vinBox),
    h('section', { class: 'ctv-sec' }, hPackage, pkgRow, addonLab,
      h('div', { class: 'ctv-wrap' }, addonFull, addonStrip), sunroofLab, srRow, factoryRow),
    h('section', { class: 'ctv-sec' }, hShade, groupRow,
      h('div', { class: 'ctv-presets', role: 'group' }, presetBtns, clearBtn, noneBtn),
      shadeHelp, filmNote, legal));

  const titleEl = h('div', { class: 'ctv-title' });
  const foot = h('p', { class: 'ctv-foot' });
  root.append(
    h('div', { class: 'ctv-head' },
      h('div', null, h('div', { class: 'ctv-brand' }, 'Coastal ', h('span', null, 'Tint')), titleEl),
      h('div', { class: 'ctv-head-actions' }, langBtn, photoBtn, threeBtn)),
    h('div', { class: 'ctv-grid' },
      h('div', { class: 'ctv-main' }, stage,
        h('div', { class: 'ctv-toolbar' }, viewBar, compareToggle),
        priceBar, cta,
        h('div', { class: 'ctv-actions' }, undoBtn, resetBtn, saveBtn, shareBtn)),
      panel),
    foot);

  /* ---------- photo mode ---------- */
  const modelKey = () => {
    const tesla = teslaModelOf(state.make, state.model);
    if (state.body === 'ev' || tesla) {
      if (tesla === 'Y' || tesla === 'X') return 'suv';
      return 'sedan';
    }
    return (BODY_MAP[state.body] || BODY_MAP.sedan).model;
  };
  const photoUrl = (view) => fileBase + 'photos/' + modelKey() + '-' + view + '.webp';
  const maskUrl = (view, g) => fileBase + 'masks/' + modelKey() + '-' + view + '-' + g + '.png';

  function selectedGroups() {
    const g = [];
    if (state.pkg === 'full' || state.pkg === 'front_two') g.push('front');
    if (state.pkg === 'full' || state.pkg === 'rear_half') { g.push('rear'); g.push('back'); }
    if (state.windshieldMode === 'full') g.push('windshield');
    if (state.windshieldMode === 'strip') g.push('sunstrip');
    if (state.sunroofType !== 'none') g.push('sunroof');
    return g;
  }
  function groupVlt(g) {
    if (g === 'sunstrip' || g === 'windshield') return state.vlt.windshield;
    return state.vlt[g] == null ? DEFAULT_VLT : state.vlt[g];
  }
  function isClear(v) { return v == null || v >= CLEAR; }
  function opacityFor(g) {
    const selected = selectedGroups();
    let v = groupVlt(g);
    if (g === 'rear' || g === 'back') {
      if (state.factoryTint && (isClear(v) || selected.indexOf(g) < 0)) return 0.38;
    }
    if (selected.indexOf(g) < 0) return 0;
    if (isClear(v)) return 0;
    return TINT_OPACITY[v] != null ? TINT_OPACITY[v] : 0.6;
  }

  function paintPhoto() {
    const view = state.view;
    const src = photoUrl(view);
    photoBase.src = src; photoClear.src = src;
    photoBase.alt = tb(state.body) + ' ' + view;
    for (const g of PHOTO_GROUPS) {
      const url = maskUrl(view, g);
      masks[g].style.webkitMaskImage = 'url("' + url + '")';
      masks[g].style.maskImage = 'url("' + url + '")';
      masks[g].style.opacity = String(opacityFor(g));
    }
    const pct = Math.round(state.compare * 100);
    clearClip.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)';
    compareBar.style.left = pct + '%';
    compareBar.setAttribute('aria-valuenow', String(pct));
    const showCompare = state.compareOn && state.mode === 'photo';
    clearClip.hidden = !showCompare;
    compareBar.hidden = !showCompare;
    beforeTag.hidden = !showCompare;
    afterTag.hidden = !showCompare;
    photoWrap.hidden = state.mode !== 'photo';
  }

  function setCompareFromEvent(ev) {
    const r = photoFrame.getBoundingClientRect();
    const x = ('touches' in ev ? ev.touches[0].clientX : ev.clientX) - r.left;
    state.compare = Math.max(0.04, Math.min(0.96, x / Math.max(1, r.width)));
    paintPhoto();
  }
  let dragging = false;
  compareBar.addEventListener('pointerdown', (e) => { dragging = true; compareBar.setPointerCapture(e.pointerId); setCompareFromEvent(e); stopSpin(); });
  compareBar.addEventListener('pointermove', (e) => { if (dragging) setCompareFromEvent(e); });
  compareBar.addEventListener('pointerup', () => { dragging = false; });
  photoFrame.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'photo' || !state.compareOn) return;
    if (e.target === compareBar || compareBar.contains(e.target)) return;
    dragging = true; setCompareFromEvent(e);
  });
  photoFrame.addEventListener('pointermove', (e) => { if (dragging && state.mode === 'photo') setCompareFromEvent(e); });
  photoFrame.addEventListener('pointerup', () => { dragging = false; });

  /* ---------- 3D (lazy) ---------- */
  let T = null, renderer, scene, camera, controls, sun, gltfLoader, dirty = true, visible = true;
  const modelCache = new Map();
  let current = null, loadToken = 0, threeReady = null;
  const GROUPS3D = {
    windshield: ['glass_windshield'],
    front: ['glass_front_left', 'glass_front_right'],
    rear: ['glass_rear_left', 'glass_rear_right', 'glass_quarter_left', 'glass_quarter_right'],
    back: ['glass_back'],
    sunroof: ['glass_sunroof'],
  };
  const ALL_PANES = [].concat(...Object.values(GROUPS3D));
  const STRIP_FRACTION = 0.25;

  function applyVLT(m, v) {
    const op = isClear(v) ? 0.18 : (TINT_OPACITY[v] != null ? TINT_OPACITY[v] : 0.6);
    m.opacity = Math.min(0.97, Math.max(0.16, op));
    const c = isClear(v) ? 0.45 : 0.02;
    m.color.setRGB(c, c * 1.1, c * 1.2, T.LinearSRGBColorSpace);
    m.needsUpdate = true;
  }
  function paintGlass3d() {
    if (!current || !T) return;
    const p = current.panes;
    const selected = selectedGroups();
    for (const g of ['front', 'rear', 'back', 'sunroof']) {
      for (const n of GROUPS3D[g]) {
        if (!p[n]) continue;
        if (g === 'sunroof') {
          const none = state.sunroofType === 'none';
          if (current.srCover) { current.srCover.visible = none; p[n].visible = !none; }
          if (none) continue;
        }
        let v = state.vlt[g];
        if ((g === 'rear' || g === 'back') && state.factoryTint && (selected.indexOf(g) < 0 || isClear(v))) v = 20;
        else if (selected.indexOf(g) < 0) v = CLEAR;
        applyVLT(p[n].material, v);
      }
    }
    const ws = current.ws;
    if (ws) {
      if (state.windshieldMode === 'full' && !isClear(state.vlt.windshield)) applyVLT(ws.main.material, state.vlt.windshield);
      else applyVLT(ws.main.material, CLEAR);
      ws.main.material.clippingPlanes = state.windshieldMode === 'strip' ? [ws.belowPlane] : null;
      ws.strip.visible = state.windshieldMode === 'strip' && !isClear(state.vlt.windshield);
      applyVLT(ws.strip.material, Math.min(state.vlt.windshield, 15));
      if (ws.edge) ws.edge.visible = ws.strip.visible;
    }
    dirty = true;
  }

  async function initThree() {
    if (threeReady) return threeReady;
    threeReady = (async () => {
      const [THREE, { OrbitControls }, { GLTFLoader }, { RoomEnvironment }, { MeshoptDecoder }] = await Promise.all([
        import(CDN + '/+esm'),
        import(CDN + '/examples/jsm/controls/OrbitControls.js/+esm'),
        import(CDN + '/examples/jsm/loaders/GLTFLoader.js/+esm'),
        import(CDN + '/examples/jsm/environments/RoomEnvironment.js/+esm'),
        import(CDN + '/examples/jsm/libs/meshopt_decoder.module.js/+esm'),
      ]);
      T = THREE;
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = T.NeutralToneMapping;
      renderer.localClippingEnabled = true;
      renderer.shadowMap.enabled = true;
      renderer.domElement.className = 'ctv-canvas';
      stage.prepend(renderer.domElement);
      scene = new T.Scene();
      const pmrem = new T.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(-4.6, 1.9, 5.6);
      sun = new T.DirectionalLight(0xffffff, 2.0);
      sun.position.set(3.5, 8, 4.5); sun.castShadow = true;
      const fill = new T.DirectionalLight(0xdfeaf5, 0.6);
      fill.position.set(-5, 3, -4);
      scene.add(sun, sun.target, fill, new T.HemisphereLight(0xeef5ff, 0x9a948a, 0.55));
      const ground = new T.Mesh(new T.CircleGeometry(14, 64), new T.ShadowMaterial({ opacity: 0.22 }));
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
      controls.minPolarAngle = 0.2; controls.maxPolarAngle = Math.PI / 2 - 0.06;
      controls.autoRotate = false; controls.autoRotateSpeed = 0.9;
      controls.addEventListener('start', () => { stopSpin(); root.classList.add('ctv-touched'); });
      controls.addEventListener('change', () => { dirty = true; });
      gltfLoader = new GLTFLoader();
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);
      const ro = new ResizeObserver(resize3d); ro.observe(stage); resize3d();
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(stage);
      renderer.setAnimationLoop(() => {
        if (!visible || state.mode !== '3d') return;
        const moved = controls.update();
        if (moved || dirty) { renderer.render(scene, camera); dirty = false; }
      });
    })();
    return threeReady;
  }
  function resize3d() {
    if (!renderer) return;
    const w = stage.clientWidth, hh = stage.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh; camera.fov = w / hh < 1 ? 40 : 32; camera.updateProjectionMatrix();
    if (current) fitLimits(current, false);
    dirty = true;
  }
  function fitDistance(entry) {
    const vf = T.MathUtils.degToRad(camera.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    return (entry.radius / Math.sin(Math.min(vf, hf) / 2)) * (camera.aspect < 1.4 ? 0.92 : 0.74);
  }
  function fitLimits(entry, moveCamera) {
    const d = fitDistance(entry);
    controls.target.copy(entry.target);
    controls.minDistance = d * 0.6; controls.maxDistance = d * 1.6;
    if (moveCamera) {
      const dir = moveCamera === 'reset' ? new T.Vector3(-4.6, 1.3, 5.6).normalize()
        : camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(entry.target).addScaledVector(dir, d);
    }
    controls.update();
  }
  function prepareModel(gltf, body) {
    const car = gltf.scene;
    const panes = {};
    let paint = null, srCover = null;
    car.traverse((o) => {
      if (!o.isMesh) return;
      if (!paint && o.material && o.material.name === 'mat_body_paint') paint = o.material;
      o.castShadow = true;
      if (ALL_PANES.indexOf(o.name) >= 0) {
        const src = o.material;
        o.material = new T.MeshPhysicalMaterial({ name: src.name, color: 0x050608, roughness: 0.05, metalness: 0,
          transparent: true, depthWrite: false, side: T.DoubleSide });
        o.renderOrder = 2; o.castShadow = false; panes[o.name] = o;
      }
    });
    const sr = panes.glass_sunroof;
    if (sr && paint && sr.parent) {
      const cover = new T.Mesh(sr.geometry, paint.clone());
      cover.material.side = T.DoubleSide; cover.visible = false; cover.name = 'glass_sunroof_cover';
      cover.position.copy(sr.position); cover.quaternion.copy(sr.quaternion); cover.scale.copy(sr.scale);
      sr.parent.add(cover); srCover = cover;
    }
    const box = new T.Box3().setFromObject(car);
    const size = box.getSize(new T.Vector3()), center = box.getCenter(new T.Vector3());
    const entry = { scene: car, panes, body, size, target: new T.Vector3(center.x, box.min.y + size.y * 0.42, center.z),
      radius: Math.max(size.x, size.z) * 0.5 * 1.08 + 0.15, ws: null, srCover };
    const w = panes.glass_windshield;
    if (w) {
      w.updateWorldMatrix(true, false);
      const pos = w.geometry.attributes.position, v = new T.Vector3(), pts = [];
      let minX = Infinity, maxX = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(w.matrixWorld); pts.push(v.clone());
        minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      const midX = (minX + maxX) / 2, band = (maxX - minX) * 0.08;
      let top = null, bot = null;
      for (const q of pts) {
        if (Math.abs(q.x - midX) > band) continue;
        if (!top || q.y > top.y) top = q;
        if (!bot || q.y < bot.y) bot = q;
      }
      if (!top || !bot) { const wb = new T.Box3().setFromObject(w); top = new T.Vector3(midX, wb.max.y, wb.min.z); bot = new T.Vector3(midX, wb.min.y, wb.max.z); }
      const up = new T.Vector3(0, top.y - bot.y, top.z - bot.z);
      const glassLen = up.length(); up.normalize();
      const cut = up.dot(top) - glassLen * STRIP_FRACTION;
      const strip = new T.Mesh(w.geometry, w.material.clone());
      strip.renderOrder = 4; strip.material.clippingPlanes = [new T.Plane(up.clone(), -cut)];
      w.add(strip);
      const edge = new T.Mesh(w.geometry, new T.MeshBasicMaterial({ color: 0xc9d3dc, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }));
      edge.material.clippingPlanes = [new T.Plane(up.clone().negate(), cut), new T.Plane(up.clone(), -(cut - 0.007))];
      w.add(edge);
      entry.ws = { main: w, strip, edge, belowPlane: new T.Plane(up.clone().negate(), cut) };
    }
    return entry;
  }
  function loadBody3d(model) {
    if (modelCache.has(model)) return modelCache.get(model);
    const p = new Promise((resolve, reject) => {
      gltfLoader.load(assetBase + model + '.glb', (gltf) => resolve(prepareModel(gltf, model)), undefined, reject);
    });
    modelCache.set(model, p);
    p.catch(() => modelCache.delete(model));
    return p;
  }
  async function show3d() {
    const token = ++loadToken;
    loader.hidden = false; loader.classList.remove('ctv-err');
    loaderText.textContent = t('loading3d');
    try {
      await initThree();
      const entry = await loadBody3d(modelKey());
      if (token !== loadToken) return;
      if (current) scene.remove(current.scene);
      current = entry; scene.add(entry.scene);
      fitLimits(entry, 'reset');
      paintGlass3d();
      snapCamera(state.view);
      loader.hidden = true;
      root.setAttribute('data-state', 'ready');
    } catch (err) {
      console.warn('[Coastal Tint visualizer]', err);
      loader.hidden = false; loader.classList.add('ctv-err');
      loaderText.textContent = 'Couldn’t load the 3D preview.';
    }
  }
  function snapCamera(view) {
    if (!controls || !current || !T) return;
    stopSpin();
    const d = fitDistance(current);
    const target = current.target;
    const pos = target.clone();
    if (view === 'front') pos.add(new T.Vector3(0.2, 0.35, d));
    else if (view === 'rear') pos.add(new T.Vector3(-0.15, 0.35, -d));
    else pos.add(new T.Vector3(d, 0.32, 0.1));
    camera.position.copy(pos); controls.update(); dirty = true;
  }
  function stopSpin() { if (controls) controls.autoRotate = false; }

  /* ---------- pricing ---------- */
  function saleActive(at) {
    const day = shopDate(at || new Date(), pricing.sale.timeZone);
    return day >= pricing.sale.start && day <= pricing.sale.end;
  }
  function teslaKind() { return teslaModelOf(state.make, state.model); }
  function fullVehiclePrice() {
    const tesla = teslaKind();
    if (tesla === '3') return pricing.tesla.front3Y + pricing.tesla.model3RearBottom;
    if (tesla === 'Y' || tesla === 'X') return pricing.tesla.front3Y + pricing.tesla.rearXY;
    const g = pricing.bodyGlass[state.body] || pricing.bodyGlass.sedan;
    return g.doors * pricing.doorWindow + (g.rear ? pricing.rearWindshield : 0) + g.extra * pricing.largeSuvExtraWindow;
  }
  function frontTwoPrice() {
    const tesla = teslaKind();
    if (tesla === '3' || tesla === 'Y') return pricing.tesla.front3Y;
    if (tesla === 'X') return pricing.tesla.frontX;
    return 2 * pricing.doorWindow;
  }
  function rearHalfPrice() {
    return Math.max(0, fullVehiclePrice() - frontTwoPrice());
  }
  function windshieldPrice() {
    const tesla = teslaKind();
    if (tesla === 'X') return pricing.tesla.frontX;
    if (tesla === '3' || tesla === 'Y') return pricing.tesla.front3Y;
    return pricing.frontWindshield;
  }
  function estimate() {
    let total = 0;
    const lines = [];
    if (state.pkg === 'full') { total += fullVehiclePrice(); lines.push(['full', fullVehiclePrice()]); }
    else if (state.pkg === 'front_two') { total += frontTwoPrice(); lines.push(['front_two', frontTwoPrice()]); }
    else if (state.pkg === 'rear_half') { total += rearHalfPrice(); lines.push(['rear_half', rearHalfPrice()]); }
    if (state.windshieldMode === 'full') { total += windshieldPrice(); lines.push(['windshield', windshieldPrice()]); }
    if (state.windshieldMode === 'strip') { total += pricing.sunStrip; lines.push(['sunstrip', pricing.sunStrip]); }
    if (state.sunroofType === 'normal') { total += pricing.sunroof.normal; lines.push(['sunroof', pricing.sunroof.normal]); }
    if (state.sunroofType === 'panoramic') { total += pricing.sunroof.panoramic; lines.push(['sunroof', pricing.sunroof.panoramic]); }
    if (state.sunroofType === 'model_x_panoramic') { total += pricing.sunroof.modelXPanoramic; lines.push(['sunroof', pricing.sunroof.modelXPanoramic]); }
    let saleOff = 0;
    const tesla = teslaKind();
    if (state.pkg === 'full' && saleActive() && !(pricing.sale.excludeTesla && tesla)) {
      const regular = fullVehiclePrice();
      if (regular >= pricing.standardFullVehicle) saleOff = pricing.sale.offDollars;
    }
    return { regular: total, saleOff, total: total - saleOff, lines, sale: saleOff > 0 };
  }

  /* ---------- quote ---------- */
  function quoteBody() {
    const tesla = teslaKind();
    if (tesla === 'Y' || tesla === 'X') return 'suv';
    if (tesla) return 'sedan';
    return (BODY_MAP[state.body] || BODY_MAP.sedan).quote;
  }
  function shadeParam(v) { return isClear(v) ? 'clear' : (v + '%'); }
  function quoteParams() {
    const p = new URLSearchParams();
    const veh = [state.year, state.make, state.model].filter(Boolean).join(' ');
    if (veh) p.set('vehicle', veh);
    if (state.year) p.set('year', state.year);
    if (state.make) p.set('make', state.make);
    if (state.model) p.set('model', state.model);
    if (state.vin) p.set('vin', state.vin);
    p.set('body', quoteBody());
    const selected = selectedGroups();
    const sent = [];
    if (selected.indexOf('front') >= 0) { p.set('front', shadeParam(state.vlt.front)); if (!isClear(state.vlt.front)) sent.push(state.vlt.front); }
    if (selected.indexOf('rear') >= 0) { p.set('rear', shadeParam(state.vlt.rear)); if (!isClear(state.vlt.rear)) sent.push(state.vlt.rear); }
    if (selected.indexOf('back') >= 0) { p.set('back', shadeParam(state.vlt.back)); if (!isClear(state.vlt.back)) sent.push(state.vlt.back); }
    if (state.windshieldMode === 'full') p.set('windshield', shadeParam(state.vlt.windshield));
    if (state.windshieldMode === 'strip' && !isClear(state.vlt.windshield)) p.set('vlt_sunstrip', String(state.vlt.windshield));
    if (state.sunroofType !== 'none') p.set('sunroof', shadeParam(state.vlt.sunroof));
    p.set('sunroof_type', state.sunroofType);
    if (state.windshieldMode === 'none' && sent.length && sent.every((v) => v === sent[0])) p.set('vlt', String(sent[0]));
    p.set('service', 'tint');
    p.set('source', 'tint-visualizer');
    p.set('utm_source', 'website');
    p.set('utm_medium', 'visualizer');
    p.set('utm_campaign', 'tint-visualizer');
    return p;
  }
  function updateQuoteHref() {
    const p = quoteParams();
    if (quoteBase) {
      const u = new URL(quoteBase.href);
      p.forEach((v, k) => u.searchParams.set(k, v));
      cta.href = quoteExternal ? u.href : u.pathname + u.search + u.hash;
    } else cta.href = quoteUrl + (quoteUrl.indexOf('?') >= 0 ? '&' : '?') + p;
    root.setAttribute('data-quote-href', cta.getAttribute('href'));
  }

  /* ---------- UI sync ---------- */
  function applyLang() {
    titleEl.textContent = t('title');
    langBtn.textContent = t('lang');
    photoBtn.textContent = t('photo');
    threeBtn.textContent = t('threeD');
    viewBtns.front.textContent = t('frontView');
    viewBtns.side.textContent = t('sideView');
    viewBtns.rear.textContent = t('rearView');
    compareToggle.textContent = t('compare');
    undoBtn.textContent = t('undo');
    resetBtn.textContent = t('reset');
    saveBtn.textContent = t('save');
    shareBtn.textContent = t('share');
    beforeTag.textContent = t('before');
    afterTag.textContent = t('after');
    hVehicle.textContent = t('vehicle');
    yearLab.textContent = t('year'); makeLab.textContent = t('make'); modelLab.textContent = t('model');
    yearSel.options[0].textContent = t('year');
    makeSel.options[0].textContent = t('make');
    if (modelSel.options[0]) modelSel.options[0].textContent = t('model');
    bodyShownLab.textContent = t('bodyShown');
    vinSummary.textContent = t('vinSummary');
    vinInput.placeholder = t('vinPlaceholder');
    vinBtn.textContent = t('lookup');
    hPackage.textContent = t('package');
    pkgBtns.full.textContent = t('full');
    pkgBtns.front_two.textContent = t('frontTwo');
    pkgBtns.rear_half.textContent = t('rearHalf');
    addonLab.textContent = t('addons');
    addonFull.textContent = t('windshieldFull');
    addonStrip.textContent = t('sunstrip');
    sunroofLab.textContent = t('sunroof');
    srBtns.none.textContent = t('sunroofNone');
    srBtns.normal.textContent = t('sunroofNormal');
    srBtns.panoramic.textContent = t('sunroofPano');
    srBtns.model_x_panoramic.textContent = t('sunroofMx');
    factoryBtn.textContent = t('factory');
    noFactoryBtn.textContent = t('noFactory');
    hShade.textContent = t('shade');
    shadeHelp.textContent = t('shadeHelp');
    filmNote.textContent = t('film');
    legal.textContent = t('legal');
    foot.textContent = t('foot');
    priceNote.textContent = t('estimateNote');
    root.querySelector('[data-ctv="estimate-label"]').textContent = t('estimate');
    clearBtn.querySelector('.ctv-preset-l').textContent = t('clear');
    noneBtn.querySelector('.ctv-preset-l').textContent = t('none');
    for (const b of BODIES) bodyBtns[b.key].textContent = tb(b.key);
    const labels = { all: t('all'), front: t('front'), rear: t('rear'), back: t('back'), windshield: t('windshield'), sunroof: t('sunroofGlass') };
    for (const g of groupKeys) groupBtns[g].querySelector('.ctv-tab-l').textContent = labels[g];
    hint.textContent = state.mode === '3d' ? t('drag3d') : t('photoHint');
  }

  function syncUI() {
    photoBtn.setAttribute('aria-pressed', String(state.mode === 'photo'));
    threeBtn.setAttribute('aria-pressed', String(state.mode === '3d'));
    compareToggle.setAttribute('aria-pressed', String(state.compareOn));
    for (const v of VIEWS) viewBtns[v].setAttribute('aria-pressed', String(state.view === v));
    for (const k in bodyBtns) bodyBtns[k].setAttribute('aria-pressed', String(k === state.body));
    for (const p of PACKAGES) pkgBtns[p].setAttribute('aria-pressed', String(state.pkg === p));
    addonFull.setAttribute('aria-pressed', String(state.windshieldMode === 'full'));
    addonStrip.setAttribute('aria-pressed', String(state.windshieldMode === 'strip'));
    const mx = isModelX(state.make, state.model);
    srBtns.model_x_panoramic.hidden = !mx;
    for (const k of SUNROOF_TYPES) srBtns[k].setAttribute('aria-pressed', String(state.sunroofType === k));
    factoryRow.hidden = !FACTORY_BODIES.has(state.body);
    factoryBtn.setAttribute('aria-pressed', String(state.factoryTint));
    noFactoryBtn.setAttribute('aria-pressed', String(!state.factoryTint));
    const selected = selectedGroups();
    for (const g of groupKeys) {
      groupBtns[g].hidden = g !== 'all' && g !== 'windshield' && g !== 'sunroof' && selected.indexOf(g) < 0 && !(g === 'front' && state.pkg !== 'rear_half') && !( (g === 'rear' || g === 'back') && state.pkg !== 'front_two');
      if (g === 'windshield') groupBtns[g].hidden = state.windshieldMode === 'none';
      if (g === 'sunroof') groupBtns[g].hidden = state.sunroofType === 'none';
      groupBtns[g].setAttribute('aria-selected', String(g === state.group));
      let txt = '';
      if (g === 'all') txt = '';
      else {
        const v = g === 'windshield' ? state.vlt.windshield : state.vlt[g];
        txt = isClear(v) ? t('clear') : v + '%';
      }
      groupBtns[g].querySelector('.ctv-tab-v').textContent = txt;
    }
    const cur = state.group === 'all' ? null : (state.group === 'windshield' ? state.vlt.windshield : state.vlt[state.group]);
    for (const b of presetBtns) b.setAttribute('aria-pressed', String(cur != null && +b.getAttribute('data-vlt') === cur));
    clearBtn.setAttribute('aria-pressed', String(cur != null && isClear(cur)));
    noneBtn.setAttribute('aria-pressed', String(cur != null && isClear(cur)));
    const est = estimate();
    priceValue.textContent = money(est.total);
    saleNote.hidden = !est.sale;
    saleNote.textContent = est.sale ? t('saleNote') : '';
    cta.textContent = '';
    cta.append(t('quote') + ' · ' + money(est.total));
    const name = [state.year, state.make, state.model].filter(Boolean).join(' ');
    vehLabel.textContent = name || tb(state.body);
    vehNote.textContent = name ? t('shownAs') + ' ' + tb(state.body) : t('pickVehicle');
    hint.textContent = state.mode === '3d' ? t('drag3d') : t('photoHint');
    root.setAttribute('data-body', state.body);
    root.setAttribute('data-mode', state.mode);
    root.setAttribute('data-view', state.view);
    root.setAttribute('data-price', String(est.total));
    updateQuoteHref();
  }

  function applyAll() {
    applyLang();
    paintPhoto();
    if (state.mode === '3d') paintGlass3d();
    syncUI();
  }

  function setBody(body) {
    if (!BODY_MAP[body]) body = 'sedan';
    state.body = body;
    state.factoryTint = FACTORY_BODIES.has(body);
    if (state.mode === 'photo') {
      loader.hidden = false; loaderText.textContent = t('loadingPhoto');
      const img = new Image();
      img.onload = () => { loader.hidden = true; root.setAttribute('data-state', 'ready'); paintPhoto(); };
      img.onerror = () => { loader.hidden = true; };
      img.src = photoUrl(state.view);
      paintPhoto();
    } else show3d();
    applyAll();
  }
  function setPackage(p) {
    state.pkg = p;
    if (p === 'front_two' && (state.group === 'rear' || state.group === 'back')) state.group = 'front';
    if (p === 'rear_half' && state.group === 'front') state.group = 'rear';
    applyAll();
  }
  function setTint(g, v) {
    if (g === 'all') {
      for (const k of ['front', 'rear', 'back', 'windshield', 'sunroof']) state.vlt[k] = v;
    } else if (g === 'windshield') state.vlt.windshield = v;
    else state.vlt[g] = v;
    if (g === 'windshield' && state.windshieldMode === 'none' && !isClear(v)) state.windshieldMode = 'strip';
    if (g === 'sunroof' && state.sunroofType === 'none' && !isClear(v)) state.sunroofType = 'normal';
    stopSpin();
    applyAll();
  }
  function selectGroup(g) { state.group = g; syncUI(); }
  function setSunroofType(tp, byUser) {
    if (SUNROOF_TYPES.indexOf(tp) < 0) return;
    if (tp === 'model_x_panoramic' && !isModelX(state.make, state.model)) tp = 'panoramic';
    state.sunroofType = tp;
    if (byUser) state.sunroofTypeByUser = true;
    applyAll();
  }
  function syncSunroofToVehicle() {
    const mx = isModelX(state.make, state.model);
    if (!mx && state.sunroofType === 'model_x_panoramic') state.sunroofType = 'panoramic';
    else if (mx && !state.sunroofTypeByUser) state.sunroofType = 'model_x_panoramic';
  }

  async function setMode(mode) {
    state.mode = mode;
    root.classList.toggle('ctv-mode-3d', mode === '3d');
    root.classList.toggle('ctv-mode-photo', mode === 'photo');
    photoWrap.hidden = mode !== 'photo';
    if (renderer) renderer.domElement.hidden = mode !== '3d';
    if (mode === '3d') {
      stopSpin();
      await show3d();
      if (autoRotateWanted && controls) controls.autoRotate = true;
    } else {
      loader.hidden = true;
      paintPhoto();
    }
    applyAll();
  }

  /* ---------- vehicle pickers (kept from v8) ---------- */
  let makesLoaded = false, modelList = [];
  const setStatus = (tx, err) => { status.textContent = tx || ''; status.classList.toggle('ctv-err', !!err); };
  function fillMakes(all) {
    makeSel.textContent = '';
    makeSel.append(h('option', { value: '' }, t('make')));
    makeSel.append(h('optgroup', { label: 'Popular' }, POPULAR_MAKES.map((m) => h('option', { value: m }, m))));
    if (all && all.length) {
      const popU = new Set(POPULAR_MAKES.map((m) => m.toUpperCase()));
      makeSel.append(h('optgroup', { label: 'All makes' }, all.filter((m) => !popU.has(m.toUpperCase())).map((m) => h('option', { value: m }, m))));
    }
  }
  fillMakes(null);
  async function loadMakes() {
    if (makesLoaded) return; makesLoaded = true;
    try { const all = await getMakes(); const keep = makeSel.value; fillMakes(all); makeSel.value = keep; }
    catch (e) { /* popular list still works */ }
  }
  yearSel.addEventListener('change', () => {
    state.year = yearSel.value; makeSel.disabled = !state.year;
    if (state.year) loadMakes();
    if (state.year && makeSel.value) loadModelList(); else resetModels();
    applyAll();
  });
  makeSel.addEventListener('change', () => { state.make = makeSel.value; state.model = ''; if (state.make) loadModelList(); else resetModels(); applyAll(); });
  function resetModels() {
    modelSel.textContent = ''; modelSel.append(h('option', { value: '' }, t('model'))); modelSel.disabled = true; state.model = '';
    syncSunroofToVehicle(); applyAll();
  }
  async function loadModelList() {
    const year = state.year, make = state.make;
    resetModels();
    modelSel.firstChild.textContent = '…';
    setStatus('');
    try {
      const list = await getModels(make, year);
      if (year !== state.year || make !== state.make) return;
      modelList = list;
      modelSel.firstChild.textContent = list.length ? t('model') : '—';
      list.forEach((m, i) => modelSel.append(h('option', { value: String(i) }, m.name)));
      modelSel.disabled = !list.length;
    } catch (e) {
      modelSel.firstChild.textContent = t('model');
      setStatus(lang === 'es' ? 'La búsqueda de vehículos no está disponible. Elija el tipo de carrocería.' : 'Vehicle lookup isn’t available right now. Pick your body type below.', true);
    }
  }
  modelSel.addEventListener('change', () => {
    const m = modelList[+modelSel.value];
    if (!m || modelSel.value === '') { state.model = ''; applyAll(); return; }
    state.model = m.name;
    const obj = Object.assign(new String(m.name), { vtypes: m.vtypes });
    let inf = inferBodyClass(obj, m.vtype);
    if (isModelX(state.make, m.name)) inf = { bodyClass: 'Sport Utility Vehicle (SUV)/Multi-Purpose Vehicle (MPV)', why: 'Tesla Model X is an SUV' };
    const body = bodyFromBodyClass(inf.bodyClass, state.make, m.name);
    state.bodyClass = inf.bodyClass; state.bodySource = 'vpic';
    bodyNote.textContent = (lang === 'es' ? 'Coincide con ' : 'Matched ') + tb(body) + '.';
    root.setAttribute('data-bodyclass', inf.bodyClass);
    syncSunroofToVehicle();
    setBody(body);
  });
  async function vinLookup() {
    const vin = vinInput.value.trim().toUpperCase();
    state.vin = /^[A-HJ-NPR-Z0-9*]{11,17}$/.test(vin) ? vin : '';
    if (!state.vin) { updateQuoteHref(); vinMsg.textContent = lang === 'es' ? 'Escriba el VIN de 17 caracteres.' : 'Enter the 17-character VIN (no I, O or Q).'; return; }
    vinMsg.textContent = lang === 'es' ? 'Buscando…' : 'Looking up…';
    try {
      const r = await decodeVin(vin);
      if (!r || !r.BodyClass) { vinMsg.textContent = lang === 'es' ? 'No se pudo leer la carrocería.' : 'Couldn’t read the body style from that VIN.'; return; }
      state.year = r.ModelYear || state.year; state.make = r.Make ? pretty(r.Make) : state.make; state.model = r.Model || state.model;
      const body = bodyFromBodyClass(r.BodyClass, state.make, state.model);
      state.bodyClass = r.BodyClass; state.bodySource = 'vin';
      vinMsg.textContent = [r.ModelYear, r.Make && pretty(r.Make), r.Model].filter(Boolean).join(' ') + ': ' + r.BodyClass;
      syncSunroofToVehicle();
      setBody(body);
    } catch (e) { vinMsg.textContent = lang === 'es' ? 'La búsqueda por VIN no está disponible.' : 'VIN lookup isn’t available right now.'; }
  }
  vinBtn.addEventListener('click', vinLookup);
  vinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); vinLookup(); } });

  /* ---------- save / share ---------- */
  async function renderExport() {
    const view = state.view;
    const img = photoBase;
    if (!img.naturalWidth) await img.decode().catch(() => {});
    const w = img.naturalWidth || 1000, hgt = img.naturalHeight || 400;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = hgt + 92;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f3f6f8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, w, hgt);
    for (const g of PHOTO_GROUPS) {
      const op = opacityFor(g);
      if (op <= 0) continue;
      const maskImg = new Image();
      maskImg.crossOrigin = 'anonymous';
      maskImg.src = maskUrl(view, g);
      await maskImg.decode().catch(() => {});
      const layer = document.createElement('canvas');
      layer.width = w; layer.height = hgt;
      const lx = layer.getContext('2d');
      lx.fillStyle = '#070b10'; lx.fillRect(0, 0, w, hgt);
      lx.globalCompositeOperation = 'destination-in';
      lx.drawImage(maskImg, 0, 0, w, hgt);
      ctx.globalAlpha = op; ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#0d1b24'; ctx.fillRect(0, hgt, w, 92);
    ctx.fillStyle = '#3cc2c9'; ctx.font = '700 22px sans-serif';
    ctx.fillText(t('brandLine'), 20, hgt + 34);
    ctx.fillStyle = '#eef4f7'; ctx.font = '16px sans-serif';
    const shade = isClear(state.vlt.front) ? t('clear') : state.vlt.front + '%';
    ctx.fillText(tb(state.body) + ' · ' + t(state.pkg === 'full' ? 'full' : state.pkg === 'front_two' ? 'frontTwo' : 'rearHalf') + ' · ' + shade + ' · ' + t('film'), 20, hgt + 62);
    return canvas;
  }
  async function savePicture() {
    const canvas = await renderExport();
    const a = document.createElement('a');
    a.download = 'coastal-tint-preview.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  }
  async function sharePicture() {
    const canvas = await renderExport();
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    const file = new File([blob], 'coastal-tint-preview.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: t('shareTitle'), text: t('brandLine') });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: t('shareTitle'), text: t('brandLine') + ' ' + cta.href, url: cta.href });
        return;
      }
    } catch (e) { /* fall through */ }
    try { await navigator.clipboard.writeText(cta.href); shareBtn.textContent = t('copied'); setTimeout(() => { shareBtn.textContent = t('share'); }, 1600); }
    catch (e) { savePicture(); }
  }

  /* ---------- events ---------- */
  langBtn.addEventListener('click', () => { lang = lang === 'en' ? 'es' : 'en'; applyAll(); });
  photoBtn.addEventListener('click', () => setMode('photo'));
  threeBtn.addEventListener('click', () => setMode('3d'));
  for (const v of VIEWS) viewBtns[v].addEventListener('click', () => { state.view = v; if (state.mode === '3d') snapCamera(v); applyAll(); });
  compareToggle.addEventListener('click', () => { state.compareOn = !state.compareOn; stopSpin(); applyAll(); });
  undoBtn.addEventListener('click', () => { const prev = history.pop(); if (prev) restore(prev); });
  resetBtn.addEventListener('click', () => {
    pushHistory();
    state.pkg = 'full'; state.windshieldMode = 'none'; state.sunroofType = isModelX(state.make, state.model) ? 'model_x_panoramic' : 'none';
    state.vlt = { windshield: DEFAULT_VLT, front: DEFAULT_VLT, rear: DEFAULT_VLT, back: DEFAULT_VLT, sunroof: DEFAULT_VLT };
    state.group = 'all'; state.view = 'side'; state.compare = 0.5; state.compareOn = true;
    state.factoryTint = FACTORY_BODIES.has(state.body);
    applyAll();
  });
  saveBtn.addEventListener('click', () => { savePicture(); });
  shareBtn.addEventListener('click', () => { sharePicture(); });
  addonFull.addEventListener('click', () => { pushHistory(); state.windshieldMode = state.windshieldMode === 'full' ? 'none' : 'full'; applyAll(); });
  addonStrip.addEventListener('click', () => { pushHistory(); state.windshieldMode = state.windshieldMode === 'strip' ? 'none' : 'strip'; applyAll(); });
  factoryBtn.addEventListener('click', () => { pushHistory(); state.factoryTint = true; applyAll(); });
  noFactoryBtn.addEventListener('click', () => { pushHistory(); state.factoryTint = false; applyAll(); });
  clearBtn.addEventListener('click', () => { pushHistory(); setTint(state.group, CLEAR); });
  noneBtn.addEventListener('click', () => { pushHistory(); setTint(state.group, CLEAR); });

  function measureStickyTop() {
    const forced = root.getAttribute('data-sticky-top');
    if (forced != null && forced !== '' && !isNaN(+forced)) { root.style.setProperty('--ctv-sticky-top', Math.max(0, +forced) + 'px'); return; }
  }
  measureStickyTop();

  if (pricingUrl) {
    fetch(pricingUrl).then((r) => r.json()).then((j) => { pricing = mergePricing(CTV_PRICING, j); applyAll(); }).catch(() => {});
  }

  const api = {
    build: CTV_BUILD, pricing: () => clone(pricing), state,
    setBody, setTint, selectGroup, setPackage, setSunroofType: (tp) => setSunroofType(tp, true),
    setMode, setView: (v) => { state.view = v; if (state.mode === '3d') snapCamera(v); applyAll(); },
    setLang: (l) => { lang = l === 'es' ? 'es' : 'en'; applyAll(); },
    quoteHref: () => cta.href, quoteParams: () => Object.fromEntries(quoteParams()),
    estimate, bodyFromBodyClass, inferBodyClass,
    undo: () => undoBtn.click(), reset: () => resetBtn.click(),
    ready: () => Promise.resolve(state.body),
    threeLoaded: () => !!T,
  };
  root.__ctv = api;
  window.CoastalTintVisualizer = api;

  loader.hidden = false; loaderText.textContent = t('loadingPhoto');
  setBody('sedan');
  root.setAttribute('data-state', 'ready');
  loader.hidden = true;
  return api;
}

function boot() {
  const root = document.getElementById(ROOT_ID);
  if (!root) return;
  window.CoastalTintVisualizer = mount(root);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
export { mount, bodyFromBodyClass, inferBodyClass, CTV_PRICING };
