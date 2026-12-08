// SPEC §15 code-drawn art: one shared ink width, halftone dots, the night palette.
export const COLORS = { cyan: '#2DE2E6', magenta: '#FF3EA5', amber: '#FFB000' };
const INK = '#05081A';
const W = 4; // the shared ink-outline thickness of code-drawn scenery
const LINE = 1.6; // rocket line width, matched to his pencil lines so all rockets look alike

// Glowing line art: dark lines become light in the racer's colour with a neon glow; white paper becomes see-through.
// Alpha = 6·(opacity − brightness) − 3: anything brighter than mid-grey (paper, even in shadow) vanishes; pencil stays.
// The alpha row also keeps transparent pixels transparent, so code-drawn rockets (ink on nothing) get the same look.
const glow = (name, hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const light = (c) => (0.4 * c + 0.6).toFixed(3);
  return `<filter id="glow-${name}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" values="0 0 0 0 ${light(r)} 0 0 0 0 ${light(g)} 0 0 0 0 ${light(b)} -2 -2 -2 6 -3" result="core"/>
    <feFlood flood-color="${hex}"/><feComposite in2="core" operator="in"/><feGaussianBlur stdDeviation="2.5" result="glow"/>
    <feMerge><feMergeNode in="glow"/><feMergeNode in="glow"/><feMergeNode in="core"/></feMerge>
  </filter>`;
};

// 3 original fallback rockets, pointing up, drawn as black line art so the glow filter colours them.
const CODE = {
  'code-1': `<path d="M50 8C64 22 66 44 64 70H36C34 44 36 22 50 8Z"/>
    <circle cx="50" cy="38" r="8"/><path d="M36 50L22 76L36 70ZM64 50L78 76L64 70ZM42 70L50 90L58 70"/>`,
  'code-2': `<path d="M50 10C70 18 72 40 70 72H30C28 40 30 18 50 10ZM31 28H69"/>
    <circle cx="50" cy="40" r="6"/><circle cx="50" cy="56" r="6"/><path d="M30 56L16 82L30 76ZM70 56L84 82L70 76ZM40 72Q50 98 60 72"/>`,
  'code-3': `<path d="M50 4L58 24V74H42V24ZM42 24H58M42 44H58M42 56H58"/>
    <path d="M42 58L26 88L42 78ZM58 58L74 88L58 78ZM45 74L50 95L55 74"/>`,
};
export const CODE_ROCKETS = Object.keys(CODE);

// Very fine dots for the inside of every rocket, in each racer's colour.
const fine = (name, hex) => `<pattern id="fine-${name}" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><circle cx="0.8" cy="0.8" r="0.4" fill="${hex}"/></pattern>`;

// Hidden <svg> with the shared filters, patterns and fill masks, added to the page once.
// Not display:none, because masks and filters inside a hidden element stop working.
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs id="art-defs">
  ${Object.entries(COLORS).map(([n, h]) => glow(n, h) + fine(n, h) + `<radialGradient id="fire-${n}" cx="0.5" cy="0.15" r="0.85">
    <stop offset="0" stop-color="#fff"/><stop offset="0.35" stop-color="${h}" stop-opacity="0.9"/><stop offset="1" stop-color="${h}" stop-opacity="0"/></radialGradient>`).join('')}
  <pattern id="ht" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4" cy="4" r="1.8" fill="${INK}" fill-opacity="0.45"/></pattern>
  ${Object.entries(CODE).map(([id, d]) => `<mask id="fill-${id}"><g fill="#fff" stroke="#fff" stroke-width="${LINE}">${d}</g></mask>`).join('')}
</defs></svg>`;
const filled = new Set(CODE_ROCKETS);

// Where each rocket's own drawn flames are, so the moving flames sit on them: [x, flame start, flame end],
// as fractions of the drawing (code-drawn rockets: of the 100×100 box).
// shortcut: measured by hand on the current scans; a re-drawn rocket needs its row updated here.
const ENGINES = {
  'rocket-1': [[0.5, 0.8, 0.92]],
  'rocket-2': [[0.18, 0.52, 0.8], [0.5, 0.56, 0.85], [0.85, 0.52, 0.76]],
  'rocket-3': [[0.31, 0.73, 0.93], [0.52, 0.73, 0.9]],
  'rocket-4': [[0.3, 0.75, 0.86], [0.5, 0.8, 0.95], [0.73, 0.75, 0.86]],
  'rocket-5': [[0.25, 0.5, 0.9], [0.8, 0.55, 0.92]],
  'rocket-6': [[0.42, 0.8, 0.96], [0.5, 0.8, 0.97], [0.58, 0.8, 0.96]],
  'code-1': [[0.5, 0.7, 0.9]],
  'code-2': [[0.5, 0.72, 0.86]],
  'code-3': [[0.5, 0.74, 0.95]],
};
// Where each drawing sits inside the 100×100 box (it is fitted in at 4..96, keeping its shape).
const place = { 'code-1': [0, 0, 100, 100], 'code-2': [0, 0, 100, 100], 'code-3': [0, 0, 100, 100] };
const fit = (id, img) => {
  const k = 92 / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
  place[id] = [4 + (92 - w) / 2, 4 + (92 - h) / 2, w, h];
};

function flames(id, color) {
  if (!place[id]) return '';
  const [ox, oy, w, h] = place[id];
  return (ENGINES[id] || []).map(([x, a, b]) => {
    const len = (b - a) * h * 1.6; // a little longer than his flame, so the flicker shows past it
    return `<ellipse class="fire" cx="${ox + x * w}" cy="${oy + a * h + len / 2}" rx="${Math.max(3.5, len * 0.28)}" ry="${len / 2}" fill="url(#fire-${color})"/>`;
  }).join('');
}

// SPEC §15 fill: the inside of an outline is whatever the outside can't reach. Lines are first thickened by
// `gap` pixels so small pencil gaps close; a bigger gap lets the outside in, and the drawing simply stays hollow.
// dark: 1 = pencil pixel. Returns 1 = inside (lines included).
export function interior(dark, w, h, gap) {
  const grow = (m) => {
    const out = new Uint8Array(m.length);
    for (let i = 0; i < m.length; i++) {
      if (!m[i]) continue;
      const x = i % w, y = (i - x) / w;
      for (let yy = Math.max(0, y - gap); yy <= Math.min(h - 1, y + gap); yy++) out.fill(1, yy * w + Math.max(0, x - gap), yy * w + Math.min(w - 1, x + gap) + 1);
    }
    return out;
  };
  const wall = grow(dark), outside = new Uint8Array(w * h), todo = [];
  for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
  while (todo.length) {
    const i = todo.pop();
    if (outside[i] || wall[i]) continue;
    outside[i] = 1;
    const x = i % w;
    if (x > 0) todo.push(i - 1);
    if (x < w - 1) todo.push(i + 1);
    if (i >= w) todo.push(i - w);
    if (i < w * (h - 1)) todo.push(i + w);
  }
  // Growing the outside back by `gap` undoes the thickening, so the fill doesn't spill past his lines.
  return grow(outside).map((v) => 1 - v);
}

// Turns a loaded drawing into a fill mask (white inside the outline) for rocketSVG.
export function addFill(id, img) {
  fit(id, img);
  const k = Math.min(1, 300 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  const w = (c.width = Math.round(img.width * k)), h = (c.height = Math.round(img.height * k));
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h);
  const dark = new Uint8Array(w * h).map((_, i) => (px.data[i * 4] + px.data[i * 4 + 1] + px.data[i * 4 + 2] < 384 ? 1 : 0));
  const inside = interior(dark, w, h, 3);
  if (!inside.some((v, i) => v && !dark[i])) return; // nothing enclosed: leave it hollow
  inside.forEach((v, i) => px.data.set(v ? [255, 255, 255, 255] : [0, 0, 0, 0], i * 4));
  g.putImageData(px, 0, 0);
  document.getElementById('art-defs').insertAdjacentHTML('beforeend',
    `<mask id="fill-${id}"><image href="${c.toDataURL()}" x="4" y="4" width="92" height="92"/></mask>`);
  filled.add(id);
}

// One rocket for any racer: his drawing or a code-drawn one, glowing in the racer's colour.
// withFlames: only on the race track, where effects are allowed (SPEC §15).
export function rocketSVG(id, color, withFlames = false) {
  const body = CODE[id]
    ? `<g fill="none" stroke="#000" stroke-width="${LINE}" stroke-linejoin="round">${CODE[id]}</g>`
    : `<image href="art/rockets/${id}.png" x="4" y="4" width="92" height="92"/>`;
  const fill = filled.has(id) ? `<g mask="url(#fill-${id})"><rect width="100" height="100" fill="${COLORS[color]}" fill-opacity="0.18"/>
    <rect width="100" height="100" fill="url(#fine-${color})" fill-opacity="0.6"/></g>` : '';
  return `<svg class="rocket" viewBox="0 0 100 100" aria-hidden="true">${fill}${withFlames ? flames(id, color) : ''}<g filter="url(#glow-${color})">${body}</g></svg>`;
}

// Mission control: a friendly radio dish (SPEC §15: not a character).
export const MISSION_CONTROL = `<svg viewBox="0 0 200 200" aria-hidden="true" stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round">
  <path d="M80 190H140L118 140H102Z" fill="#FF3EA5"/><path d="M80 190H140L118 140H102Z" fill="url(#ht)"/>
  <path d="M110 140V112" fill="none"/>
  <path d="M34 54A76 76 0 0 0 150 128Z" fill="#2DE2E6"/><path d="M34 54A76 76 0 0 0 150 128Z" fill="url(#ht)"/>
  <path d="M92 91L128 55" fill="none"/><circle cx="132" cy="51" r="10" fill="#FFB000"/>
  <g fill="none" stroke="#2DE2E6" stroke-width="5"><path d="M150 34A26 26 0 0 1 152 62"/><path d="M164 22A44 44 0 0 1 168 74"/></g>
</svg>`;

// Race-track scenery (SPEC §4): straight lanes, a different scene each race. Ink outlines and halftone throughout.
const scene = (body) => `<svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke="${INK}" stroke-width="${W}">${body}</svg>`;
const planet = (x, y, r, color, op = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity="${op}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#ht)"/>`;
export const SCENES = [
  scene(`${planet(820, 70, 56, '#FF3EA5')}<ellipse cx="820" cy="74" rx="96" ry="18" fill="none" stroke="#FFB000" stroke-width="6"/>
    ${planet(230, 250, 90, '#2DE2E6', 0.55)}${planet(560, 40, 20, '#FFB000')}`),
  // Nebula with a moon and an asteroid belt.
  scene(`<ellipse cx="420" cy="150" rx="380" ry="110" fill="#FF3EA5" fill-opacity="0.12" stroke="none"/>
    <ellipse cx="560" cy="120" rx="260" ry="70" fill="#2DE2E6" fill-opacity="0.1" stroke="none"/>
    ${planet(140, 60, 40, '#F4F6FF', 0.8)}
    <g fill="#8A7BA8">${[[600, 250, 12], [660, 270, 8], [720, 245, 15], [790, 275, 9], [850, 252, 11], [930, 268, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`),
  // A huge amber gas giant with two cyan moons.
  scene(`${planet(900, 260, 200, '#FFB000', 0.85)}<path d="M700 200Q900 150 1000 190M710 250Q900 205 1000 245" fill="none" stroke="#FF3EA5" stroke-width="6"/>
    ${planet(520, 50, 24, '#2DE2E6')}${planet(300, 230, 14, '#2DE2E6')}`),
];
