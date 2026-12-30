// SPEC §15 code-drawn art: one shared ink width, halftone dots, the night palette.
export const COLORS = { cyan: '#2DE2E6', magenta: '#FF3EA5', amber: '#FFB000' };
const INK = '#05081A';
const W = 4; // the shared ink-outline thickness of code-drawn scenery
// Every ink-outlined picture is made here, and gets its halo here: faint light copies of its dark outlines behind the
// picture, each wider than the last, which together fade out like a glow. (Not a blur filter: Safari can't size one
// in screen pixels inside a drawing.) Only the outline counts, not the colour inside it (owner feedback): every dark
// outline gets the same glow, and bright lines get none. The look is in css/style.css (.rim).
const HALO = 16; // copies, each reaching half a screen pixel further and fainter, so no step is visible as a ring
const ink = (viewBox, width, body, attrs = '') => {
  const root = `stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
  const t = document.createElement('template');
  t.innerHTML = `<svg ${root}>${body}</svg>`;
  const svg = t.content.firstChild;
  const get = (e, name) => e.closest(`[${name}]`)?.getAttribute(name);
  // Clip paths go too: a second, empty one would hide what the real one clips.
  for (const e of svg.querySelectorAll('path, circle, rect, ellipse, text, clipPath')) {
    if (get(e, 'stroke') !== INK || get(e, 'fill') === 'url(#ht)' || e.matches('text, clipPath, clipPath *')) e.remove();
    else e.setAttribute('style', `--w:${get(e, 'stroke-width')}`);
  }
  const copies = Array.from({ length: HALO }, (_, k) => `<g class="rim" style="--r:${(k + 1) / 2};opacity:${(0.14 * (1 - k / HALO)).toFixed(3)}">${svg.innerHTML}</g>`);
  return `<svg viewBox="${viewBox}" aria-hidden="true" ${root} ${attrs}>${copies.join('')}${body}</svg>`;
};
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
  'rocket-7': [[0.36, 0.88, 0.97], [0.64, 0.88, 0.97]],
  'rocket-8': [[0.165, 0.64, 0.78], [0.835, 0.64, 0.78]],
  'rocket-9': [[0.5, 0.77, 0.95]],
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

// Reads a drawing at most 300 px wide: its pencil pixels, and a picture of its inside in `rgba`
// (null when nothing is enclosed, so it stays hollow).
function insideOf(img, rgba) {
  const k = Math.min(1, 300 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  const w = (c.width = Math.round(img.width * k)), h = (c.height = Math.round(img.height * k));
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h);
  const dark = new Uint8Array(w * h).map((_, i) => (px.data[i * 4] + px.data[i * 4 + 1] + px.data[i * 4 + 2] < 384 ? 1 : 0));
  const inside = interior(dark, w, h, 3);
  let url = null;
  if (inside.some((v, i) => v && !dark[i])) {
    inside.forEach((v, i) => px.data.set(v ? rgba : [0, 0, 0, 0], i * 4));
    g.putImageData(px, 0, 0);
    url = c.toDataURL();
  }
  return { dark, w, h, k, url };
}

// Turns a loaded drawing into a fill mask (white inside the outline) for rocketSVG.
export function addFill(id, img) {
  fit(id, img);
  const { url } = insideOf(img, [255, 255, 255, 255]);
  if (!url) return;
  document.getElementById('art-defs').insertAdjacentHTML('beforeend',
    `<mask id="fill-${id}"><image href="${url}" x="4" y="4" width="92" height="92"/></mask>`);
  filled.add(id);
}

// One rocket for any racer: his drawing or a code-drawn one, glowing in the racer's colour.
// withFlames: only on the race track, where effects are allowed (SPEC §15).
export function rocketSVG(id, color, withFlames = false) {
  const body = CODE[id]
    ? `<g fill="none" stroke="#000" stroke-width="${LINE}" stroke-linejoin="round">${CODE[id]}</g>`
    : `<image href="art/rockets/${id}.png" x="4" y="4" width="92" height="92"/>`;
  // Night blue first, so nothing behind the rocket shows through its inside.
  const fill = filled.has(id) ? `<g mask="url(#fill-${id})"><rect width="100" height="100" fill="#0B1433"/><rect width="100" height="100" fill="${COLORS[color]}" fill-opacity="0.18"/>
    <rect width="100" height="100" fill="url(#fine-${color})" fill-opacity="0.6"/></g>` : '';
  return `<svg class="rocket" viewBox="0 0 100 100" aria-hidden="true">${fill}${withFlames ? flames(id, color) : ''}<g filter="url(#glow-${color})">${body}</g></svg>`;
}

// Race-track scenery (SPEC §4): straight lanes, a different scene each race. Ink outlines and halftone throughout.
// The scenery is shown larger than other art, so half the ink width looks the same on screen.
const scene = (body) => ink('0 0 1000 300', W / 2, body, 'preserveAspectRatio="xMidYMid slice"');
const planet = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#ht)"/>`;
export const SCENES = [
  // The ring's back half is drawn behind the planet and its front half in front, so it goes around it.
  scene(`<path d="M724 74A96 18 0 0 1 916 74" fill="none" stroke="#FFB000" stroke-width="6"/>${planet(820, 70, 56, '#FF3EA5')}
    <path d="M724 74A96 18 0 0 0 916 74" fill="none" stroke="#FFB000" stroke-width="6"/>
    ${planet(230, 250, 90, '#1E8595')}${planet(560, 40, 20, '#FFB000')}`),
  // Nebula with a moon and an asteroid belt. The nebula has no ink outline, so it gets no rim.
  scene(`<ellipse cx="420" cy="150" rx="380" ry="110" fill="#FF3EA5" fill-opacity="0.12" stroke="none"/>
    <ellipse cx="560" cy="120" rx="260" ry="70" fill="#2DE2E6" fill-opacity="0.1" stroke="none"/>
    ${planet(140, 60, 40, '#C5C9D6')}
    <g fill="#8A7BA8">${[[600, 250, 12], [660, 270, 8], [720, 245, 15], [790, 275, 9], [850, 252, 11], [930, 268, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`),
  // A huge amber gas giant with two cyan moons.
  // Its stripes are clipped to the planet, so they read as bands on its surface, not rings in front of it.
  scene(`<clipPath id="giant"><circle cx="900" cy="260" r="200"/></clipPath>${planet(900, 260, 200, '#DA9908')}
    <path d="M700 200Q900 150 1100 190M700 250Q900 205 1100 245" fill="none" stroke="#FF3EA5" stroke-width="6" clip-path="url(#giant)"/>
    ${planet(520, 50, 24, '#2DE2E6')}${planet(300, 230, 14, '#2DE2E6')}`),
];

// ---- Items (SPEC §15): his drawings from art/items/ as glowing line art; code-drawn ones when a file is missing ----
const ITEM_ART = {
  'rocket-booster': `<path d="M40 22Q50 6 60 22V70H40ZM40 40H60"/><path d="M40 70L34 80H66L60 70M44 80Q50 96 56 80"/>`,
  'double-boosters': [30, 70].map((x) => `<path d="M${x - 9} 30Q${x} 14 ${x + 9} 30V72H${x - 9}ZM${x - 4} 82Q${x} 94 ${x + 4} 82"/>`).join('') + '<path d="M39 50H61"/>',
  'triple-boosters': [22, 50, 78].map((x) => `<path d="M${x - 8} 30Q${x} 14 ${x + 8} 30V72H${x - 8}ZM${x - 4} 82Q${x} 94 ${x + 4} 82"/>`).join('') + '<path d="M30 50H42M58 50H70"/>',
  asteroid: `<path d="M18 52Q16 30 38 26Q56 12 74 28Q92 40 84 60Q80 82 56 80Q28 86 18 52Z"/><circle cx="40" cy="46" r="7"/><circle cx="62" cy="60" r="8"/><circle cx="60" cy="36" r="4"/>`,
  'distraction-satellite': `<path d="M40 42H60V62H40ZM40 52H28M60 52H72M8 42H28V62H8ZM72 42H92V62H72ZM50 42V30M40 24Q50 34 60 24"/><path d="M18 20Q24 14 30 20M70 20Q76 14 82 20M26 80Q32 74 38 80M62 80Q68 74 74 80"/>`,
  'rapid-missile-shooter': `<path d="M30 70L66 26L82 18L76 36L40 78ZM58 36L66 44M50 46L58 54"/><path d="M30 70L22 66L18 84L36 80L34 74M34 74L44 94"/>`,
  'takeaway-satellite': `<path d="M38 14H62V36H38ZM38 25H24M62 25H76M14 16H24V34H14ZM76 16H86V34H76ZM50 36V64"/><path d="M50 64L34 70V86M50 64L66 70V86M34 86L42 80M66 86L58 80"/>`,
  'fuel-boost': `<path d="M30 30H70V88H30ZM40 30V22H60V30M45 22V14H55V22"/><path d="M53 42L42 60H52L47 78L62 54H52L57 42Z"/>`,
};
export const ITEM_IDS = Object.keys(ITEM_ART);
const MIN_LINE = 4; // thinnest pencil line on an item, in units of its 100-unit picture
// Each uploaded drawing → { box: [x, y, w, h] of the drawn part, W, H: the photo's size, fill: its inside in night blue }.
const drawnItems = new Map();

// His photos have lots of empty paper around the drawing: crop to the pencil lines so the item fills its circle.
// The inside is filled night blue so nothing behind the item shows through.
export function addItemDrawing(id, img) {
  const W = img.width, H = img.height;
  drawnItems.set(id, { box: [0, 0, W, H], W, H }); // uncropped and hollow, in case the canvas fails
  const { dark, w, h, k, url } = insideOf(img, [11, 20, 51, 255]);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  dark.forEach((v, i) => {
    if (!v) return;
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  });
  const box = x1 > x0 && y1 > y0 ? [x0 / k, y0 / k, (x1 - x0 + 1) / k, (y1 - y0 + 1) / k] : [0, 0, W, H];
  // A big photo is shrunk more to fit its circle, so its pencil lines can shrink to nothing (owner feedback:
  // the rocket booster). Lines thinner than MIN_LINE once shown are thickened in the photo itself.
  let edge = 0, area = 0;
  dark.forEach((v, i) => {
    if (!v) return;
    area++;
    if (!dark[i - 1] || !dark[i + 1] || !dark[i - w] || !dark[i + w]) edge++;
  });
  const perUnit = Math.max(box[2], box[3]) / 92; // photo pixels per unit of the 100-unit item picture
  const line = (2 * area) / Math.max(1, edge) / k / perUnit; // a line has an edge on both sides
  const grow = ((MIN_LINE - line) / 2) * perUnit;
  if (grow > 0) document.getElementById('art-defs').insertAdjacentHTML('beforeend',
    `<filter id="thick-${id}"><feMorphology operator="erode" radius="${grow.toFixed(2)}"/></filter>`);
  drawnItems.set(id, { box, W, H, fill: url, thick: grow > 0 });
}

export function itemSVG(id, color = 'cyan') {
  const d = drawnItems.get(id);
  const inBox = (href) => `<svg x="4" y="4" width="92" height="92" viewBox="${d.box.join(' ')}"><image href="${href}" width="${d.W}" height="${d.H}"/></svg>`;
  // The fill stays outside the glow filter, which would turn anything dark into light.
  const fill = d ? (d.fill ? inBox(d.fill) : '') : `<g fill="#0B1433" stroke="none">${ITEM_ART[id]}</g>`;
  const body = d
    ? inBox(`art/items/${id}.png`).replace('<image', d.thick ? `<image filter="url(#thick-${id})"` : '<image')
    : `<g fill="none" stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${ITEM_ART[id]}</g>`;
  return `<svg class="item-art" viewBox="0 0 100 100" aria-hidden="true">${fill}<g filter="url(#glow-${color})">${body}</g></svg>`;
}

// The Laser cannon's shot: round, because it can fly in any direction.
export const BOLT = `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="22" fill="${COLORS.cyan}" fill-opacity="0.3"/><circle cx="30" cy="30" r="14" fill="${COLORS.cyan}"/><circle cx="30" cy="30" r="7" fill="#fff"/></svg>`;

// Mystery box (SPEC §6): an amber crate with a big question mark.
export const MYSTERY_BOX = ink('0 0 100 100', W, `
  <rect x="10" y="10" width="80" height="80" rx="12" fill="#FFB000"/><rect x="10" y="10" width="80" height="80" rx="12" fill="url(#ht)"/>
  <path d="M10 30H90" fill="none"/><path d="M36 50Q36 38 50 38Q64 38 64 50Q64 58 52 62V68" fill="none" stroke-width="9"/>
  <circle cx="52" cy="80" r="4" fill="${INK}"/>
`);

// The Wreck (SPEC §7): a broken, tilted rocket hull with loose bolts.
export const WRECK = ink('0 0 200 200', W, `
  <g transform="rotate(-35 100 100)">
    <path d="M100 20C130 44 134 90 130 140L118 128L108 146L96 130L84 148L70 134C66 90 70 44 100 20Z" fill="#8A7BA8"/>
    <path d="M100 20C130 44 134 90 130 140L118 128L108 146L96 130L84 148L70 134C66 90 70 44 100 20Z" fill="url(#ht)"/>
    <circle cx="100" cy="70" r="14" fill="#2DE2E6"/><path d="M92 64L106 78M96 84L104 92" fill="none"/>
    <path d="M70 110L46 140L66 136ZM130 112L148 132" fill="#FF3EA5"/>
  </g>
  <g fill="#FFB000"><circle cx="40" cy="60" r="6"/><circle cx="164" cy="150" r="5"/><path d="M150 40L160 52L148 56Z"/></g>
`);

// ⚠️ marker on a rival about to fire (SPEC §4): a shape, so colour is not the only signal.
export const WARNING = ink('0 0 100 90', 6, `<path d="M50 6L94 84H6Z" fill="#FFB000"/>
  <path d="M50 32V56" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="70" r="6" fill="${INK}" stroke="none"/>`);

// ---- Economy (SPEC §15): Sterntaler coin, Sternenbank vault, Shop counter ----
const starPath = (cx, cy, r) => 'M' + [...Array(10)].map((_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2, d = i % 2 ? r * 0.45 : r;
  return `${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`;
}).join('L') + 'Z';
const coin = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFB000"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#ht)"/>
  <path d="${starPath(cx, cy, r * 0.6)}" fill="#FFE08A" stroke-width="${W * 0.6}"/>`;
export const COIN = ink('0 0 100 100', W * 2, `${coin(50, 50, 44)}`, 'class="coin"');

const sparkle = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * 0.25} ${y - r * 0.25}L${x + r} ${y}L${x + r * 0.25} ${y + r * 0.25}L${x} ${y + r}L${x - r * 0.25} ${y + r * 0.25}L${x - r} ${y}L${x - r * 0.25} ${y - r * 0.25}Z" fill="#F4F6FF" stroke="none"/>`;
const ht = (shape) => shape + shape.replace(/fill="[^"]*"/, 'fill="url(#ht)"');

// The Sternenbank floats in space: a round vault door circled by a planet ring, coins drifting around it.
// The ring's back half is drawn behind the door and its front half in front, so it goes around it.
export const VAULT = ink('0 0 320 240', W, `
  <path d="M30 130A130 34 0 0 1 290 130" fill="none" stroke="#FFB000" stroke-width="10"/>
  ${ht(`<circle cx="160" cy="120" r="92" fill="#2A3A70"/>`)}
  <circle cx="160" cy="120" r="74" fill="#1E2A55" stroke="#2DE2E6" stroke-width="6"/>
  ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<circle cx="${160 + 83 * Math.cos(a * Math.PI / 180)}" cy="${120 + 83 * Math.sin(a * Math.PI / 180)}" r="4" fill="#F4F6FF"/>`).join('')}
  <g transform="rotate(20 160 120)"><path d="M160 72V168M112 120H208M126 86L194 154M194 86L126 154" fill="none" stroke="#FF3EA5" stroke-width="8"/></g>
  ${ht(`<circle cx="160" cy="120" r="20" fill="#FF3EA5"/>`)}
  <path d="M30 130A130 34 0 0 0 290 130" fill="none" stroke="#FFB000" stroke-width="10"/>
  ${[[40, 60, 16], [272, 56, 14], [292, 190, 12], [56, 196, 13]].map(([x, y, r]) => coin(x, y, r)).join('')}
  ${sparkle(250, 20, 10)}${sparkle(20, 120, 8)}${sparkle(110, 226, 7)}
`);

// The Shop is a space trading post: a round hub with a coin sign, solar-panel wings and blinking docking lights.
export const COUNTER = ink('0 0 600 160', W, `
  ${[[20, 60], [420, 60]].map(([x, y]) => ht(`<rect x="${x}" y="${y}" width="160" height="40" fill="#2DE2E6"/>`) + `<path d="M${x + 40} ${y}V${y + 40}M${x + 80} ${y}V${y + 40}M${x + 120} ${y}V${y + 40}" fill="none"/>`).join('')}
  <path d="M180 80H230M370 80H420" fill="none" stroke-width="8"/>
  ${ht(`<rect x="220" y="30" width="160" height="100" rx="50" fill="#FF3EA5"/>`)}
  <path d="M300 30V8" fill="none"/>${sparkle(300, 8, 9)}
  ${coin(300, 80, 30)}
  ${[[244, 80], [356, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#FFB000"/>`).join('')}
`);

// ---- Progress (SPEC §15): star icon for the Sternbild ----
export const STAR = ink('0 0 100 100', W * 1.5, `
  <path d="${starPath(50, 52, 44)}" fill="#FFB000"/><path d="${starPath(50, 52, 44)}" fill="url(#ht)"/>`);

// ---- Button icons (owner feedback): code-drawn in the same style as the coin, instead of emoji ----
const icon = (body) => ink('0 0 100 100', W * 1.5, body, 'class="icon"');
const bulb = (color) => icon(`${ht(`<path d="M50 6A32 32 0 0 0 32 64V74H68V64A32 32 0 0 0 50 6Z" fill="${color}"/>`)}
  <rect x="34" y="74" width="32" height="20" rx="6" fill="#8A9BD0"/><path d="M40 36L50 46L60 36M50 46V72" fill="none" stroke-width="5"/>`);
export const ICONS = {
  race: icon(`<g transform="rotate(45 50 50)">${ht(`<path d="M50 6C66 20 68 44 66 70H34C32 44 34 20 50 6Z" fill="#F4F6FF"/>`)}
    <circle cx="50" cy="38" r="9" fill="#2DE2E6"/><path d="M34 50L18 78L34 72ZM66 50L82 78L66 72Z" fill="#FF3EA5"/>
    <path d="M40 72L50 96L60 72Z" fill="#FFB000"/></g>`),
  speaker: icon(`${ht(`<path d="M10 38H30L54 16V84L30 62H10Z" fill="#FFB000"/>`)}
    <path d="M66 36Q76 50 66 64M76 24Q94 50 76 76" fill="none" stroke="#2DE2E6" stroke-width="8"/>`),
  bank: icon(`<path d="M6 56A44 12 0 0 1 94 56" fill="none" stroke="#FFB000" stroke-width="8"/>
    ${ht(`<circle cx="50" cy="50" r="34" fill="#2A3A70"/>`)}<circle cx="50" cy="50" r="24" fill="#1E2A55" stroke="#2DE2E6" stroke-width="5"/>
    <path d="M50 30V70M30 50H70" fill="none" stroke="#FF3EA5" stroke-width="7"/><circle cx="50" cy="50" r="7" fill="#FF3EA5"/>
    <path d="M6 56A44 12 0 0 0 94 56" fill="none" stroke="#FFB000" stroke-width="8"/>`),
  shop: icon(`${ht(`<rect x="4" y="38" width="22" height="24" fill="#2DE2E6"/>`)}${ht(`<rect x="74" y="38" width="22" height="24" fill="#2DE2E6"/>`)}
    ${ht(`<rect x="24" y="24" width="52" height="52" rx="26" fill="#FF3EA5"/>`)}${coin(50, 50, 15)}`),
  stars: icon(`<path d="M22 70L52 30L80 62" fill="none" stroke="#2DE2E6" stroke-width="5"/>
    ${[[22, 70, 18], [52, 30, 22], [80, 62, 16]].map(([x, y, r]) => ht(`<path d="${starPath(x, y, r)}" fill="#FFB000"/>`)).join('')}`),
  home: icon(`${ht(`<path d="M10 92V44L50 10L90 44V92Z" fill="#2A3A70"/>`)}<path d="M4 48L50 8L96 48" fill="none" stroke="#FF3EA5" stroke-width="10"/>
    <path d="M38 92V64A12 12 0 0 1 62 64V92" fill="#FFB000"/><circle cx="50" cy="38" r="8" fill="#2DE2E6"/>`),
  charge: icon(`${ht(`<rect x="8" y="26" width="76" height="48" rx="8" fill="#2A3A70"/>`)}<rect x="84" y="40" width="10" height="20" rx="3" fill="#2A3A70"/>
    <rect x="16" y="34" width="24" height="32" rx="3" fill="#2DE2E6"/><path d="M60 30L46 52H58L52 70L70 46H58L64 30Z" fill="#FFB000"/>`),
  star: STAR,
  // Say it out loud: a face in profile with sound coming out of its mouth.
  speak: icon(`${ht(`<path d="M44 92V74Q20 76 22 56L12 50L22 40Q20 8 52 8Q80 8 80 40Q80 64 62 72V92Z" fill="#2DE2E6"/>`)}
    <circle cx="44" cy="32" r="5" fill="${INK}"/><path d="M86 52Q94 60 86 68M92 42Q104 60 92 78" fill="none" stroke="#FFB000" stroke-width="7"/>`),
  // Turn sideways: an iPad standing up, an arrow round to lying down.
  rotate: icon(`${ht(`<rect x="12" y="8" width="40" height="62" rx="6" fill="#2A3A70"/>`)}
    ${ht(`<rect x="34" y="70" width="62" height="26" rx="5" fill="#2DE2E6"/>`)}
    <path d="M60 22A30 30 0 0 1 84 50" fill="none" stroke="#FFB000" stroke-width="8"/><path d="M74 50L96 50L85 64Z" fill="#FFB000"/>`),
  mic: icon(`${ht(`<rect x="34" y="6" width="32" height="54" rx="16" fill="#2DE2E6"/>`)}<path d="M40 22H60M40 34H60M40 46H60" fill="none" stroke-width="4"/>
    <path d="M22 44Q22 74 50 74Q78 74 78 44" fill="none" stroke="#FF3EA5" stroke-width="8"/><path d="M50 74V90M32 92H68" fill="none" stroke="#FFB000" stroke-width="8"/>`),
  // A finger tapping one of the picture buttons, with a little tap ripple.
  tap: icon(`${ht(`<rect x="8" y="58" width="60" height="38" rx="10" fill="#1E2A55"/>`)}<circle cx="38" cy="77" r="9" fill="#FF3EA5"/>
    <path d="M22 60Q18 50 24 44M54 60Q58 50 52 44" fill="none" stroke="#FFB000" stroke-width="5"/>
    <g transform="translate(40 66) scale(0.68) rotate(180) translate(-62 -4)">
      <path d="M50 58Q44 46 54 42L54 12Q54 4 62 4Q70 4 70 12V34Q78 30 84 36Q92 34 94 44V66Q94 88 74 92H64Q54 90 50 78Z" fill="#F4F6FF"/>
      <path d="M70 34V46M84 36V48" fill="none"/></g>`),
  // A chequered finish flag on a pole; the squares are clipped to the waving cloth.
  flag: icon(`<clipPath id="flag-cloth"><path d="M16 10Q40 2 56 12Q72 22 92 12V58Q72 68 56 58Q40 48 16 56Z"/></clipPath>
    <path d="M16 96V8" fill="none" stroke="#FFB000" stroke-width="8"/>
    <path d="M16 10Q40 2 56 12Q72 22 92 12V58Q72 68 56 58Q40 48 16 56Z" fill="#F4F6FF"/>
    <g fill="${INK}" stroke="none" clip-path="url(#flag-cloth)">${[0, 1, 2, 3, 4, 5].flatMap((c) => [0, 1, 2, 3, 4].map((r) => (c + r) % 2 ? '' : `<rect x="${16 + c * 13}" y="${r * 13}" width="13" height="13"/>`)).join('')}</g>
    <path d="M16 10Q40 2 56 12Q72 22 92 12V58Q72 68 56 58Q40 48 16 56Z" fill="none"/>`),
  // Hear both again: two arrows chasing each other round a loop.
  again: icon(`<path d="M20 50A30 30 0 0 1 72 30" fill="none" stroke="#2DE2E6" stroke-width="10"/><path d="M62 18L88 28L70 48Z" fill="#2DE2E6"/>
    <path d="M80 50A30 30 0 0 1 28 70" fill="none" stroke="#FF3EA5" stroke-width="10"/><path d="M38 82L12 72L30 52Z" fill="#FF3EA5"/>`),
  dock: icon(`${ht(`<path d="M8 92V50A42 42 0 0 1 92 50V92H76V52A26 26 0 0 0 24 52V92Z" fill="#FF3EA5"/>`)}
    <path d="M50 34C60 44 60 60 58 74H42C40 60 40 44 50 34Z" fill="#2DE2E6"/><path d="M44 74L50 88L56 74Z" fill="#FFB000"/>
    <path d="M4 92H96" fill="none"/>`),
  // The Wreck's choice (owner request: drawn, not emoji). Fly past: an arrow swooping over a wreck chunk.
  flyPast: icon(`${ht(`<path d="M24 92L32 66L56 62L68 84L50 96Z" fill="#8A9BD0"/>`)}<path d="M40 70L48 78" fill="none"/>
    <path d="M8 62Q22 14 72 26" fill="none" stroke-width="17"/><path d="M8 62Q22 14 72 26" fill="none" stroke="#2DE2E6" stroke-width="9"/>
    <path d="M66 10L96 32L62 44Z" fill="#2DE2E6"/>`),
  // Salvage: an open-ended wrench.
  salvage: icon(`<g transform="rotate(45 50 50)">${ht(`<rect x="41" y="40" width="18" height="58" rx="9" fill="#FFB000"/>`)}
    ${ht(`<circle cx="50" cy="28" r="25" fill="#FFB000"/>`)}<path d="M40 2V26H60V2" fill="#1E2A55"/></g>`),
  // Change PIN: a key.
  key: icon(`${ht(`<path d="M46 42H94V58H86V72H74V58H46Z" fill="#FFB000"/>`)}${ht(`<circle cx="28" cy="50" r="24" fill="#FFB000"/>`)}<circle cx="24" cy="50" r="8" fill="#1E2A55"/>`),
  // Modules (SPEC §22), named by their id in js/race.js. A cargo crate, a shield, a grabbing claw on an arm,
  // an engine flying to the right, a radar dish with a signal, and a ray gun.
  cargo: icon(`${ht(`<rect x="16" y="32" width="68" height="52" rx="7" fill="#FFB000"/>`)}<path d="M16 50H84M38 32V84M62 32V84" fill="none"/>
    <path d="M39 32V22H61V32" fill="none" stroke="#2DE2E6" stroke-width="7"/><rect x="42" y="56" width="16" height="15" rx="3" fill="#2DE2E6"/>`),
  shield: icon(`${ht(`<path d="M50 6L90 20V48Q88 80 50 96Q12 80 10 48V20Z" fill="#2DE2E6"/>`)}
    <path d="M50 24L74 32V50Q72 68 50 78Q28 68 26 50V32Z" fill="#1E2A55"/><path d="${starPath(50, 50, 16)}" fill="#FFB000"/>`),
  claw: icon(`${ht(`<rect x="40" y="4" width="20" height="38" rx="6" fill="#8A9BD0"/>`)}
    ${ht(`<path d="M40 44L16 58L22 90L38 96L32 70L50 58L68 70L62 96L78 90L84 58L60 44Z" fill="#FF3EA5"/>`)}<circle cx="50" cy="44" r="12" fill="#FFB000"/>`),
  turbo: icon(`<g transform="rotate(90 50 50)"><path d="M32 56Q22 82 50 98Q78 82 68 56Z" fill="#FFB000"/><path d="M42 58Q38 74 50 84Q62 74 58 58Z" fill="#F4F6FF"/>
    ${ht(`<path d="M34 6H66L64 30L78 58H22L36 30Z" fill="#FF3EA5"/>`)}<path d="M36 30H64M29 44H71" fill="none"/></g>`),
  radar: icon(`${ht(`<path d="M42 56L30 88H70L56 56Z" fill="#8A9BD0"/>`)}
    ${ht(`<path d="M20 26A36 36 0 0 0 71 75Z" fill="#2DE2E6"/>`)}<path d="M46 50L62 34" fill="none"/><circle cx="63" cy="33" r="7" fill="#FF3EA5"/>
    <path d="M66 15Q81 18 83 33" fill="none" stroke="#FFB000" stroke-width="7"/>`),
  // A toy ray gun: grip and trigger, a finned barrel, and a glowing muzzle.
  laser: icon(`${ht(`<path d="M20 48H44L36 84H14Z" fill="#FF3EA5"/>`)}<path d="M42 52Q44 68 58 64Q62 60 60 52" fill="none"/>
    ${ht(`<path d="M10 30Q12 22 24 22H60L66 28V46L60 52H18Q8 50 10 30Z" fill="#8A9BD0"/>`)}<path d="M22 22L30 12H44V22" fill="#FFB000"/>
    <circle cx="28" cy="37" r="7" fill="#2DE2E6"/><path d="M44 28V46M53 28V46" fill="none"/>
    <rect x="66" y="31" width="14" height="12" rx="2" fill="#2A3A70"/><circle cx="85" cy="37" r="8" fill="#2DE2E6"/>`),
  // Space Dock: an empty upgrade slot.
  plus: icon(`<path d="M50 18V82M18 50H82" fill="none" stroke-width="24"/><path d="M50 18V82M18 50H82" fill="none" stroke="#2DE2E6" stroke-width="12"/>`),
  // Space Dock: a ship he doesn't have yet.
  lock: icon(`<path d="M28 48V32A22 22 0 0 1 72 32V48" fill="none" stroke-width="20"/><path d="M28 48V32A22 22 0 0 1 72 32V48" fill="none" stroke="#8A9BD0" stroke-width="10"/>
    ${ht(`<rect x="14" y="44" width="72" height="50" rx="10" fill="#FFB000"/>`)}<path d="M50 62V76" fill="none" stroke-width="12"/>`),
  // Parent area (SPEC §18): a gear, a cross for Cancel, and the PIN keypad's delete key.
  gear: icon(`${[0, 45, 90, 135].map((a) => `<rect x="41" y="4" width="18" height="92" rx="4" fill="#8A9BD0" transform="rotate(${a} 50 50)"/>`).join('')}
    ${ht(`<circle cx="50" cy="50" r="32" fill="#8A9BD0"/>`)}<circle cx="50" cy="50" r="13" fill="#0B1433"/>`),
  cross: icon(`<path d="M22 22L78 78M78 22L22 78" fill="none" stroke-width="24"/><path d="M22 22L78 78M78 22L22 78" fill="none" stroke="#FF3EA5" stroke-width="12"/>`),
  // Sternbild pages.
  prev: icon(`${ht(`<path d="M72 12V88L18 50Z" fill="#2DE2E6"/>`)}`),
  nextPage: icon(`${ht(`<path d="M28 12V88L82 50Z" fill="#2DE2E6"/>`)}`),
  // Hints: a light bulb, amber while they are free and magenta once they cost Sterntaler.
  hint: bulb('#FFB000'),
  hintPaid: bulb('#FF3EA5'),
  del: icon(`${ht(`<path d="M6 50L32 18H94V82H32Z" fill="#2A3A70"/>`)}<path d="M50 36L76 64M76 36L50 64" fill="none" stroke="#FF3EA5" stroke-width="9"/>`),
};

// Place medals (owner feedback: drawn, not emoji). The number is on the medal, so colour is not the only signal.
const MEDAL_FILL = ['#FFB000', '#C9D3F0', '#D9824A'];
export const medal = (p) => ink('0 0 100 100', W * 1.5, `
  <path d="M16 2H44L58 40H34ZM84 2H56L42 40H66Z" fill="#FF3EA5"/>
  ${ht(`<circle cx="50" cy="64" r="32" fill="${MEDAL_FILL[p - 1]}"/>`)}<circle cx="50" cy="64" r="22" fill="none" stroke-width="3"/>
  <text x="50" y="78" text-anchor="middle" font-size="38" font-weight="900" font-family="system-ui, sans-serif" fill="${INK}" stroke="none">${p}</text>
`, 'class="icon"');

// ---- Sternbild pictures (owner request): one original constellation per theme, on a 200×100 sky ----
// pts: one star per word of that theme, in content-file order; lines: which stars are joined [from, to].
// Each pack is a page of its own, so its pictures share one sky.
// shortcut: keyed by the packs' theme names and sized to their word counts (tests check this); a new pack with
// other themes needs its own pictures.
const arc = (cx, cy, r, angles) => angles.map((a) => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)]);
const chain = (from, to) => Array.from({ length: to - from }, (_, k) => [from + k, from + k + 1]);
export const CONSTELLATIONS = {
  // A rainbow: an outer and an inner band, joined at both ends.
  'Farben (colours)': {
    pts: [...arc(80, 40, 29, [180, 135, 90, 45, 0]), ...arc(80, 40, 16, [180, 120, 60, 0])],
    lines: [...chain(0, 4), ...chain(5, 8), [0, 5], [4, 8]],
  },
  // A rocket counting down from 10 to lift-off.
  'Zahlen (numbers)': {
    pts: [[27, 5], [35, 19], [35, 40], [45, 52], [32, 46], [27, 60], [22, 46], [9, 52], [19, 40], [19, 19]],
    lines: [...chain(0, 9), [9, 0]],
  },
  // A waving astronaut: head, chest, hands, hip, knees, feet.
  'Körper (body)': {
    pts: [[82, 52], [82, 64], [62, 54], [102, 72], [82, 78], [72, 86], [92, 86], [64, 96], [100, 96]],
    lines: [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [5, 7], [4, 6], [6, 8]],
  },
  // A shooting star.
  'Natur (nature)': { pts: [[14, 94], [44, 76]], lines: [[0, 1]] },
  // A big cat sitting with its tail curled up, facing left: ears, head, back, tail, paws, and a face.
  'Tiere (animals)': {
    pts: [[124, 6], [136, 16], [148, 6], [154, 24], [154, 38], [168, 48], [182, 60], [188, 76], [182, 94], [194, 88],
      [198, 74], [192, 60], [164, 96], [144, 96], [144, 74], [130, 56], [123, 42], [121, 22], [130, 28], [144, 28], [137, 38]],
    lines: [...chain(0, 8), [8, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 0], [8, 9], [9, 10], [10, 11], [18, 20], [19, 20]],
  },

  // ---- Page 2: Pack 2 ----
  // A planet, with a tilted ring that passes in front of it and disappears behind it.
  'Im Weltall (in space)': {
    pts: [...arc(38, 26, 20, [86, 41, 353, 310, 266, 223, 177, 132]),
      [8, 32], [3, 43], [13.5, 42.5], [32, 34], [48, 27], [69, 15], [63, 5]],
    lines: [...chain(0, 7), [7, 0], ...chain(8, 14)],
  },
  // A car: body, window line, two wheels.
  'Fahrzeuge (vehicles)': {
    pts: [[4, 81], [4, 68], [17, 57], [31, 55], [45, 57], [55, 68], [69, 70], [74, 81], [31, 68],
      [20, 80], [12, 88], [20, 96], [28, 88], [57, 80], [49, 88], [57, 96], [65, 88]],
    lines: [...chain(0, 7), [1, 8], [8, 5], [3, 8], [0, 9], [9, 13], [13, 7], ...chain(9, 12), [12, 9], ...chain(13, 16), [16, 13]],
  },
  // An apple with a leaf.
  'Essen (food)': {
    pts: [[108, 34], [97, 27], [86, 31], [80, 42], [79, 55], [82, 68], [89, 79], [99, 87], [109, 82], [119, 87], [129, 79],
      [135, 68], [138, 55], [137, 42], [131, 31], [120, 27], [109, 21], [114, 9], [128, 5], [124, 16]],
    lines: [...chain(0, 15), [15, 0], [0, 16], ...chain(16, 19), [19, 16]],
  },
  // A crown with three points.
  'Kleidung (clothes)': {
    pts: [[146, 40], [144, 27], [144, 11], [151.5, 20.5], [158, 29], [164, 17], [170, 5], [176, 17], [182, 29], [188.5, 20.5], [196, 11],
      [196, 27], [194, 40], [182, 40], [170, 40], [158, 40]],
    lines: [...chain(0, 15), [15, 0]],
  },
  // A house with a chimney and an open door.
  'Zuhause (home)': {
    pts: [[144, 96], [144, 83], [144, 70], [157, 62], [170, 53], [183, 62], [196, 70], [196, 83], [196, 96], [186, 96],
      [176, 96], [176, 82], [164, 82], [164, 96], [154, 96], [157, 71.5], [170, 71], [183, 71.5], [182, 50], [193, 50]],
    lines: [...chain(0, 14), [14, 0], [2, 15], [15, 16], [16, 17], [17, 6], [5, 18], [18, 19], [19, 6]],
  },
};
