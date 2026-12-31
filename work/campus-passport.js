const GROUP_ORDER = [
  ['Icons', [
    'UBC Exchange', 'AMS Student Nest', 'Irving K. Barber Learning Centre',
    'Museum of Anthropology', 'UBC Rose Garden', 'UBC Flag Pole',
    'Reconciliation Pole', 'Musqueam Post', 'UBC Gateway Letters', 'The Knoll',
    'Martha Piper Plaza', 'Goddess of Democracy', 'Engineering Cairn',
    'Great Trek Cairn', 'Ladner Clock Tower'
  ]],
  ['Gardens and shore', [
    'Tower Beach', 'Simon Lee Pond', 'C.K. Choi Stone Garden', 'Stone Garden Bell',
    'Neville Scarfe Courtyard', 'Oak House Garden', 'UBC Farm - Farm Centre',
    'Main Campus Greenhouse', 'University Boulevard Water Terraces',
    'Buchanan Courtyard West', 'Buchanan Courtyard East', 'Sopron Gate'
  ]],
  ['Art and curiosities', [
    'Audain Art Centre', 'Millennial Time Machine', 'Monkey and the Bearded Man',
    'The Shadow', 'Tuning Fork', 'Rabindranath Tagore',
    'Alumni Plaza Light Pillars', 'Leon and Thea Koerner University Centre'
  ]],
  ['Food and coffee', [
    "Triple O's", 'The Boulevard Coffee Roasting Co.', "Osmow's Shawarma",
    "Steve's Pok\u00e9 Bar", 'Chatime', "Chachi's", 'DownLow Chicken Shack',
    'Nori Bento & Udon', "Uncle Fatih's Pizza", 'Chipotle',
    'Rain or Shine Ice Cream', 'JJ Bean Coffee Roasters', 'Browns Crafthouse',
    'Kinton Ramen', 'Sesame', 'Mercante', 'Loafe Caf\u00e9',
    'The Corner Store', 'The Point', 'Harvest Market'
  ]]
];

const FALLBACK_GROUP = 'More places';
const INKS = ['#8f2f2b', '#1f4d6b', '#2d6148', '#6b4a1f'];
const MILESTONES = [5, 15, 30, 50];
const SVG_NS = 'http://www.w3.org/2000/svg';

const normName = s => String(s ?? '').trim().replace(/[\u2018\u2019\u02bc`]/g, "'").toLowerCase();

const GROUP_LOOKUP = new Map();
GROUP_ORDER.forEach(([, list], idx) => {
  for (const item of list) GROUP_LOOKUP.set(normName(item), idx);
});

export function placeGroups(names = []) {
  const buckets = [...GROUP_ORDER.map(([title]) => ({ title, places: [] })), { title: FALLBACK_GROUP, places: [] }];
  const seen = new Set();
  for (const raw of names || []) {
    const name = String(raw);
    if (seen.has(name)) continue;
    seen.add(name);
    const idx = GROUP_LOOKUP.get(normName(name));
    buckets[idx === undefined ? GROUP_ORDER.length : idx].places.push(name);
  }
  return buckets.filter(g => g.places.length > 0);
}

function milestoneList(total) {
  if (!(total > 0)) return [];
  const out = [];
  for (const m of MILESTONES) if (m < total) out.push(m);
  out.push(total);
  return out;
}

export function progress(names = [], visited = new Set()) {
  const seen = new Set();
  const vSet = visited instanceof Set ? visited : new Set(visited || []);
  let total = 0;
  let done = 0;
  for (const raw of names || []) {
    const name = String(raw);
    if (seen.has(name)) continue;
    seen.add(name);
    total++;
    if (vSet.has(name)) done++;
  }
  const steps = milestoneList(total);
  const next = steps.find(m => done < m) ?? null;
  return { done, total, next };
}

export function rank(done, total) {
  if (total > 0 && done >= total) return 'Knows every corner';
  if (done >= 50) return 'Campus guide';
  if (done >= 30) return 'Local';
  if (done >= 15) return 'Regular';
  if (done >= 5) return 'First year';
  return 'Visitor';
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function stampLook(name) {
  const u = hashString(String(name ?? ''));
  return {
    angle: (u % 29) - 14,
    shape: (u >>> 6) & 3,
    ink: INKS[(u >>> 10) & 3]
  };
}

function wrapStampLines(name) {
  const upper = String(name ?? '').trim().toUpperCase();
  if (!upper) return ['UBC'];
  const words = upper.split(/\s+/);
  if (words.length === 1) {
    if (upper.length <= 14) return [upper];
    if (upper.length <= 28) return [upper.slice(0, 14), upper.slice(14)];
    return [upper.slice(0, 14), upper.slice(14, 28), upper.slice(28, 40)];
  }
  if (upper.length <= 11) return [upper];
  let best2 = null;
  let cost2 = Infinity;
  let diff2 = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const c = Math.max(a.length, b.length);
    const d = Math.abs(a.length - b.length);
    if (c < cost2 || (c === cost2 && d < diff2)) {
      cost2 = c;
      diff2 = d;
      best2 = [a, b];
    }
  }
  if (words.length < 3 || cost2 <= 13) return best2.map(clampLine);
  let best3 = best2;
  let cost3 = cost2;
  let diff3 = Infinity;
  for (let i = 1; i < words.length - 1; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i, j).join(' ');
      const c = words.slice(j).join(' ');
      const hi = Math.max(a.length, b.length, c.length);
      const lo = Math.min(a.length, b.length, c.length);
      const spread = hi - lo;
      if (hi < cost3 || (hi === cost3 && spread < diff3)) {
        cost3 = hi;
        diff3 = spread;
        best3 = [a, b, c];
      }
    }
  }
  return best3.map(clampLine);
}

function clampLine(line) {
  return line.length > 22 ? line.slice(0, 20).trimEnd() + '..' : line;
}

const GUILLOCHE_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='80' viewBox='0 0 160 80'%3E" +
  "%3Cg fill='none' stroke='%232a2a26' stroke-opacity='0.075' stroke-width='0.75'%3E" +
  "%3Cpath d='M0 20C40 2 40 38 80 20C120 2 120 38 160 20'/%3E" +
  "%3Cpath d='M0 20C40 38 40 2 80 20C120 38 120 2 160 20'/%3E" +
  "%3Cpath d='M0 27C28 9 52 45 80 27C108 9 132 45 160 27'/%3E" +
  "%3Cpath d='M0 60C40 42 40 78 80 60C120 42 120 78 160 60'/%3E" +
  "%3Cpath d='M0 60C40 78 40 42 80 60C120 78 120 42 160 60'/%3E" +
  "%3Cpath d='M0 53C28 71 52 35 80 53C108 71 132 35 160 53'/%3E" +
  "%3C/g%3E%3C/svg%3E";

const CSS_TEXT = `
.ubc-pp-toast-host{
  position:fixed;
  left:max(12px,env(safe-area-inset-left));
  top:max(76px,calc(env(safe-area-inset-top) + 64px));
  z-index:5;
  pointer-events:none;
  max-width:min(308px,calc(100vw - 24px));
}
body:has(canvas[aria-busy]) .ubc-pp-toast-host,
body:has(.map-panel:not([hidden])) .ubc-pp-toast-host{display:none}
.ubc-pp-toast{
  display:grid;
  grid-template-columns:68px 1fr;
  align-items:center;
  gap:10px;
  padding:8px 12px 8px 8px;
  background-color:#f3ead6;
  background-image:url("${GUILLOCHE_SVG}");
  color:#2a2a26;
  border:1px solid #bfb092;
  border-radius:12px;
  box-shadow:0 6px 22px #04182441;
  font:600 13px/1.35 "Segoe UI","Microsoft YaHei",sans-serif;
  pointer-events:none;
  animation:ubc-pp-slide .24s cubic-bezier(.22,.9,.32,1);
}
@keyframes ubc-pp-slide{
  from{opacity:0;transform:translateX(-18px)}
  to{opacity:1;transform:translateX(0)}
}
.ubc-pp-toast svg{width:68px;height:56px;display:block;overflow:visible}
.ubc-pp-toast-body{min-width:0;display:grid;gap:2px}
.ubc-pp-toast-title{
  font:700 13px/1.28 Georgia,"Times New Roman",serif;
  color:#2a2a26;
  overflow-wrap:anywhere;
}
.ubc-pp-toast-meta{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:6px;
  font-size:12px;
  color:#5b5549;
  font-variant-numeric:tabular-nums;
}
.ubc-pp-toast-rank{
  padding:1px 7px;
  border:1px solid #8f2f2b66;
  border-radius:999px;
  color:#8f2f2b;
  background:#efe2c6;
  font:700 11px/1.35 Georgia,"Times New Roman",serif;
}
.ubc-pp-backdrop{
  position:fixed;
  inset:0;
  z-index:24;
  display:grid;
  place-items:center;
  padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));
  background:rgba(7,21,29,.56);
  pointer-events:auto;
}
.ubc-pp-backdrop[hidden]{display:none}
.ubc-pp-book{scrollbar-color:#b3a68a transparent;scrollbar-width:thin;
  width:min(860px,100%);
  max-width:860px;
  max-height:86vh;
  max-height:86dvh;
  overflow-y:auto;
  overscroll-behavior:contain;
  background-color:#f3ead6;
  background-image:url("${GUILLOCHE_SVG}");
  color:#2a2a26;
  border:2px solid #b8a888;
  border-radius:14px;
  box-shadow:inset 0 0 0 4px #f3ead6,inset 0 0 0 5px #d4c6a8,0 16px 46px #04182466;
  padding:20px 22px 24px;
  font:600 13px/1.4 "Segoe UI","Microsoft YaHei",sans-serif;
  outline:none;
}
.ubc-pp-head{
  display:grid;
  gap:10px;
  padding-bottom:14px;
  border-bottom:1px solid #cbbca0;
}
.ubc-pp-top{
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:12px;
}
.ubc-pp-heading{display:grid;gap:4px;min-width:0}
.ubc-pp-title-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 12px}
.ubc-pp-book h2{
  margin:0;
  font:700 clamp(21px,2.4vw,27px)/1.18 Georgia,"Times New Roman",serif;
  color:#2a2a26;
  letter-spacing:.01em;
}
.ubc-pp-rank{
  padding:2px 10px;
  border:1px solid #8c7b5c;
  border-radius:999px;
  background:#ebe0c7;
  font:700 12px/1.4 Georgia,"Times New Roman",serif;
  color:#2a2a26;
}
.ubc-pp-summary{
  font-size:13px;
  color:#575145;
  font-variant-numeric:tabular-nums;
}
.ubc-pp-close{
  flex:none;
  width:44px;
  height:44px;
  min-width:44px;
  min-height:44px;
  display:grid;
  place-items:center;
  border:1px solid #bfb092;
  border-radius:10px;
  background:#ebe0c7;
  color:#2a2a26;
  cursor:pointer;
  padding:0;
}
.ubc-pp-close:hover,.ubc-pp-close:focus-visible{background:#e1d3b4;border-color:#7d6e52}
.ubc-pp-close svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.ubc-pp-bar{
  position:relative;
  height:7px;
  background:#e1d5bc;
  border:1px solid #bfb092;
  border-radius:999px;
  margin:4px 0 2px;
}
.ubc-pp-bar-fill{
  height:100%;
  background:#2d6148;
  border-radius:999px;
  transition:width .2s ease;
}
.ubc-pp-tick{
  position:absolute;
  top:-4px;
  width:2px;
  height:13px;
  margin-left:-1px;
  background:#8f8167;
  border-radius:1px;
}
.ubc-pp-tick.is-reached{background:#2d6148}
.ubc-pp-filters{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  padding-top:2px;
}
.ubc-pp-filter{
  min-height:44px;
  min-width:44px;
  padding:0 15px;
  border:1px solid #bfb092;
  border-radius:10px;
  background:#ece1c9;
  color:#2a2a26;
  font:inherit;
  cursor:pointer;
}
.ubc-pp-filter:hover,.ubc-pp-filter:focus-visible{background:#e2d4b6}
.ubc-pp-filter[aria-pressed="true"]{
  background:#2a2a26;
  border-color:#2a2a26;
  color:#f3ead6;
}
.ubc-pp-groups{display:grid;gap:18px;padding-top:16px}
.ubc-pp-group{display:grid;gap:10px}
.ubc-pp-group-head{
  display:flex;
  align-items:baseline;
  justify-content:space-between;
  gap:10px;
  border-bottom:1px solid #d5c7ab;
  padding-bottom:4px;
}
.ubc-pp-group-head h3{
  margin:0;
  font:700 17px/1.25 Georgia,"Times New Roman",serif;
  color:#2a2a26;
}
.ubc-pp-group-count{
  font-size:12px;
  color:#5d5649;
  font-variant-numeric:tabular-nums;
}
.ubc-pp-grid{
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(132px,1fr));
  gap:10px;
}
.ubc-pp-tile{
  min-height:112px;
  min-width:44px;
  padding:8px;
  border-radius:11px;
  font:inherit;
  color:#2a2a26;
  cursor:pointer;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:5px;
  text-align:center;
  -webkit-tap-highlight-color:transparent;
}
.ubc-pp-tile.is-stamped{
  border:1px solid #d4c6a8;
  background:rgba(248,241,226,.62);
}
.ubc-pp-tile.is-stamped:hover,.ubc-pp-tile.is-stamped:focus-visible{
  background:#ebe0c7;
  border-color:#9e8e6f;
}
.ubc-pp-tile.is-stamped svg{
  width:100%;
  max-width:118px;
  height:auto;
  display:block;
  overflow:visible;
}
.ubc-pp-tile.is-empty{
  border:1.5px dashed #b3a384;
  background:rgba(249,243,229,.36);
  padding:10px 9px;
}
.ubc-pp-tile.is-empty:hover,.ubc-pp-tile.is-empty:focus-visible{
  background:#ece1c8;
  border-color:#7c6e53;
}
.ubc-pp-plain{
  font:600 12.5px/1.3 "Segoe UI","Microsoft YaHei",sans-serif;
  color:#3b3830;
  overflow-wrap:anywhere;
}
.ubc-pp-dist{
  font-size:11.5px;
  color:#6a6354;
  font-variant-numeric:tabular-nums;
}
.ubc-pp-empty{
  margin:8px 0 0;
  padding:20px 12px;
  text-align:center;
  color:#5d5649;
  font:italic 14px/1.4 Georgia,"Times New Roman",serif;
}
@media(max-width:560px){
  .ubc-pp-book{padding:14px 14px 18px}
  .ubc-pp-toast-host{left:max(6px,env(safe-area-inset-left))}
}
@media(max-height:480px){
  .ubc-pp-book{padding:12px 16px 14px}
  .ubc-pp-head{gap:7px;padding-bottom:10px}
  .ubc-pp-groups{gap:12px;padding-top:10px}
  .ubc-pp-tile{min-height:96px;padding:6px}
}
@media(prefers-reduced-motion:reduce){
  .ubc-pp-toast{animation:none}
  .ubc-pp-bar-fill{transition:none}
}
`;

function ensureStyle() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('ubc-campus-passport-style')) return;
  const style = document.createElement('style');
  style.id = 'ubc-campus-passport-style';
  style.textContent = CSS_TEXT;
  (document.head || document.documentElement).append(style);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function createCloseIcon() {
  const svg = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  svg.append(svgEl('path', { d: 'M6 6l12 12M18 6L6 18' }));
  return svg;
}

function createStampSVG(name) {
  const look = stampLook(name);
  const lines = wrapStampLines(name);
  const maxLen = Math.max(...lines.map(l => l.length), 6);
  const safeW = look.shape === 0 ? 68 : look.shape === 2 ? 78 : 84;
  const baseFont = lines.length === 1 ? 10.2 : lines.length === 2 ? 8.7 : 7.5;
  const fontSize = Math.max(5.2, Math.min(baseFont, safeW / (maxLen * 0.65)));

  const svg = svgEl('svg', { viewBox: '0 0 124 104', 'aria-hidden': 'true' });
  const baseOpacity = 0.87 + ((Math.abs(look.angle) % 4) * 0.022);
  svg.style.transform = `rotate(${look.angle}deg)`;
  svg.style.opacity = baseOpacity.toFixed(3);

  const frame = svgEl('g', {
    fill: 'none',
    stroke: look.ink,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });

  if (look.shape === 0) {
    frame.append(
      svgEl('circle', { cx: 62, cy: 52, r: 45, 'stroke-width': 2.3, 'stroke-opacity': 0.92 }),
      svgEl('circle', { cx: 62, cy: 52, r: 40.5, 'stroke-width': 1.1, 'stroke-dasharray': '19 2.5 11 2', 'stroke-opacity': 0.72 })
    );
  } else if (look.shape === 1) {
    frame.append(
      svgEl('rect', { x: 8, y: 15, width: 108, height: 74, rx: 13, 'stroke-width': 2.3, 'stroke-opacity': 0.92 }),
      svgEl('rect', { x: 12.5, y: 19.5, width: 99, height: 65, rx: 9.5, 'stroke-width': 1.1, 'stroke-dasharray': '22 2.5 13 2', 'stroke-opacity': 0.72 })
    );
  } else if (look.shape === 2) {
    frame.append(
      svgEl('polygon', { points: '27,14 97,14 117,52 97,90 27,90 7,52', 'stroke-width': 2.3, 'stroke-opacity': 0.92 }),
      svgEl('polygon', { points: '30,18.5 94,18.5 111.5,52 94,85.5 30,85.5 12.5,52', 'stroke-width': 1.1, 'stroke-dasharray': '20 2.5 11 2', 'stroke-opacity': 0.72 })
    );
  } else {
    frame.append(
      svgEl('ellipse', { cx: 62, cy: 52, rx: 55, ry: 40, 'stroke-width': 2.3, 'stroke-opacity': 0.92 }),
      svgEl('ellipse', { cx: 62, cy: 52, rx: 50.5, ry: 35.5, 'stroke-width': 1.1, 'stroke-dasharray': '20 2.5 10 2', 'stroke-opacity': 0.72 })
    );
  }
  frame.append(
    svgEl('line', { x1: 39, y1: 33.5, x2: 85, y2: 33.5, 'stroke-width': 0.75, 'stroke-opacity': 0.52 }),
    svgEl('line', { x1: 44, y1: 75.5, x2: 80, y2: 75.5, 'stroke-width': 0.75, 'stroke-opacity': 0.48 })
  );
  svg.append(frame);

  const sub = svgEl('text', {
    x: 62,
    y: 28.5,
    'text-anchor': 'middle',
    fill: look.ink,
    'fill-opacity': 0.76,
    'font-family': '"Segoe UI",sans-serif',
    'font-size': 5.3,
    'font-weight': 700,
    'letter-spacing': 0.8
  });
  sub.textContent = 'UBC VANCOUVER';
  svg.append(sub);

  const lineStep = fontSize * 1.18;
  const centerY = 54.5;
  const startY = centerY - ((lines.length - 1) * lineStep) / 2;
  const opacities = [0.95, 0.86, 0.91];
  lines.forEach((line, idx) => {
    const attrs = {
      x: 62,
      y: (startY + idx * lineStep).toFixed(2),
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill: look.ink,
      'fill-opacity': opacities[idx % 3],
      'font-family': 'Georgia,"Times New Roman",serif',
      'font-size': fontSize.toFixed(2),
      'font-weight': 700,
      'letter-spacing': 0.35
    };
    if (line.length * fontSize * 0.63 > safeW) {
      attrs.textLength = Math.floor(safeW);
      attrs.lengthAdjust = 'spacingAndGlyphs';
    }
    const t = svgEl('text', attrs);
    t.textContent = line;
    svg.append(t);
  });

  svg.append(svgEl('circle', { cx: 62, cy: 79.5, r: 1.15, fill: look.ink, 'fill-opacity': 0.64 }));
  return svg;
}

export function campusPassport({
  places = () => [],
  visited = new Set(),
  travel = () => false,
  distance = () => null,
  mayOpen = () => true,
  stopInput = () => {},
  onChange = () => {}
} = {}) {
  ensureStyle();

  const safePlaces = () => {
    try {
      const list = places?.();
      return Array.isArray(list) ? list : Array.from(list || []);
    } catch {
      return [];
    }
  };
  const safeMayOpen = () => { try { return mayOpen ? !!mayOpen() : true; } catch { return false; } };
  const safeStop = () => { try { stopInput?.(); } catch {} };
  const safeChange = open => { try { onChange?.(open); } catch {} };
  const safeTravel = name => { try { return !!travel?.(name); } catch { return false; } };
  const safeDistance = name => {
    try {
      const d = distance?.(name);
      return Number.isFinite(d) && d >= 0 ? d : null;
    } catch {
      return null;
    }
  };

  let isOpen = false;
  let filter = 'all';
  let previousFocus = null;
  let toastTimer = null;
  const toastQueue = [];

  const toastHost = el('div', 'ubc-pp-toast-host');
  toastHost.setAttribute('aria-live', 'polite');
  toastHost.setAttribute('aria-atomic', 'true');

  const backdrop = el('div', 'ubc-pp-backdrop');
  backdrop.hidden = true;

  const book = el('div', 'ubc-pp-book');
  book.setAttribute('role', 'dialog');
  book.setAttribute('aria-modal', 'true');
  book.setAttribute('aria-labelledby', 'ubc-pp-title');
  book.tabIndex = -1;

  const head = el('header', 'ubc-pp-head');
  const top = el('div', 'ubc-pp-top');
  const headingBox = el('div', 'ubc-pp-heading');
  const titleRow = el('div', 'ubc-pp-title-row');
  const titleEl = el('h2', '', 'Campus passport');
  titleEl.id = 'ubc-pp-title';
  const rankEl = el('span', 'ubc-pp-rank');
  titleRow.append(titleEl, rankEl);
  const summaryEl = el('div', 'ubc-pp-summary');
  headingBox.append(titleRow, summaryEl);

  const closeBtn = el('button', 'ubc-pp-close');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close passport');
  closeBtn.title = 'Close passport (Esc)';
  closeBtn.append(createCloseIcon());
  closeBtn.addEventListener('click', () => {
    closeBtn.blur();
    close();
  });
  top.append(headingBox, closeBtn);

  const bar = el('div', 'ubc-pp-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Places stamped');
  bar.setAttribute('aria-valuemin', '0');
  const barFill = el('div', 'ubc-pp-bar-fill');
  bar.append(barFill);

  const filterBar = el('div', 'ubc-pp-filters');
  filterBar.setAttribute('role', 'group');
  filterBar.setAttribute('aria-label', 'Filter places');
  const filterButtons = new Map();
  for (const [id, label] of [['all', 'All'], ['stamped', 'Stamped'], ['todo', 'To find']]) {
    const btn = el('button', 'ubc-pp-filter', label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(id === filter));
    btn.addEventListener('click', () => {
      try { book.focus({ preventScroll: true }); } catch {}
      if (filter === id) return;
      filter = id;
      syncFilters();
      if (isOpen) renderBook(false);
    });
    filterButtons.set(id, btn);
    filterBar.append(btn);
  }

  head.append(top, bar, filterBar);
  const groupsHost = el('div', 'ubc-pp-groups');
  book.append(head, groupsHost);
  backdrop.append(book);

  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) close();
  });
  for (const evt of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) {
    backdrop.addEventListener(evt, e => e.stopPropagation(), { passive: true });
  }
  book.addEventListener('keydown', e => {
    // The game listens on the window. Keys pressed in the book stay in the book.
    e.stopPropagation();
    if (key(e)) { e.preventDefault(); return; }
    if (e.key !== 'Tab') return;
    const focusables = Array.from(book.querySelectorAll('button:not([disabled])'));
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.body.append(toastHost, backdrop);

  function syncFilters() {
    for (const [id, btn] of filterButtons) {
      btn.setAttribute('aria-pressed', String(id === filter));
    }
  }

  function renderBook(resetScroll) {
    const names = safePlaces();
    const vSet = visited instanceof Set ? visited : new Set(visited || []);
    const { done, total } = progress(names, vSet);
    rankEl.textContent = rank(done, total);
    summaryEl.textContent = `${done} of ${total} places stamped`;

    bar.setAttribute('aria-valuemax', String(total));
    bar.setAttribute('aria-valuenow', String(done));
    barFill.style.width = `${total > 0 ? Math.min(100, (done / total) * 100) : 0}%`;
    for (const old of Array.from(bar.querySelectorAll('.ubc-pp-tick'))) old.remove();
    for (const m of milestoneList(total)) {
      const tick = el('span', 'ubc-pp-tick' + (done >= m ? ' is-reached' : ''));
      tick.style.left = `${(m / total) * 100}%`;
      tick.title = `${m} places`;
      bar.append(tick);
    }

    groupsHost.replaceChildren();
    const grouped = placeGroups(names);
    let shownCount = 0;

    for (const group of grouped) {
      let groupDone = 0;
      for (const p of group.places) if (vSet.has(p)) groupDone++;
      const visible = group.places.filter(p => {
        const has = vSet.has(p);
        return filter === 'all' ? true : filter === 'stamped' ? has : !has;
      });
      if (!visible.length) continue;
      shownCount += visible.length;

      const sec = el('section', 'ubc-pp-group');
      const gHead = el('div', 'ubc-pp-group-head');
      gHead.append(
        el('h3', '', group.title),
        el('span', 'ubc-pp-group-count', `${groupDone} of ${group.places.length}`)
      );
      const grid = el('div', 'ubc-pp-grid');

      for (const name of visible) {
        const has = vSet.has(name);
        const tile = el('button', 'ubc-pp-tile ' + (has ? 'is-stamped' : 'is-empty'));
        tile.type = 'button';
        tile.title = `Go to ${name}`;
        if (has) {
          tile.setAttribute('aria-label', `${name}, stamped`);
          tile.append(createStampSVG(name));
        } else {
          const d = safeDistance(name);
          const distText = d === null ? '' : `${Math.round(d)} m`;
          tile.setAttribute('aria-label', distText ? `${name}, ${distText}` : name);
          tile.append(el('span', 'ubc-pp-plain', name));
          if (distText) tile.append(el('span', 'ubc-pp-dist', distText));
        }
        tile.addEventListener('click', () => {
          tile.blur();
          if (safeTravel(name)) close();
        });
        grid.append(tile);
      }

      sec.append(gHead, grid);
      groupsHost.append(sec);
    }

    if (!shownCount) {
      const msg = total === 0
        ? 'No places listed yet.'
        : filter === 'stamped'
          ? 'No places stamped yet.'
          : 'Every place has been stamped.';
      groupsHost.append(el('p', 'ubc-pp-empty', msg));
    }

    if (resetScroll) book.scrollTop = 0;
  }

  function positionToast() {
    const clock = document.querySelector('.clockbox');
    if (!clock) return;
    const rect = clock.getBoundingClientRect();
    if (rect.height > 0) {
      // The time trial bar can sit under the clock on a phone.
      const bar = document.querySelector('.bt-hud')?.getBoundingClientRect();
      const under = bar?.height && bar.top >= rect.bottom ? bar.bottom : rect.bottom;
      toastHost.style.top = `${Math.round(under + 8)}px`;
      toastHost.style.left = `${Math.max(6, Math.round(rect.left))}px`;
    }
  }

  function showNextToast() {
    if (!toastQueue.length) {
      toastTimer = null;
      toastHost.replaceChildren();
      return;
    }
    const item = toastQueue.shift();
    positionToast();
    const card = el('div', 'ubc-pp-toast');
    card.append(createStampSVG(item.name));
    const body = el('div', 'ubc-pp-toast-body');
    body.append(el('div', 'ubc-pp-toast-title', `Stamped: ${item.name}`));
    const meta = el('div', 'ubc-pp-toast-meta');
    meta.append(el('span', '', `${item.done} of ${item.total}`));
    if (item.newRank) meta.append(el('span', 'ubc-pp-toast-rank', item.newRank));
    body.append(meta);
    card.append(body);
    toastHost.replaceChildren(card);
    toastTimer = setTimeout(showNextToast, 2600);
  }

  function open() {
    if (isOpen || !safeMayOpen()) return;
    safeStop();
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    isOpen = true;
    renderBook(true);
    backdrop.hidden = false;
    try { closeBtn.focus({ preventScroll: true }); } catch {}
    safeChange(true);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    backdrop.hidden = true;
    const prev = previousFocus;
    previousFocus = null;
    const fallback = prev && prev !== document.body && prev.isConnected
      ? prev
      : document.querySelector('.world > canvas[tabindex]');
    try { fallback?.focus({ preventScroll: true }); } catch {}
    safeChange(false);
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  function key(event) {
    if (!isOpen || !event) return false;
    const code = event.code || '';
    const k = typeof event.key === 'string' ? event.key : '';
    if (code === 'Escape' || k === 'Escape') {
      if (!event.isComposing) close();
      return true;
    }
    if ((code === 'KeyL' || k.toLowerCase() === 'l') && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing) {
      if (!event.repeat) close();
      return true;
    }
    if (
      code === 'Tab' || k === 'Tab' ||
      code === 'Enter' || code === 'NumpadEnter' || k === 'Enter' ||
      code === 'Space' || k === ' ' || k === 'Space' || k === 'Spacebar' ||
      code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' ||
      k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight'
    ) {
      return false;
    }
    return true;
  }

  function stamped(name) {
    if (!name) return;
    const label = String(name);
    const names = safePlaces();
    const vSet = visited instanceof Set ? visited : new Set(visited || []);
    const { done, total } = progress(names, vSet);
    const steps = milestoneList(total);
    const newRank = steps.includes(done) ? rank(done, total) : '';
    toastQueue.push({ name: label, done, total, newRank });
    if (toastTimer === null) showNextToast();
  }

  return {
    get active() { return isOpen; },
    toggle,
    close,
    key,
    stamped
  };
}
