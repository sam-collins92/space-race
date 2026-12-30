// SPEC §9 learning engine. Pure functions, so tests/tests.html can check them without the game.

export const RACE_LEN = 12;
export const NEW_PER_RACE = 3;
export const MAX_NEW = 6;
export const BRAKE = 10; // more than this many words in Box 1 → no new words
export const NEW_GAP = 3; // a new word's second riddle comes at least this many riddles later

// Days until due again, indexed by rank: 1–5 = boxes, 6 = Mastered.
const DAYS = [0, 0, 1, 2, 4, 7, 14];

// Dates are local calendar days ("YYYY-MM-DD"), which also compare correctly as strings.
export function isoDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}

export const rank = (p) => (p.mastered ? 6 : p.box);

// p is the word's saved progress, or undefined for a brand-new word (which starts in Box 1).
export function answer(p, correct, today) {
  p ??= { box: 1, due: today, mastered: false, timesWrong: 0, lastWrong: null };
  const r = correct ? Math.min(6, rank(p) + 1) : Math.max(1, rank(p) - 1);
  return {
    ...p,
    box: Math.min(r, 5),
    mastered: r === 6,
    due: correct ? addDays(today, DAYS[r]) : today,
    timesWrong: p.timesWrong + (correct ? 0 : 1),
    lastWrong: correct ? p.lastWrong : today,
  };
}

// SPEC §10: Box 1 → riddle 1, Box 2–3 → riddle 2, Box 4+ → riddle 3, falling back to the highest available.
export function riddleFor(word, p) {
  const r = p ? rank(p) : 1;
  const level = r >= 4 ? 3 : r >= 2 ? 2 : 1;
  return word.riddles[Math.min(level, word.riddles.length) - 1];
}

// Returns the 12 word ids of one race, in order.
export function composeRace(words, progress, today) {
  const met = words.filter((w) => progress[w.id]);
  const unseen = words.filter((w) => !progress[w.id]);
  const inBox1 = met.filter((w) => rank(progress[w.id]) === 1).length;
  const byPriority = (a, b) => rank(progress[a.id]) - rank(progress[b.id]) || progress[a.id].due.localeCompare(progress[b.id].due);
  const due = met.filter((w) => progress[w.id].due <= today).sort(byPriority);
  const notDue = met.filter((w) => progress[w.id].due > today).sort(byPriority);

  let nNew = inBox1 <= BRAKE ? NEW_PER_RACE : 0;
  const reviews = [...due, ...notDue].slice(0, RACE_LEN - 2 * nNew);
  // Early races: top up with more new words (each still needs 2 slots).
  nNew += Math.max(0, Math.min(MAX_NEW - nNew, Math.floor((RACE_LEN - 2 * nNew - reviews.length) / 2)));
  return arrange(unseen.slice(0, nNew).map((w) => w.id), reviews.map((w) => w.id));
}

// Places each new word early, its repeat NEW_GAP riddles later, and reviews in the gaps.
function arrange(newIds, reviewIds) {
  const firsts = [...newIds], rest = [...reviewIds], repeats = [], out = [];
  while (out.length < RACE_LEN) {
    const i = out.length;
    if (repeats.length && repeats[0].at <= i) out.push(repeats.shift().id);
    else if (firsts.length) { const id = firsts.shift(); repeats.push({ id, at: i + NEW_GAP }); out.push(id); }
    else if (rest.length) out.push(rest.shift());
    // shortcut: with almost no words met (e.g. the first race abandoned after 1–2 answers) a repeat may come early or a word may play 3 times; fine while there are far more words than one race needs.
    else if (repeats.length) out.push(repeats.shift().id);
    else out.push(out[Math.max(0, i - NEW_GAP - 1)]);
  }
  return out;
}

// SPEC §12: riddle positions that get a Funkspruch after the answer: the first appearance of every
// new word (not yet in progress at race start), plus one random review word from Box 1–2 in this race.
export function speakingSlots(ids, progress) {
  const slots = new Set(ids.flatMap((id, i) => (!progress[id] && ids.indexOf(id) === i ? [i] : [])));
  const [review] = shuffle([...new Set(ids.filter((id) => progress[id] && progress[id].box <= 2))]);
  if (review) slots.add(ids.indexOf(review));
  return slots;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// SPEC §10 picture choices: the answer plus 2 others, preferring met words from the same theme.
// Words that could also fit the riddle, or be mixed up with each other (notWith in the content files), are never shown together.
export function pickChoices(word, words, progress) {
  const others = words.filter((w) => w !== word);
  const met = others.filter((w) => progress[w.id]);
  const tiers = [met.filter((w) => w.theme === word.theme), met, others.filter((w) => w.theme === word.theme), others];
  const picked = [];
  const clash = (w) => [word, ...picked].some((p) => p.emoji === w.emoji || p.notWith?.includes(w.id) || w.notWith?.includes(p.id));
  for (const tier of tiers) {
    for (const w of shuffle(tier)) {
      if (picked.length < 2 && !clash(w)) picked.push(w);
    }
  }
  return shuffle([word, ...picked]);
}

// SPEC §11: the English for a tapped word in this word's riddle. Undefined for the riddle's own answer, and for animal
// sounds, which are on no hint list. The packs translate a few words differently ("Seiten": sides / pages), each to fit
// its own riddles, so the riddle's own pack is asked first.
export function hintFor(tapped, word, packs) {
  const key = tapped.toLowerCase();
  if (key === word.word.toLowerCase()) return undefined;
  const own = packs.find((p) => p.words.includes(word));
  return [own, ...packs].map((p) => p.hints[key]).find(Boolean);
}

// SPEC §18 progress report: mastered words, words in each box, and the 10 most-missed words.
export function progressReport(words, progress) {
  const met = words.filter((w) => progress[w.id]);
  return {
    mastered: met.filter((w) => progress[w.id].mastered).length,
    boxes: [1, 2, 3, 4, 5].map((b) => met.filter((w) => !progress[w.id].mastered && progress[w.id].box === b).length),
    missed: met.filter((w) => progress[w.id].timesWrong).sort((a, b) => progress[b.id].timesWrong - progress[a.id].timesWrong).slice(0, 10),
  };
}
