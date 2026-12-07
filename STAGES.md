# STAGES.md – Build plan for Space Race (Version 1)

Build **one stage per session,** in order. Each stage must leave the game **working and testable on the iPad.** Every stage ends with a pull request titled `Stage N – <name>`, containing the plain-language report required by `CLAUDE.md` (section 1, point 5).

**Rules for every stage:**
- **Bump the version number** (for example `1.0` → `1.1`). It is shown small in a corner of the Hangar, and it's also the offline cache name. This is how the owner can see on the iPad that the new version has arrived.
- **Offline updates:** when a new version is published, the installed game must pick it up the next time it's opened with internet access (at most one extra relaunch). Don't build an update button.
- **Keep `tests/tests.html` green.** Add the checks for this stage (see `SPEC.md` section 20).
- **Don't build anything from a later stage,** even if it seems convenient.
- **Art check:** every stage that adds artwork lists each new piece in the report, so the owner can review it on the iPad (see `SPEC.md` section 15).

**What the owner pastes into Claude Code for each stage:**
> Read CLAUDE.md, SPEC.md and STAGES.md. Build Stage N only. Follow the working rules in CLAUDE.md, especially the plain-language report at the end.

---

## Stage 1 – Skeleton that installs and speaks
**Build:** the folder structure; `index.html`; the web app manifest (name "Space Race", landscape, an original rocket icon drawn in code and exported as PNG files); the service worker for offline use; the "turn your iPad sideways" screen; a placeholder Hangar showing the version number; loading `content/de/pack1.json`; and the German voice picker from `SPEC.md` section 13, with a test button that says *"Hallo! Ich bin Mission Control."*
**Done when:** the site loads with no errors, the content file loads, and `tests/tests.html` exists and runs the content-file checks.
**Test on the iPad:**
1. Open the web address in Safari → Share → Add to Home Screen. **Expected:** a rocket icon named "Space Race".
2. Open it from the Home Screen. **Expected:** full screen, no Safari bars, version number visible.
3. Tap the test button. **Expected:** a German voice says the sentence.
4. Turn on Airplane Mode and reopen the game. **Expected:** it still opens.
5. Hold the iPad upright. **Expected:** "Turn your iPad sideways 🔄".

## Stage 2 – Riddles and the learning engine (no race yet)
**Build:** the riddle area (`SPEC.md` sections 10–11): riddle text spoken automatically, a 🔊 replay button, 3 picture buttons, tappable words with English hint bubbles, and the spoken answer after each tap. Also the full learning engine (section 9): boxes, due dates, the 12-riddle race composition, the brake, new words shown twice, and riddle level by box. Plus saving (section 17). A temporary "Practice 12 riddles" button in the Hangar runs one set of 12 riddles, then returns.
**Done when:** all learning-engine and saving self-checks pass.
**Test on the iPad:**
1. Play 12 riddles. **Expected:** German is spoken, tapping a hint word shows English, a wrong answer highlights the right picture and speaks it.
2. Close the game fully and reopen it. Play again. **Expected:** it continues with new and review words instead of starting over.
3. Open `<web address>/tests/tests.html` in Safari. **Expected:** all ✅.

## Stage 3 – The race
**Build:** the race track with his rocket and 2 rivals (`SPEC.md` section 4, excluding "Rivals fire back"); movement; the catch-up rule; the Results screen; the daily race cap with the recharge message; the Missionsbriefing on first launch; the **Choose your rocket** screen and the rocket rules (`SPEC.md` section 15); the visual design of section 15 (palette, ink outlines, halftone, colour offset on boosts, German comic words, smooth animation, the calm riddle area); and sounds (section 16). The Race button replaces the practice button.
**Done when:** the race and catch-up self-checks pass.
**Test on the iPad:**
1. First launch after this update shows the Missionsbriefing. **Expected:** 6 German lines with English subtitles.
2. Race. **Expected:** correct answers move his rocket, wrong ones make it coast, rivals move, and the finishing place is shown.
3. Play 3 races. **Expected:** the 4th is blocked with "Die Rakete lädt auf!".
4. **Look and feel:** does the track feel lively while the riddle area stays calm? (Owner's design judgement.)
5. **Choose your rocket:** in the Hangar, tap "Choose your rocket". **Expected:** his drawn rockets as glowing line art. Pick one and race. **Expected:** his pick glows cyan, and the 2 rivals use 2 *other* rockets (magenta and amber).
6. **Art check:** rockets, track, finish line, background and mission control.

## Stage 4 – Speaking step (Funkspruch)
**Build:** `SPEC.md` section 12 in full, including the denied-microphone path.
**Done when:** the speaking-step selection self-checks pass (new words always included, 1 review word per race).
**Test on the iPad:**
1. Race until a new word appears. **Expected:** the Funkspruch overlay; the iPad asks for microphone permission; after tapping 🎙️ there's a 3-second countdown, then the iPad's voice and his voice play back.
2. Tap "Hear both again". **Expected:** both play again.
3. In iPad Settings, turn microphone access off for the game, then race. **Expected:** "Say it out loud! 🗣️" appears and the game carries on normally.

## Stage 5 – Items, mystery boxes, the Wreck and rivals firing back
**Build:** `SPEC.md` sections 5, 6 and 7, plus "Rivals fire back" from section 4. The orbit of up to 3 items, carried between races. His drawings from `art/items/` shown as glowing line art, with code-drawn versions for any missing files (`SPEC.md` section 15).
**Done when:** the item, mystery-box, Wreck and rival-limit self-checks pass.
**Test on the iPad:**
1. Answer the riddle at a mystery box correctly. **Expected:** an item appears in the orbit, shown with his drawing (or a code-drawn version if the drawing isn't uploaded yet, as with the Fuel boost).
2. Tap an item. **Expected:** its effect happens and is explained in one short English line.
3. Over several races, meet the Wreck. **Expected:** the "Fly past or salvage?" choice; salvaging gives a harder riddle.
4. **Expected over a few races:** a ⚠️ appears on a rival before it fires; at most 2 hits per race; never in the last 2 riddles.

## Stage 6 – Sterntaler, Sternenbank, Shop and Sternbild
**Build:** `SPEC.md` section 8 (earnings, daily interest, cap), the Sternenbank screen, the Shop with the 3 unlockable items, and the Sternbild constellation (section 3).
**Done when:** the economy self-checks pass.
**Test on the iPad:**
1. Finish the first race of the day. **Expected:** Sterntaler for the finishing place, plus "+N Sterntaler interest" (from the second day onwards, once there's a balance).
2. Open the Sternenbank. **Expected:** the balance and the "10% each day you race" explanation.
3. Buy an item when it's affordable. **Expected:** the balance drops, the item shows "Unlocked ✓", and it can now appear in mystery boxes.
4. Open the Sternbild. **Expected:** stars for mastered words (it may be empty at first, since mastering takes about 2–3 weeks).

## Stage 7 – Parent area and final polish
**Build:** `SPEC.md` section 18 (PIN setup on first launch, PIN lock, the 5 settings, the progress report, reset with two confirmations, voice help text). Then a final pass over sections 15–17: touch-target sizes, text sizes, article colours paired with text, and no English in the learning flow apart from hints and briefing subtitles.
**Done when:** all self-checks pass, and a full review of `SPEC.md` against the game finds nothing missing. List any gaps in the report rather than hiding them.
**Test on the iPad:**
1. **Important:** first write down the PIN you'll choose. Then delete the game from the Home Screen and reinstall it, which is a fresh start. **Expected:** PIN setup, then the Missionsbriefing.
2. Tap ⚙️, enter the PIN, change races per day to 1, and race twice. **Expected:** the 2nd race is blocked.
3. Open the progress report. **Expected:** words per box and the most-missed words.
4. Reset progress (two confirmations). **Expected:** Sterntaler and words are back to zero, and the PIN still works.

---

**After Stage 7:** 2 weeks of testing with the player, then a review against the success signals: does he play voluntarily, is Box 1 piling up, and how much hint-tapping is there?
