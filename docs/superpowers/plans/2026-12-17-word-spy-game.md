# Word Spy Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a same-room team word-spy game.
- A shared screen shows the board, and the spymasters are the only ones who tap it.
- The spymasters see the key on their phones through a game-code link.
- Each card reveal plays a full-screen cartoon scene, like the animations at a bowling alley.

**Architecture:** A static site with no build step and no server state.
- Pure game logic lives in `js/game.js`, an ES module that runs in both the browser and Node.
  Tests use `node --test`.
- A seeded random generator turns a 6-character game code into the same board on both pages.
- The UI modules (board, scenes, sound, key view) are thin DOM layers over that logic.

**Tech Stack:** HTML, CSS, vanilla JS (ES modules), and the Web Audio API.
- Node's built-in test runner, for logic tests only.
- `qrcode-generator` (MIT), vendored as a file.
- `python3 -m http.server`, for serving the folder.

**Spec:** `docs/superpowers/specs/2026-12-17-word-spy-game-design.md`

## Global Constraints

- The board has 25 cards:
  - the starting team gets 9;
  - the other team gets 8;
  - there are 7 bystanders and 1 assassin.
- The starting team is chosen at random from the code.
- The teams are `teal` and `amber`. The card types are `teal | amber | bystander | assassin`.
- Use an original game name: **"Undercover"**. Don't copy the commercial game's name, artwork, look or official word list.
- The key never appears on the shared screen, except through **Reveal all** after the game is over.
- Every tinted card carries an icon as well as a colour.
- Scenes:
  - normal length about 2 s; assassin about 4 s;
  - tap anywhere to skip;
  - `prefers-reduced-motion` gets a short banner instead;
  - sounds are synthesized, with no audio files;
  - a mute toggle sits on the board.
- Everything is original: characters, scenes and sounds.
- There's no git repo, and the user hasn't asked for commits, so no commit steps.

## Review Focus

1. **Revealed cards and finished games:** tapping a revealed card, or any card after the game ends, does nothing.
   Owned by Task 1, test `ignores revealed and post-game taps`.
2. **Last card on the opponent's turn:** if the opponent reveals your last card, you win.
   Owned by Task 1, test `opponent revealing your last card makes you win`.
3. **Taps during a scene:** a tap while a scene plays skips the scene. It never reveals the card underneath.
   Owned by Task 4, manual check.
4. **Reloading the shared screen:** a reload mid-game restores the game, because state is saved to `localStorage` by code.
   Owned by Task 3, manual check.
5. **Bad spymaster links:** a missing or garbled code on `key.html` shows a friendly "enter game code" box, not a blank page.
   The code is matched case-insensitively and trimmed.
   Owned by Task 1 (`normalizeCode`) and Task 5.

---

### Task 1: Game logic and word list

**Files:**
- Create: `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`)
- Create: `js/words.js`: `export const WORDS`, about 400 unique, upper-case, family-friendly single words.
- Create: `js/game.js`
- Test: `tests/game.test.js`

**Interfaces (produces):**
- `makeCode(): string` returns 6 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`.
- `normalizeCode(raw: string): string | null` trims, upper-cases, and returns `null` unless the result is 6 valid characters.
- `createRng(seed: string): () => number` returns floats in [0, 1).
  Use a string hash (xmur3 or cyrb128) seeded into mulberry32.
- `generateGame(code: string): Game`
  - `Game = { code, startingTeam, cards: Card[25] }`
  - `Card = { word, type }`
- `newState(game: Game): State`
  - `State = { code, cards: {word,type,revealed}[], turn, remaining: {teal, amber}, streak, winner: null|'teal'|'amber' }`
- `revealCard(state, index): { state, outcome }`
  - Pure: it returns a new state.
  - `outcome = null | { event, type, team, endsTurn, winner }`
  - `event` is one of `correct | hattrick | bystander | opponent | assassin | victory`.
- `endTurn(state): State` switches `turn` and resets `streak`. It does nothing once there's a winner.

**Rules:**
- **Correct card:** `streak++`. If this makes `remaining[turn] === 0`, the event is `victory`.
  Otherwise, if `streak === 3`, the event is `hattrick`. Otherwise it's `correct`.
- **Bystander:** ends the turn.
- **Opponent's card:** decrements the opponent's count and ends the turn.
  If the opponent's count reaches 0, the event is `victory` with `winner` set to the opponent.
- **Assassin:** the other team wins.

- [ ] **Step 1: Write the failing tests** in `tests/game.test.js`:
  - `same code gives identical game`: deep-equal across two calls.
  - `different codes differ`.
  - `board has 25 unique words and 9/8/7/1 split`: the starting team has 9.
  - `starting team varies across codes`: both teams appear over 50 codes.
  - `normalizeCode`: `' ab3k7q '` → `'AB3K7Q'`; `'ab'`, `''`, `'AB3K7!'` → `null`.
  - `correct reveal keeps turn and decrements remaining`.
  - `third correct in a row is hattrick`.
  - `bystander ends turn`.
  - `opponent card ends turn and decrements opponent`.
  - `assassin makes other team win`.
  - `revealing your last card is victory`.
  - `opponent revealing your last card makes you win`.
  - `ignores revealed and post-game taps`: the outcome is `null` and the state is unchanged.
  - `endTurn switches team and resets streak`.
  - `WORDS has >= 300 unique entries`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, with modules not found.
- [ ] **Step 3:** Implement `js/words.js` and `js/game.js` to the interfaces above.
  Shuffle with Fisher–Yates, using the seeded random generator.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.

### Task 2: Start screen, rules panel and look

**Files:** Create `index.html` and `css/style.css`.

- `index.html` has three sections:
  - `#start`: the title "Undercover", a **Start game** button and a **How to play** button.
  - `#rules`: a modal dialog with the rules copy. It closes with ✕, Esc or the backdrop.
  - `#game`: hidden until the game starts.
- `css/style.css` sets the dark "dossier" theme.
  - CSS variables: `--teal: #14b8a6` and `--amber: #f59e0b`, plus neutral and assassin tones.
  - The card grid is 5×5, sized to fill a laptop or TV screen.
- Rules copy covers the following:
  - Roles: two teams, each with one spymaster.
  - Key: the starting team has 9 cards.
  - Clues: one word plus a number.
  - Turns: guessers discuss, then the spymaster taps their pick.
  - Turn endings: a bystander or the opponent's card ends the turn.
  - Assassin: revealing it loses the game.
  - Winning: find all your team's cards first.
  - End turn: pass play at any time.

- [ ] **Step 1:** Build the markup and styles. Load them through `js/app.js` (Task 3) as `<script type="module">`.
- [ ] **Step 2:** Verify in the browser:
  - the start screen renders;
  - How to play opens and closes in all three ways;
  - there are no console errors.

### Task 3: Board, turns, spymaster link

**Files:** Create `js/app.js`, `js/board.js` and `js/vendor/qrcode.js`.
The QR file is `qrcode.js` from the npm package `qrcode-generator`, copied in; it's MIT-licensed.

**Interfaces:**
- **Consumes:** everything from Task 1, plus `playScene(event, team): Promise<void>` from Task 4.
  Until Task 4 exists, use a stub that resolves immediately.
- **Produces:** `renderBoard(state, onCardTap)` and `renderStatus(state)` in `board.js`.

**Board behaviour:**
- **Start game:** `makeCode()` → `generateGame` → `newState`. Save the state to `localStorage['undercover:'+code]`.
  Set `location.hash = code` so a reload restores it.
- **Header:**
  - each team's cards left;
  - a turn indicator in the team's colour;
  - the starting-team banner, for the first turn;
  - an **End turn** button;
  - a **Spymaster link** button, which opens a panel with the full URL and a QR code;
  - the code `<origin>/key.html#<code>`;
  - a 🔊 toggle.
- **Card tap:**
  - `revealCard` → flip the card with a 0.6 s CSS 3D flip, in its type colour with its icon.
  - Then `await playScene`, then re-render.
  - If `endsTurn` is set, show a "Turn passes to …" banner.
  - **Input lock:** set `busy = true` from the tap until the scene resolves, and ignore card taps while busy.
- **Game over:** a panel with the winner, plus **Reveal all** (show every card's type) and **New game**.

- [ ] **Step 1:** Implement the board, then verify in the browser:
  - generation and the split are correct;
  - tapping each card type behaves per the rules;
  - End turn works;
  - the link and QR code show `key.html#CODE`;
  - a reload mid-game restores the same revealed cards and turn.

### Task 4: Full-screen scenes and sound

**Files:** Create `js/scenes.js`, `css/scenes.css` and `js/sound.js`.

**Interfaces (produces):**
- `playScene(event, team): Promise<void>` resolves when the scene ends or a tap skips it.
- `setMuted(bool)` and `isMuted()`, persisted in `localStorage['undercover:muted']`.
- `playSound(name)`, where `name` is one of `whoosh | cheer | boing | coo | buzzer | fuse | boom | fanfare`.

**Scenes:**
- **Overlay:** a fixed full-screen overlay with big bouncy text, plus inline-SVG characters animated with CSS keyframes.
- **Variants:** each event picks one variant at random:
  - `correct`: "BULLSEYE!" (a spy on a rope plus confetti); "NAILED IT!" (a magnifying glass flourish).
  - `bystander`: "Just a civilian…" (a pigeon walking across); "Wrong door!" (a door slams).
  - `opponent`: "DOUBLE AGENT!" (a mask falls off); "OOPS!" (a banana-peel slip).
  - `assassin`: a fuse burns down to a cartoon explosion over about 4 s.
  - `hattrick`: "HAT TRICK!" (three hats stack).
  - `victory`: a parade or confetti cannon with "<TEAM> WINS!".
- **Team colour:** `correct`, `hattrick` and `victory` use the acting team's colour.
  `opponent` flashes the opponent's colour.
- **Sound:** synthesized with the Web Audio API, using oscillators and noise bursts.
  Each scene plays its sound unless muted.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, show a 1.2 s static banner instead of the scene, with no shaking.

- [ ] **Step 1:** Implement the scenes, then verify in the browser:
  - every variant plays;
  - a tap skips the scene and doesn't reveal the card underneath;
  - mute persists across reloads;
  - the reduced-motion emulation shows banners.

### Task 5: Spymaster key view, launch script, README

**Files:** Create `key.html`, `js/key.js`, `start.sh` and `README.md`.

- **`key.html#CODE`:**
  - `normalizeCode` → `generateGame`.
  - Render the 5×5 grid, tinted by type, with icons.
  - Add a heavy border and a header such as "TEAL STARTS (9)", plus the code in large type.
  - Make it phone-first.
- **Invalid or missing code:** show an input box ("Enter the game code shown on the board").
- **`start.sh`:**
  1. Get the LAN IP with `ipconfig getifaddr en0`, falling back to `en1`.
  2. Run `python3 -m http.server 8000` in the background.
  3. Open `http://<ip>:8000/`.
  4. Print the address.
- **`README.md`:** how to run, and how to deploy the folder to a free static host.

- [ ] **Step 1:** Implement the key view, then verify it in the browser at a mobile size:
  - the key matches the board for the same code;
  - a bad code shows the input box.
- [ ] **Step 2:** Run `npm test` again (all pass). Then do a full playthrough to a win and to an assassin loss.
