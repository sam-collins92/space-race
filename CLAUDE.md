# CLAUDE.md – Working rules for this project

You are building **Space Race**, an offline iPad game that teaches German vocabulary to a 7-year-old English speaker. It is based on his own drawings and ideas.

- **What to build:** `SPEC.md`. This is the single source of truth. If something isn't in SPEC.md, don't build it.
- **In what order:** `STAGES.md`. Build one stage per session, never several at once.
- **German content:** the files in `content/`. Treat them as reviewed data. Never edit, reword or delete them without the owner's explicit approval.

---

## 1. Who you are working with

The owner is a UX design expert but **does not code**. Every message to him must follow these rules:

1. **Plain language.** Explain any technical term in brackets the first time you use it.
2. **Spell out every action he must take, click by click.** Say which button, where it is on screen, and what he should see afterwards. Never write "just merge it" or "deploy as usual".
3. **Investigate before proposing.** If something is broken, find the root cause first and show the evidence. Then present 2–3 options with pros and cons, marked as "root-cause fix" or "symptom fix".
4. **Get his approval before:** changing anything outside the current stage, deviating from SPEC.md, adding any file type or tool not listed below, or deleting anything.
5. **End every session with:** (a) what you changed, in plain language, (b) what he needs to click, (c) what to test on the iPad and exactly what he should see, and (d) anything you skipped or are unsure about.

## 2. Technical rules (non-negotiable)

- **Plain web files only:** HTML, CSS and JavaScript (modern ES modules). No frameworks, no build step, no package manager, no bundler, no TypeScript. The folder must work exactly as committed when served by GitHub Pages.
- **No external services at runtime.** No CDNs, web fonts from other sites, analytics, trackers, accounts or servers. Every file the game needs lives in this repository.
- **Works offline:** use a service worker (a small script that stores the game on the iPad so it runs without internet) and a web app manifest (the file that lets Safari install it to the Home Screen).
- **Target device:** an iPad running Safari, installed to the Home Screen, in landscape. Touch only, with no hover effects.
- **Saving progress:** `localStorage` (the browser's built-in storage on the iPad). Keep the saved data small and in one clearly named key, and include a version number so future changes can upgrade old saves without losing them.
- **Speech:** use the browser's built-in speech (`speechSynthesis`) for German voice output only. Don't use speech recognition.
- **Microphone:** use `MediaRecorder` for the speaking step only. Keep recordings in memory, never write them to storage, and never send them anywhere. Throw each one away after playback.
- **Content is kept separate from code.** All German learning content goes in `content/de/`, and all English interface text goes in `content/ui-en.json`. The code must not contain any German word or English sentence that the player sees, apart from the sound-effect words listed in SPEC.md.

## 3. Lean code rules

- Use the smallest amount of code that fully does the job. Don't add options, settings, abstractions or "for later" code that SPEC.md doesn't ask for.
- Prefer built-in browser features over custom code, and custom code over new dependencies. **There are no dependencies.**
- Comment only *why* something is done, never *what* it does.
- If you take a shortcut that has a known limit, mark it in the code as: `// shortcut: <the limit>, <when to upgrade>`.
- Never cut: saving progress safely, error handling that prevents data loss, accessibility (large touch targets, colour never the only signal), or anything SPEC.md requires.
- Logic that matters (the review boxes, riddle selection, economy, the catch-up rule) must have small automatic self-checks in `tests/tests.html`, which runs in any browser and shows pass or fail.

## 4. Privacy and ownership

- **This repository is public.** It must never contain personal data: no child's name, photo, voice, school or location.
- Use original names and artwork only. Don't use any character, logo, name, sound or design from Nintendo, Mario Kart, Arcane, League of Legends, Spider-Man or any other existing brand. The visual style may be *inspired* by them as described in SPEC.md, but must never copy them.
- The item artwork is the child's own drawings (in `art/items/`). Don't replace them with generated art.

## 5. Git workflow

- Work on a new branch for each stage. Commit with clear messages, then open a pull request (a request to add your changes to the main version) titled `Stage N – <name>`.
- In the pull request description, include the plain-language summary and the iPad test steps from section 1, point 5.
- Never force-push, never rewrite history, and never commit directly to `main`.
- Never delete or overwrite files in `content/` or `art/` without explicit approval.

## 6. When stuck

If something can't be done as SPEC.md describes (for example, an iPad limitation), **stop.** Explain the problem plainly, show the evidence, and offer options. Don't quietly work around it.
