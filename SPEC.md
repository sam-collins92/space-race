# SPEC.md – Space Race (Version 1)

This is the single source of truth for what to build. `CLAUDE.md` sets the working rules, and `STAGES.md` sets the build order. Anything that isn't described here is out of scope (see section 19).

---

# Part A – Foundations

## 1. Purpose and player

- **Player:** a 7-year-old English-speaking boy, a beginner in German, who prefers riddles to action and plays Mario Kart. He reads English.
- **Core idea:** a space rocket race powered by German riddles. Each riddle is read aloud in German, and he answers by tapping 1 of 3 pictures. A correct answer fires his rocket forward. His own drawn items add strategy, mystery boxes add surprise, a salvageable wreck adds risk, and a star bank (the Sternenbank) that pays interest rewards patience.
- **Success:** he chooses to play 10–15 minutes on most days. After about 3 months he understands and can say about 300 German words. He sees it as *his* game.
- **Learning priorities:** listening and pronunciation over spelling (he never types). Words are learned in theme blocks, through context. Words he has learned keep coming back for review.

## 2. Hard constraints

1. **Zero ongoing cost.** No paid services, accounts, servers or app store.
2. **An installable web app** (a website that installs to the iPad Home Screen from Safari). It runs full-screen and works fully offline after the first load.
3. **iPad, landscape only, touch only.** If the iPad is held upright, show a friendly "Turn your iPad sideways 🔄" screen.
4. **Plain web files.** No build step, frameworks or dependencies (see `CLAUDE.md`).
5. **Hosted on GitHub Pages** from a **public** repository. No personal data anywhere.
6. **Original names and art only.** Visual inspiration comes from Arcane and Spider-Verse, but nothing is copied (see section 15).
7. **German only for now,** but all learning content lives in `content/de/` and all English interface text lives in `content/ui-en.json`. A future language would be a new `content/<language>/` folder with no game-code changes.

## 3. Screens and flow

```
First launch:  PIN setup → Spiel beginnen → Missionsbriefing → Hangar (home)
Every launch:  Hangar (home)
Hangar ──► Race → Results → Hangar
       ──► Sternenbank (bank)        ──► back to Hangar
       ──► Sternbild (constellation) ──► back to Hangar
       ──► Shop (inside the Hangar)
       ──► ⚙️ Parent area (PIN)      ──► back to Hangar
Daily race cap reached: the Race button shows "Die Rakete lädt auf!" with the subtitle "Your rocket is recharging – come back tomorrow!"
```

| Screen | Contents |
|---|---|
| **PIN setup** | For the parent. Enter a 4-digit PIN twice. Warning text: "Write this PIN down. If you forget it, the only fix is to reinstall the game, which erases all progress." |
| **Spiel beginnen** | Shown once, just before the Missionsbriefing: only a big "Spiel beginnen" (start game) button. Nothing is spoken. Its tap lets the iPad speak the briefing's first line as soon as it appears. |
| **Missionsbriefing** | Shown once, before the first race. Mission control speaks 6 short German lines with English subtitles (from the content file), each with a matching picture (line 1, mission control, shows the app icon's rocket). Has a "Weiter ▶" (next) button. |
| **Hangar (home)** | His rocket with its orbiting items, his Sterntaler balance, a large **Race** button (opens Track select), buttons for Sternenbank, Sternbild and Shop, and a **"Space Dock"** button (where he chooses, buys, sells and upgrades ships). A small ⚙️ in a corner opens the parent area. A 🔋 reminder appears when a fitted module has 1 race of energy left or is empty (section 23); tapping it opens the Space Dock. |
| **Track select** | Opens after tapping Race. The 4 tracks (section 24) as large cards with their German names and a preview of their background. The last-used track is preselected, so one tap on **"Los!"** starts the race. Locked tracks are dimmed with a 🔒 and show what unlocks them, with progress (for example "Finish 10 races: 4/10" or "Perfect races in a row: 1 / 3"). ◀ back to the Hangar. |
| **Space Dock** (ships) | All 9 ships in 3 rows, one per tier (section 21), as glowing line art. **Owned ships:** tap to fly it (a short confirmation and a "ZISCH!"). **Locked ships:** dimmed, with a 🔒 and either their price with a "Buy" button or their unlock condition with progress. The ship he flies shows its **upgrade slots**; tapping a slot opens his module store to fit or remove a module, and each fitted active module shows its energy, plus a 🔋 "Recharge" button in a warning colour once it has 1 race left or is empty. Bought ships show "Sell", whether or not he is flying them (section 21). |
| **Race** | Top 40%: the race track (comic effects allowed). Bottom 60%: the calm riddle area (riddle text, 🔊 replay, 3 picture buttons, and a small "Quit race" button in the corner). |
| **Quit race** | Asks "Quit this race?" with "Keep racing" and "Quit race". Quitting returns to the Hangar; the race can't be resumed, and it **doesn't count** towards the daily race limit. Answers already given still count for learning, and Sterntaler and items already won are kept. |
| **Speaking step (Funkspruch)** | Appears as an overlay during the race (see section 12). |
| **Results** | Finishing place (1st/2nd/3rd), Sterntaler earned minus what this race's hints cost, any new stars. A "Zurück zum Hangar" (back to the hangar) button. |
| **Sternenbank** | A vault of glowing coins, the balance, and a list of the last 7 interest payments with their day (or what a race today would pay). Explains in English: "The bank pays you 10% each day you race!" |
| **Sternbild** | **One page per word pack.** Page 1 is the existing Pack 1 star map, **unchanged**: each theme is one original picture (Farben: a rainbow, Zahlen: a rocket, Körper: a waving astronaut, Natur: a shooting star, Tiere: a sitting cat) whose faint outline shows from the start; each mastered word lights its star, and the lines between lit stars light up, so the pictures fill in over time. Page 2 does the same for Pack 2's 5 themes with new original pictures (Im Weltall: a ringed planet, Fahrzeuge: a car, Essen: an apple, Kleidung: a crown, Zuhause: a house). Tapping a star shows the emoji and speaks the word with its article. **Moving between pages:** swipe left or right, **and** ◀ ▶ buttons, with page dots (● ○). Each page shows its own count ("⭐ 34 / 51", "⭐ 0 / 88"); the Hangar shows the overall total. |
| **Shop** | Two sections: **Items** (the 3 unlockable items, each with his drawing, its price and a "Buy" button; bought items say "Unlocked ✓") and **Modules** (the 6 modules of section 22, each with an icon, a one-line effect, its price and whether it needs energy). Ships are bought in the Space Dock. |
| **Parent area** | See section 18. |

All buttons are icon plus text. There are no text-only buttons.

---

# Part B – The game

## 4. Race rules

- **Racers:** his rocket plus **2 computer rivals.** Rivals can fire back, within strict limits (see "Rivals fire back" below).
- **Length:** exactly **12 riddles.** After riddle 12 the race ends, and places are ranked by distance. **Ties go to the player.**
- **Movement:** a correct answer moves him **+1 step**, or more with items (section 5). A wrong answer moves him 0 steps (his rocket "coasts").
- **Rival movement:** after each riddle, each rival moves +1 with probability `p`:
  - base `p = 0.7`
  - **catch-up rule:** if the rival is **2 or more steps ahead** of him, `p = 0.5`; if it is **2 or more steps behind**, `p = 0.85`.
  - A rival hit by an item skips its next move(s) instead.
- **Track display:** the 3 rockets on horizontal lanes. The finish line appears near the end, and rocket positions are scaled to the expected race length. The lanes are always straight; the **scenery around them changes each race** (different planets, colours and space features), all in the style of section 15. The track is full of motion (moving stars, speed lines, flickering engine flames), while the riddle area stays calm. After the last riddle, the rockets fly over the finish line in finishing order.
- **A wrong answer is never punished beyond coasting:** the correct picture is highlighted, the iPad speaks the spoken answer, and the race continues.

**Rivals fire back (never overwhelming):**
- **Effect of a hit:** his rocket sputters ("KNATTER!") and **drops back 1 step** (never below 0). A hit **never** cancels or reduces the reward of a correct answer.
- **Warning:** a blinking ⚠️ appears on the rival's rocket **one riddle before** it fires. The hit lands after the next riddle is answered. The shot is shown as an asteroid or missile using his drawings.
- **A rival may only start a warning when all of these are true:**
  1. the rival is **behind him** in distance;
  2. this rival **hasn't fired yet** in this race (so at most 2 hits per race);
  3. **at least 3 riddles** have passed since the last hit from any rival;
  4. the hit would land **no later than after riddle 10** (no hits during the last 2 riddles);
  5. a random check succeeds with **25%** probability.
- These numbers are named constants next to the economy values.

## 5. Items

| Item | Version 1 source | Effect |
|---|---|---|
| Rocket booster | Mystery box | His **next 1** correct answer moves **+2** |
| Triple boosters | Mystery box | His **next 3** correct answers move **+2** each |
| Asteroid | Mystery box | The rival **directly ahead** of him skips its next move (none ahead: the rival nearest behind) |
| Distraction satellite | Mystery box | **All** rivals skip their next move, and their lanes blur for one riddle |
| Double boosters | Shop unlock, then mystery box | His **next 2** correct answers move **+2** each |
| Rapid missile shooter | Shop unlock, then mystery box | Each rival **ahead** of him skips its next move, one hit after another as in his sketch (none ahead: the nearest rival) |
| Takeaway satellite | Shop unlock, then mystery box | All rivals skip their **next 2** moves (they "sputter") |
| Fuel boost | **Only from the Wreck** (section 7) | Instantly **+3 steps.** It is never held or bought |

- **Orbit:** up to **3 held items** circle his rocket, in the Hangar and in races. **Items carry over between races.**
- **Using an item:** tap it in the orbit between riddles. A short English label confirms, for example "Rocket booster! Next answer counts double."
- **Booster effects don't stack:** using a booster while another is active replaces it.
- Shop items enter the mystery-box pool **only after they're bought.**

## 6. Mystery boxes

- A box sits on the track at **riddles 4, 8 and 12.** The riddle at that point "opens" it.
- **Correct answer:** the box opens and gives 1 random item from the unlocked pool. **Wrong answer:** the box drifts past.
- **Catch-up weighting:** if he is in **last place**, 70% chance of a booster-type item (Rocket booster, Triple boosters, Double boosters); if he is in **first place**, 70% chance of a rival-slowing item; otherwise every item is equally likely.
- **Orbit full:** the box gives **+5 Sterntaler** instead.

## 7. The Wreck (das Wrack)

- It appears in **50% of races** (random), at one random riddle position from {2, 3, 5, 6, 7, 9, 10, 11}, so never on a box position.
- Before that riddle, a choice screen shows: "Das Wrack! Fly past or salvage?" with two big buttons.
  - **Fly past:** the normal riddle follows.
  - **Salvage:** a **harder riddle** replaces it: a word from Box 1–2 (most-missed first), using its highest riddle level. **Correct:** a Fuel boost (+3 steps) with the comic word "ZISCH!". **Wrong:** **−1 step** (never below 0) with "KNATTER!" as his rocket sputters.

## 8. Economy

All values are **starting values, to be tuned after testing.** They live as named constants in one place at the top of the game code.

| What | Value |
|---|---|
| Race earnings | **2** Sterntaler per correct answer, plus a place bonus: 1st **+10**, 2nd **+5**, 3rd **+0**. A race with **no correct answers earns nothing,** whatever the place. Wreck salvage and mystery-box riddles count like any other riddle. The Results screen shows the breakdown, for example "8 correct × 2 = 16, 2nd place +5", and ", hints −3" if he used paid hints. The hints are taken off these race earnings, never off the bank, and **the race total is never below 0** |
| Speaking step | **+1** per recording |
| Mystery box with full orbit | **+5** |
| **Sternenbank interest** | When the **first race of a calendar day** finishes, the bank pays **10% of the balance** (rounded down), **capped at 50 per day.** No interest on days without a race, and **nothing is ever deducted** |
| Shop prices | Double boosters **150**, Rapid missile shooter **300**, Takeaway satellite **500** |

- **All Sterntaler live in the Sternenbank,** so his balance is his savings. Spending lowers the balance, and therefore tomorrow's interest. That trade-off is the lesson.
- **Interest is shown only in the Sternenbank,** never on the Results screen.

---

# Part C – Learning engine

## 9. Review boxes and race composition

**Boxes:** every introduced word sits in Box 1–5 or is ⭐ Mastered.

| Box | Due again after |
|---|---|
| 1 | Next race |
| 2 | 1 day |
| 3 | 2 days |
| 4 | 4 days |
| 5 | 7 days |
| ⭐ Mastered | 14 days (refresh, forever) |

- **Correct answer:** move up one box (a correct answer in Box 5 means Mastered, plus a new star). Set the due date to today plus the new interval.
- **Wrong answer:** move down one box (minimum Box 1; a Mastered word goes to Box 5). The word is due next race.
- **Only the word being asked about moves.** Words that appear in a riddle without being asked about are never tracked.
- Days are **calendar days on the iPad's clock.**

**Choosing a race's 12 riddles:**
1. **New words:** if **10 or fewer words** sit in Box 1, add **3 new words**; otherwise add **0** (the brake). New words are taken in content-file order (the current theme block, then the next).
2. **Every new word appears twice:** once when it's introduced, and again **at least 3 riddles later.**
3. **Fill the remaining slots with review words** that are due, lowest box first, then most overdue.
4. **Not enough due words:** fill with not-yet-due words from the lowest boxes.
5. **Still not enough (early races):** add more new words, each still appearing twice, up to **6 new words** in a race.
6. **The Wreck's harder riddle** and **mystery-box riddles** use whichever word sits in that slot.

## 10. Riddle levels

Each word has 1–3 riddles (Riddle 1 is always the simplest).

| Word's box | Riddle used |
|---|---|
| Box 1 (including a brand-new word) | Riddle 1 |
| Box 2–3 | Riddle 2 |
| Box 4, Box 5, Mastered | Riddle 3 |

If a word has fewer riddles than the level asks for, use its highest available riddle.

**Picture choices:** 3 buttons in random order: the correct emoji and 2 others. The 2 others come from **other words in the same theme that he has already met**. If there aren't enough, use any word he has met; if there still aren't enough, use any word in the same theme. **Never use a word from the correct word's `notWith` list** (section 14), not even as a fallback, and never two wrong pictures that are on each other's list.

## 11. Tapping words (hints)

- The riddle text is shown large. **Every word is tappable.**
  - **Any word** except the two kinds below, whether he has met it or not: the iPad speaks it, and a small bubble shows its English hint for 3 seconds. Hints come from the packs' hint lists (the riddle's own pack first), matched case-insensitively.
  - **The riddle's own answer word:** the iPad speaks it, but never shows a hint.
  - **Hint cost:** hearing a word is always free. The English bubble costs: each race has **3 free hints**; after that, each hint takes **1 Sterntaler off this race's earnings** (section 8), shown in the bubble as "−1" and a coin. Tapping a word whose hint he already saw in this race is free. **A hint is never refused.** Quitting the race costs nothing.
  - **Hint counter:** a pill-shaped box at the top right of the riddle area, similar to the race's score box but quieter, and always the same size. An amber 💡 with the free hints left (3, 2, 1, 0), then a pink 💡 with the total Sterntaler this race's hints cost (−1, −2, …).
  - **An animal sound** (*Wau wau, Muh…*): the iPad speaks it.
- **English never appears anywhere else in the learning flow,** except the Missionsbriefing subtitles.

## 12. Speaking step (Funkspruch)

**When:** at the **first appearance of every new word,** and for **1 review word per race** (a random word from Box 1–2, if one exists). It is **required**: there's no skip button.

**Flow (overlay over the race):**
1. Show the big emoji and the word with its article, for example "das Schaf". The iPad says it. **Straight after the word, the microphone opens and warms up** (not earlier: an open microphone changes the loudness of the iPad's voice).
2. A big 🎙️ button reads "Say it!". It appears once the microphone is ready (after 3 seconds of warm-up at the latest). **Tapping it starts the recording and a visible countdown ring at once,** with no waiting or greyed-out button. The countdown lasts **3 seconds**; recording runs on for half a second after it, so the end of the word isn't cut off.
3. Automatic **Compare:** the iPad says the word, then his recording plays back.
4. Buttons: 🔁 "Hear both again" and ▶ "Weiter" (continue). **+1 Sterntaler** with "KLING!".

- **The microphone closes as soon as the recording ends,** before the iPad speaks again. It records only from the tap on.
- **The recording is kept in memory only.** It is discarded when the overlay closes and is never saved or sent.
- **Microphone permission denied or unavailable:** steps 2–3 become "Say it out loud! 🗣️" plus a 🔊 replay button, with **no Sterntaler.** The game must never block or crash.
- The iPad may ask for microphone permission again on each launch. That is expected and must not break anything.

## 13. German voice

- Use built-in speech with a German voice: prefer `de-DE` voices whose name suggests higher quality ("Enhanced", "Premium"), otherwise any `de-DE`, otherwise any `de-*`.
- **Speech speed:** slow (rate 0.8, the default) or normal (rate 1.0), set in the parent area.
- **No German voice found:** show a parent-facing message with the instruction from section 18 for installing one. The game stays playable with text only.
- Speech always waits until the previous speech has finished, so nothing overlaps.

---

# Part D – Content and look

## 14. Content files

- **`content/de/pack1.json` and `content/de/pack2.json`** are supplied (already reviewed). **Do not edit them.** Pack 2 adds 88 words in 5 themes (blocks 3–7), introduced after Pack 1 in file order. Structure:
  ```
  { "pack": 1, "language": "de",
    "words":   [ { "id", "word", "article", "emoji", "block", "theme", "spoken", "riddles": [ {"de","en","say"?}, … ], "notWith"? } ],
    "hints":   { "<word as written, lower-case key>": "<English>" },
    "sounds":  [ {"de","en"} ],
    "briefing":[ {"de","en"} ] }
  ```
  - The `en` fields of riddles are for reviewers only and **must never be shown in the game.**
  - Word `id` is stable. Progress is stored by `id`, never by position.
  - **`say` (optional, per riddle):** the spoken answer for that riddle, used instead of the word's `spoken`, for example "Eine Nase!" where *eins* must match the noun. Used after a tap on the answer and when a wrong answer reveals it.
  - **`hints`** has an entry for every word that appears in a riddle, plural forms included, but not for animal sounds.
  - **`notWith` (optional, per word):** a list of word `id`s that must never be shown as a picture choice together with this word, because they could fit the same riddle (for example planet and Earth).
  - Pack 2's `sounds` and `briefing` lists are empty; Pack 1's are used.
- **`content/ui-en.json`:** all English interface text (buttons, labels, messages). Write it from this spec.
- **Word packs are built into the game** (no downloading). Further packs are more `packN.json` files in the same format, loaded in number order, without touching existing progress.

## 15. Visual design

- **Palette:** background deep night blue `#0B1433` with soft, sparse stars (not pure black). Neon accents: magenta `#FF3EA5`, cyan `#2DE2E6`, amber `#FFB000`. Text is near-white `#F4F6FF`.
- **Comic style (Spider-Verse inspired):** thick dark ink outlines on rockets and planets, halftone-dot shading (a repeating dot pattern), and a brief **colour-offset effect** (colour layers slightly misaligned) on impacts and boosts only. **Animation is smooth** (normal frame rate).
- **German comic words** burst briefly on the track: **ZISCH!** (boost), **BUMM!** (asteroid or missile hit), **KNATTER!** (sputter), **KLING!** (coins), **SUPER!** (correct answer streak of 3).
- **Where effects are allowed:** on the race track, the Results screen and reward moments only. **The riddle area stays calm:** a plain dark panel, large text, large pictures, no effects.
- **His drawings:** item images are in `art/items/` with these exact file names: `rocket-booster.png`, `triple-boosters.png`, `double-boosters.png`, `asteroid.png`, `distraction-satellite.png`, `rapid-missile-shooter.png`, `takeaway-satellite.png`, `fuel-boost.png`. Display them as **glowing line art**: invert the colours (pencil on white becomes light on dark), blend them onto the dark background, then add a neon glow tint. **If a file is missing,** show a **code-drawn version of that item** in the game's art style (for example, a glowing fuel canister for the Fuel boost). As soon as the drawing is uploaded, it automatically takes over.
- **Item drawings are retraced by the owner** and uploaded as PNG files (dark lines on white, roughly 512×512 pixels). The code-drawn item versions are only a safety net.
- **Rockets (his drawings):** the files `art/rockets/rocket-1.png` to `rocket-6.png` (any that exist, retraced by the owner) are shown with the same glowing line-art treatment. So they don't look hollow, the **inside of each outline is filled** with a soft glow in the racer's colour and **very fine dots.** The code-drawn rockets are filled the same way and use the same line thickness as his drawings. If a drawing's outline has a gap too big to close, it stays hollow rather than the fill leaking out.
  - **His rocket** is the one he picked on the Space Dock screen. By default it's `rocket-1`, or the first code-drawn rocket if there are no drawings.
  - **The 2 rivals** use 2 *other* rockets, picked at random each race: his drawings first, then code-drawn rockets to fill any gap.
  - **The glow colour always identifies the racer:** his rocket is cyan, the rivals are magenta and amber, whichever drawing they use.
  - **Fallback:** provide 3 original code-drawn rockets, so that a race always has 3 different rockets.
- **Everything else is original artwork drawn in code (SVG),** in one consistent style: the palette above, one shared ink-outline thickness, halftone shading, and bold simple shapes with little fine detail. Create each piece in the stage where it first appears:

  | Where | Artwork |
  |---|---|
  | Race | 3 code-drawn fallback rockets, code-drawn fallback versions of all 8 items (used only when a drawing is missing), track lanes, finish line, mystery box, the Wreck, planets and space background, ⚠️ warning marker, rival shots (using the asteroid and missile drawings) |
  | Hangar | Hangar interior, 3-slot orbit ring |
  | Economy | Sterntaler coin, Sternenbank vault, Shop counter |
  | Progress | Star constellation map, star icon |
  | Other | App icon (its rocket also stands for mission control in the Missionsbriefing), PIN keypad |

- The owner reviews the art at each stage. Design feedback such as "chunkier" or "less detail" is applied to the shared style so that all pieces stay consistent.
- **Emoji:** shown large, with a soft neon outline glow so they match his drawings.
- **Articles:** *der* blue `#4DA3FF`, *die* red `#FF5A5A`, *das* green `#3DDC84`, shown as a small coloured dot **plus the article text.** Colour is never the only signal.
- **Layout:** landscape. Touch targets are **at least 88×88 CSS pixels** (about 2 cm) with generous spacing. Riddle text is **at least 28 px.**
- **Wrong-answer feedback** is gentle: a soft wobble and the correct picture highlighted. No red flashes and no harsh sounds.

## 16. Sound

- **Effects only, no music.** They are generated in code with the browser's audio engine (Web Audio), so there are no sound files: whoosh (boost), soft plink (coin), sputter, gentle chime (correct), soft low tone (wrong).
- Effects never play while German speech is playing.
- A mute option isn't needed in version 1, because the iPad's own volume and silent switch apply.

---

# Part E – Housekeeping

## 17. Saving progress

- **Where:** `localStorage` under the key `spacerace.save`, as one JSON object, now `"version": 2`.
- **Upgrading a version 1 save (must never lose progress):** keep everything (words, boxes, stars, Sterntaler, item unlocks, orbit items, settings, PIN). Give him the 3 Starter ships. If his chosen rocket is no longer owned, switch him to `rocket-1`. Start the new counters (wins, races finished) from any matching numbers the save already has, otherwise from 0. Keep a copy of the version 1 save under `spacerace.save.v1` before upgrading.
- **What:** PIN (stored as a hash, never as plain text), settings, chosen rocket, owned ships, owned modules and which ship slot each is fitted to, each module's energy, owned tracks, last-used track, wins and races-finished counters, the count of perfect races in a row (section 24), hints used in the current race, Missionsbriefing seen, Sterntaler balance, last interest payments, shop unlocks, orbit items, races played today and their date, and per-word progress (`id → {box, due, mastered, timesWrong, lastWrong}`).
- **When:** after every riddle answer and every purchase, so quitting mid-race loses at most the race in progress (an unfinished race is simply abandoned).
- **If the save is missing or unreadable:** start fresh, and never crash. If it is unreadable, keep a copy under `spacerace.save.broken` before starting fresh, so data isn't silently destroyed.
- The parent area states plainly: "Progress is stored only on this iPad. Deleting the game deletes progress."

## 18. Parent area

**Lock:** the ⚙️ button asks for the 4-digit PIN. A wrong PIN shows "Wrong PIN" with no lockout. There is no recovery other than reinstalling the game (stated in the PIN setup warning).

**Settings:**

| Setting | Details |
|---|---|
| Races per day | 1 / 2 / 3 / 4 / 5 / Unlimited (default **3**) |
| Speech speed | Slow (default) / Normal |
| Word packs | Lists "Pack 1 – 51 words – installed" and "Pack 2 – 88 words – installed". No download controls |
| Progress report | Words mastered, words in each box, his **10 most-missed words** (emoji, word, times wrong), races played |
| Change PIN | Choose a new 4-digit PIN (entered twice), with the same warning as PIN setup. Progress and settings are kept |
| Reset progress | Erases all game progress (Sterntaler, unlocks, words, stars) but **keeps the PIN and settings.** Needs two confirmations: "Are you sure?", then type **RESET** |

**One-off help text** in the parent area: "For the best German voice: on the iPad, open Settings → Accessibility → Spoken Content → Voices → German, and download an 'Enhanced' voice." Mark this as *may vary by iPadOS version*.

## 19. Out of scope for version 1

Don't build: cosmetics or rocket paint, word-pack downloading, other languages, a 3rd rival, dodging or any reflex play, hint-free "reward" bonuses, generated pictures for words (emoji only, see section 25), accounts, cloud backup or export, analytics, music, speech recognition or pronunciation grading, custom word editing, leaderboards, notifications, streaks, or any purchase with real money.

## 20. Self-checks

`tests/tests.html` runs in any browser and lists each check as ✅ or ❌. At minimum it covers:
- **Boxes:** moving up and down, Box 5 to Mastered, a wrong answer on a Mastered word goes to Box 5, Box 1 is the floor, due dates for each box.
- **Race composition:** always 12 riddles; each new word appears twice, at least 3 apart; the brake gives 0 new words when more than 10 words are in Box 1; early races hold at most 6 new words.
- **Riddle level** by box, including fallback for words with fewer riddles.
- **Picture choices:** 3 distinct options, exactly one correct, and the others from the same theme when possible; words on a `notWith` list never together (for example planet and Earth).
- **Economy:** race earnings (0 correct gives 0 in any place, 12 correct in 1st gives 34, 8 correct in 2nd gives 21); interest of 10% rounded down, the 50 cap, interest only once per day and only on race days, and no balance ever below 0.
- **Catch-up rule** values of `p`.
- **Rivals fire back:** never more than 1 shot per rival per race; at least 3 riddles between hits; no hit lands after riddle 10; a rival ahead of him never fires; a hit never takes him below 0; a correct answer on the same riddle still counts in full.
- **Content files:** every word has 1–3 riddles; every riddle ends in "?"; every emoji is present; every id is unique across all packs; no emoji is used twice across packs.
- **Hints:** 3 free per race, then 1 each; a repeat tap on the same word in a race is free; taken off the race's earnings, which never go below 0; never refused; every riddle word shows one, met or not, except the answer word and animal sounds; "Marienkäfer" shows "ladybird" in the riddle about its dots.
- **Ships:** starters can't be sold; selling the ship he's flying switches him to rocket-1; selling returns 50% (rounded down) and moves fitted modules back to storage; a ship never has more modules than slots.
- **Modules:** each module's effect (section 22); energy drops by 1 per finished race only while fitted; an empty module does nothing and is never removed; recharge sets 5.
- **Rival strength** per tier, including the catch-up offsets.
- **Tracks:** each twist (section 24); unlock conditions; earnings identical on every track.
- **Save upgrade:** a version 1 save becomes version 2 with all words, stars, Sterntaler and unlocks unchanged.

---

# Part F – Upgrade round 1: ships, modules, tracks

All numbers in this part are **starting values**, kept as named constants next to the economy values in section 8.

## 21. Ships

**9 ships in 3 tiers.** File names are `art/rockets/rocket-1.png` … `rocket-9.png`. Rockets 1–6 are the child's drawings. Rockets 7–9 are supplied line art (shuttle-inspired, racer, jet-inspired) and get the same glowing line-art treatment. Any missing file falls back to a code-drawn rocket, as in section 15.

| Tier | Ship | How he gets it | Upgrade slots |
|---|---|---|---|
| Starter | rocket-1 (his favourite), rocket-7 (shuttle-inspired), rocket-8 (racer) | **Free** from the start | 1 |
| Advanced | rocket-2, rocket-3 | **Bought:** 400 each | 2 |
| Advanced | rocket-4 | **Earned:** win 10 races | 2 |
| Elite | rocket-9 (jet-inspired flagship) | **Bought:** 1,200 | 3 |
| Elite | rocket-5 | **Earned:** master 50 words | 3 |
| Elite | rocket-6 | **Earned:** master 100 words | 3 |

- **Which drawing sits in which tier** is the owner's choice. The table is the default; the Stage 9 report must ask the owner to confirm or change it. Keep the assignment as one clearly named list in the code.
- **Earned ships unlock automatically** when the condition is met, with a celebration on the Results screen: "Neues Schiff freigeschaltet!" with the subtitle "New ship unlocked!" and "ZISCH!".
- **Selling:** only **bought** ships can be sold, for **50% of their price** (rounded down), after a confirmation ("Sell this ship for 200 Sterntaler?"). **Starter and earned ships can never be sold.** **If he sells the ship he's flying,** he flies rocket-1 (the first Starter ship) again. Modules fitted to a sold ship go back to his module store. A sold ship can be bought again at full price.
- **Rivals get stronger with his ship's tier,** so winning keeps depending on the German. The base `p` from section 4 becomes **0.70 (Starter), 0.725 (Advanced), 0.75 (Elite)**. The catch-up offsets stay relative to that base: if the rival is 2 or more steps ahead, −0.20; if it's 2 or more steps behind, +0.15.
- Rivals still use 2 *other* ships (any of the 9, owned or not), as in section 15.

## 22. Modules

**6 permanent modules,** each bought **once** in the Shop and kept forever. A module is **fitted** into a slot of the ship he's flying (Space Dock) and can be moved between ships freely. A module works only while fitted to the ship he's racing.

| Module | Type | Effect | Price |
|---|---|---|---|
| 📦 Cargo bay | Passive | Hold **4** items instead of 3 | 150 |
| 🛡️ Shield | Active | Blocks the **first rival shot** each race (the shot bounces off, "BUMM!", no step lost) | 200 |
| 🦾 Salvage claw | Active | Wreck salvage: the Fuel boost gives **+4** instead of +3, and a wrong salvage answer costs **0** steps instead of −1 | 200 |
| 🔥 Turbo engine | Active | Every **3rd correct answer in a row** gives **+1 extra step** (on the 3rd, 6th, 9th, 12th of an unbroken streak), with "SUPER!" | 250 |
| 📡 Lucky radar | Passive | A mystery box gives **2 items** with **25%** chance (the 2nd only if there's room; otherwise +5 Sterntaler as usual) | 250 |
| 🔫 Laser cannon | Active | **Once per race,** a 🔫 button on the track: the rival **directly ahead** skips its next move (none ahead: the nearest rival) | 350 |

## 23. Energy cells (running costs)

- **Active modules** (Shield, Salvage claw, Turbo engine, Laser cannon) have an energy cell holding **5 races.** A new module starts full.
- **Energy drops by 1 at the end of each finished race,** only while the module is fitted to the ship he raced. Quit races don't use energy.
- **Empty cell:** the module switches off. It **never breaks and is never removed.** It shows 🔋 until recharged.
- **Recharge:** **15 Sterntaler** fills the cell back to 5, from the 🔋 button in the Space Dock (only there). The button appears when the module has **1 race left** or is empty, in a warning colour. The Hangar then shows a reminder in the same colour: "Shield: 1 race left. Recharge it in the Space Dock!"; tapping it opens the Space Dock.
- **Passive modules** (Cargo bay, Lucky radar) never need energy.
- **Racing itself never costs anything.**

## 24. Tracks

The track is picked on the **Track select** screen after tapping Race (section 3). Each track has its own German name, background and **one rule twist**. Twists only change how often existing things happen.

| Track | Twist | Unlock |
|---|---|---|
| *Sternenstraße* (Star Road) | Standard rules (sections 4–7) | Open from the start |
| *Asteroidengürtel* (Asteroid Belt) | The Wreck appears in **every** race | **Earned:** finish 10 races |
| *Mondkrater* (Moon Crater) | **4 mystery boxes**, at riddles 3, 6, 9 and 12 | **Earned:** finish 3 perfect races in a row |
| *Kometenschweif* (Comet Tail) | On riddles **11 and 12**, the steps from a correct answer are **doubled** (boosters included) | **Earned:** master 30 words |

- **A perfect race** means all 12 riddles answered correctly **and** 1st place. The Wreck's salvage riddle counts as one of the 12. Races on different days count, as long as no other race is in between. A race that isn't perfect sets the count back to 0, and so does quitting a race.
- **Earnings are the same on every track.**
- **Backgrounds:** `art/tracks/sternenstrasse.jpg`, `asteroidenguertel.jpg`, `mondkrater.jpg`, `kometenschweif.jpg` (landscape scenes, supplied by the owner). **If a file is missing,** use the current code-drawn changing scenery. The 3 lanes, rockets and effects are drawn on top as now, and the riddle area stays calm.
- An earned track unlocks automatically, with "Neue Strecke freigeschaltet!" and the subtitle "New track unlocked!" on the Results screen.

## 25. Pictures for words

- **All words keep emoji** in this round.
- **Rule for later rounds (don't build now):** if an emoji proves confusing, a whole **theme** may switch to supplied pictures, never single words, so a set of 3 choices always has one consistent style.

## 26. Price overview

| Thing | Price or condition |
|---|---|
| Hints | 3 free per race, then 1 each |
| Item unlocks | Double boosters 150 · Rapid missile shooter 300 · Takeaway satellite 500 (unchanged) |
| Modules | 150 · 200 · 200 · 250 · 250 · 350 (section 22) |
| Recharge an active module | 15 (lasts 5 races) |
| Advanced ships | 400 · 400 · earned (win 10 races) |
| Elite ships | 1,200 · earned (master 50 words) · earned (master 100 words) |
| Tracks | *Mondkrater* earned (finish 3 perfect races in a row) · *Asteroidengürtel* earned (finish 10 races) · *Kometenschweif* earned (master 30 words) |
| Selling a bought ship | 50% back |
