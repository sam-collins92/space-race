export async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path + ' ' + res.status);
  return res.json();
}

// SPEC §14: in number order; new words are introduced pack by pack. sw.js must list the same files.
export const PACK_FILES = ['content/de/pack1.json', 'content/de/pack2.json'];

// Returns one result per SPEC §20 content check, so tests.html can list them.
export function checkContent(pack) {
  const words = pack.words || [];
  const bad = (f) => words.filter(f).map((w) => w.id);
  const ids = words.map((w) => w.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  const emoji = words.map((w) => w.emoji);
  return [
    { name: 'Content file has words', fails: words.length ? [] : ['no words'] },
    { name: 'Every word has 1–3 riddles', fails: bad((w) => !Array.isArray(w.riddles) || w.riddles.length < 1 || w.riddles.length > 3) },
    { name: 'Every riddle ends in "?"', fails: bad((w) => (w.riddles || []).some((r) => !String(r.de).trim().endsWith('?'))) },
    { name: 'Every emoji is present', fails: bad((w) => !String(w.emoji || '').trim()) },
    { name: 'Every id is unique', fails: dupes },
    { name: 'No emoji is used twice', fails: bad((w) => w.emoji && emoji.indexOf(w.emoji) !== emoji.lastIndexOf(w.emoji)) },
  ];
}
