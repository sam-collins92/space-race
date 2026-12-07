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

// Hidden <svg> with the shared filters and halftone patterns, added to the page once.
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${Object.entries(COLORS).map(([n, h]) => glow(n, h)).join('')}
  <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#000"/></pattern>
  <pattern id="ht" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4" cy="4" r="1.8" fill="${INK}" fill-opacity="0.45"/></pattern>
</defs></svg>`;

// 3 original fallback rockets, pointing up, drawn as black line art so the glow filter colours them.
const CODE = {
  'code-1': `<path d="M50 8C64 22 66 44 64 70H36C34 44 36 22 50 8Z" fill="url(#dots)"/><path d="M50 8C64 22 66 44 64 70H36C34 44 36 22 50 8Z"/>
    <circle cx="50" cy="38" r="8"/><path d="M36 50L22 76L36 70ZM64 50L78 76L64 70ZM42 70L50 90L58 70"/>`,
  'code-2': `<path d="M50 10C62 15 67 22 69 28H31C33 22 38 15 50 10Z" fill="url(#dots)"/><path d="M50 10C70 18 72 40 70 72H30C28 40 30 18 50 10ZM31 28H69"/>
    <circle cx="50" cy="40" r="6"/><circle cx="50" cy="56" r="6"/><path d="M30 56L16 82L30 76ZM70 56L84 82L70 76ZM40 72Q50 98 60 72"/>`,
  'code-3': `<rect x="42" y="44" width="16" height="12" fill="url(#dots)"/><path d="M50 4L58 24V74H42V24ZM42 24H58M42 44H58M42 56H58"/>
    <path d="M42 58L26 88L42 78ZM58 58L74 88L58 78ZM45 74L50 95L55 74"/>`,
};
export const CODE_ROCKETS = Object.keys(CODE);

// One rocket for any racer: his drawing or a code-drawn one, glowing in the racer's colour.
export function rocketSVG(id, color) {
  const body = CODE[id]
    ? `<g fill="none" stroke="#000" stroke-width="${LINE}" stroke-linejoin="round">${CODE[id]}</g>`
    : `<image href="art/rockets/${id}.png" x="4" y="4" width="92" height="92"/>`;
  return `<svg class="rocket" viewBox="0 0 100 100" aria-hidden="true"><g filter="url(#glow-${color})">${body}</g></svg>`;
}

// Mission control: a friendly radio dish (SPEC §15: not a character).
export const MISSION_CONTROL = `<svg viewBox="0 0 200 200" aria-hidden="true" stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round">
  <path d="M80 190H140L118 140H102Z" fill="#FF3EA5"/><path d="M80 190H140L118 140H102Z" fill="url(#ht)"/>
  <path d="M110 140V112" fill="none"/>
  <path d="M34 54A76 76 0 0 0 150 128Z" fill="#2DE2E6"/><path d="M34 54A76 76 0 0 0 150 128Z" fill="url(#ht)"/>
  <path d="M92 91L128 55" fill="none"/><circle cx="132" cy="51" r="10" fill="#FFB000"/>
  <g fill="none" stroke="#2DE2E6" stroke-width="5"><path d="M150 34A26 26 0 0 1 152 62"/><path d="M164 22A44 44 0 0 1 168 74"/></g>
</svg>`;

// Race-track backdrop: planets with ink outlines and halftone shading.
export const PLANETS = `<svg viewBox="0 0 1000 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke="${INK}" stroke-width="${W}">
  <circle cx="820" cy="70" r="56" fill="#FF3EA5"/><circle cx="820" cy="70" r="56" fill="url(#ht)"/>
  <ellipse cx="820" cy="74" rx="96" ry="18" fill="none" stroke="#FFB000" stroke-width="6"/>
  <circle cx="230" cy="250" r="90" fill="#2DE2E6" fill-opacity="0.55"/><circle cx="230" cy="250" r="90" fill="url(#ht)"/>
  <circle cx="560" cy="40" r="20" fill="#FFB000"/><circle cx="560" cy="40" r="20" fill="url(#ht)"/>
</svg>`;
