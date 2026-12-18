# Scene Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the cartoon reveal scenes with fast, original, high-contrast comic-book cut-ins, and remove the hat-trick event.

**Architecture:** Keep the existing scene system:
- `playScene(event, team): Promise<void>`;
- tap or Esc, Space and Enter skip a scene;
- reduced motion shows a banner instead;
- outcomes are announced to screen readers;
- each scene has its own sound bus.

Swap the scene catalogue, the CSS keyframes and the sound effects. Remove `hattrick` and the now-unused `streak` from the game logic.

**Tech Stack:** vanilla JS (ES modules), CSS keyframes, inline SVG, Web Audio, and `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-scene-restyle-design.md`
The base game spec is `docs/superpowers/specs/2026-12-17-word-spy-game-design.md`.

## Global Constraints

- **Palette:** black, white and the acting team's colour (`--team`): teal `#14b8a6`, amber `#f59e0b`.
  Red (`#ef4444`) appears only in the assassin scene. Don't use a red, black and white base.
- **Copy, exactly:**
  - Correct card: `CORRECT`.
  - Bystander: `MISS... CIVILIAN`, with a `TURN OVER` tag.
  - Other team's card: `INTERCEPTED`, with a `TURN OVER` tag.
  - Assassin: `MISSION FAILED`.
  - Victory: `<TEAM>` then `MISSION COMPLETE`.
  - No other subtitles.
- **Durations:**
  - correct about 1.3 s;
  - bystander and opponent about 1.5 s;
  - assassin about 2.6 s;
  - victory about 2.8 s.
- **Not allowed:** cut-out "ransom note" lettering, calling cards, or any Persona 5 Royal characters, logos or text.
- **Commits:** authored as the user, with no Claude co-author or attribution lines. Don't push.

## Review Focus

1. **Old saves with a `streak` field still restore.** `isValidState` ignores extra fields.
   Owned by Task 1, test `isValidState accepts an old save with streak`.
2. **Repeated correct reveals stay `correct`** (no `hattrick`), including the 3rd and the 4th.
   Owned by Task 1, test `consecutive correct reveals stay correct`.
3. **Skipping mid-slash or mid-shatter** leaves no stray overlay or shard elements, and the board is usable.
   Owned by Task 2, browser check: count `.scene` elements after a skip.
4. **Reduced motion:** the banners use the new copy, and there's no `hattrick` entry.
   Owned by Task 2, browser check.
5. **The victory scene for the team that didn't act** shows the winner's name and colour.
   This happens when the opponent reveals your last card. Owned by Task 2, browser check with `playScene('victory', winner)`.

---

### Task 1: Remove hat trick and streak from the rules

**Files:** Modify `js/game.js` and `tests/game.test.js`.

**Interfaces (produces):**
- `revealCard`'s `outcome.event` is now one of `correct | bystander | opponent | assassin | victory`.
- `State` no longer has `streak`.
- `isValidState` no longer requires `streak`.

- [ ] **Step 1: Update tests:**
  - Replace `third correct in a row is hattrick` with `consecutive correct reveals stay correct`:
    four correct reveals give events `['correct','correct','correct','correct']`.
  - Remove the `streak` assertions from the bystander and `endTurn` tests.
  - Add `isValidState accepts an old save with streak`: `{...newState(g), streak: 2}` → `true`.
  - Add `newState has no streak`: `'streak' in s === false`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL on the hattrick and no-streak tests.
- [ ] **Step 3:** In `js/game.js`, remove `streak` from `newState`, `revealCard`, `endTurn` and `isValidState`, and remove the `hattrick` branch.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit: `git commit -m "Remove hat-trick event"`. No attribution trailer.

### Task 2: New scenes and sounds

**Files:** Rewrite `js/scenes.js` (the catalogue and art) and `css/scenes.css`. Modify `js/sound.js` (add effects).

**Interfaces:**
- **Consumes:** `playSound(name, at)`, `startBus()` and `stopBus()` from `js/sound.js`.
- **Produces:** the same `playScene(event, team)` contract.

**Keep exactly as now:**
- skipping, with `click` on the overlay and `Escape`, `Space` and `Enter`;
- the `leaving` fade;
- `announce()`, with the copy updated to match the new text and the `hattrick` entry removed;
- the reduced-motion banner path;
- the bus start and stop.

**Changes:**
- One scene per event; drop the random variants and `pick`.
- Remove the confetti helper.
- **New sound effects in `js/sound.js`:**
  - `slash`: a fast high-to-low band-passed noise sweep;
  - `hit`: a low sine thump plus a noise burst;
  - `scratch`: a quick bandpass noise wobble;
  - `glitch`: a stuttered square-wave blip;
  - `shatter`: a cluster of short high-passed noise ticks with a falling tone;
  - `tick`: a short click;
  - `stinger`: a punchy chord, used for victory.
  Remove sounds nothing uses any more.
- **Shared visual pieces in CSS:**
  - `.halftone`: a radial-gradient dot field;
  - `.speedlines`: a repeating-conic-gradient;
  - `.slab`: a skewed black panel with a white heavy condensed word and a hard offset shadow in `--team`.
    It slams in with `transform: skew + translate + scale`, staggered by `--i`.
  - `.tag`: a small white-on-black `TURN OVER` label.

**Scene timelines** (s = seconds from start):
- **correct (1.3 s):**
  - 0: a team-colour diagonal band slashes across (`slash` sound) with the fedora-spy silhouette;
  - 0.25: a halftone burst;
  - 0.35: `CORRECT` slab (`hit`).
- **bystander (1.5 s):**
  - 0: the screen desaturates to greys;
  - 0.2: a crack (SVG polyline, dash-drawn) runs across (`scratch`);
  - 0.45: the `MISS... CIVILIAN` slabs;
  - 0.7: the `TURN OVER` tag.
- **opponent (1.5 s):**
  - 0–0.4: horizontal tear strips offset left and right in the opponent's colour (`glitch`);
  - 0.45: the `INTERCEPTED` slab in the opponent's colour (`hit`);
  - 0.7: the `TURN OVER` tag.
- **assassin (2.6 s):**
  - 0–1.4: a black screen, a fuse spark creeping along a path, a slow push-in, `tick` sounds every 0.35 s;
  - 1.4: a white frame, then the screen shatters into about 12 clip-path shards that fall and rotate (`shatter` + `hit`);
  - 1.6: the `MISSION FAILED` slab in red.
- **victory (2.8 s):**
  - 0: comic panels (4–5 skewed rectangles) slam in from alternating sides in the team colour, black and white;
    they hold the halftone, speed lines and spy silhouettes (`slash` ×3);
  - 0.9: a big `<TEAM>` slab (`stinger`);
  - 1.2: the `MISSION COMPLETE` slab.
- **Reduced-motion banners:**
  - `CORRECT`
  - `MISS... CIVILIAN · TURN OVER`
  - `INTERCEPTED · TURN OVER`
  - `MISSION FAILED`
  - `<TEAM> · MISSION COMPLETE`

- [ ] **Step 1:** Implement the above.
- [ ] **Step 2: Browser check** (served locally). For each event and team:
  - take a mid-scene screenshot;
  - skip mid-scene and confirm `document.querySelectorAll('.scene').length === 0` within 400 ms;
  - with reduced motion forced, confirm the banner copy;
  - confirm there are no console errors;
  - in a real game, confirm a correct tap, a bystander that passes the turn, and the assassin ending the game.
- [ ] **Step 3:** Run `npm test`. Expected: all pass.
- [ ] **Step 4:** Commit: `git commit -m "Restyle reveal scenes"`. No attribution trailer. Don't push.
