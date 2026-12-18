# SDD ledger — plan: docs/superpowers/plans/2026-12-17-word-spy-game.md
Ruling: no git repo and user hasn't asked for commits — skip git branch/commit steps and task-start/task-done scripts; record progress here manually — cost if wrong: no history to diff for review (reviewer reads files directly).
Pre-flight: Task 3 consumes Task 1 API + Task 4 playScene (stub until Task 4); Task 5 consumes generateGame/normalizeCode — consistent.
Task 1: complete (tests: npm test → exit 0 — 18/18 pass (log: task-1-tests.log))
Task 2: complete (verified in browser: start screen, rules open/close via button/Esc)
Task 3: complete (verified: board, flips, end turn, reload restore, spymaster QR + localhost warning, assassin game over, reveal all)
Task 3: Ruling: replaced 3D backface card flip with a squash-and-swap flip where the coloured side is display:none until revealed — the preview browser rendered card backs through the fronts (key leak); TVs/older browsers can do the same — cost if wrong: slightly less "3D" look.
Task 3: Ruling: added `min-width: 0` and fixed `.face` class clash with scene CSS (renamed scene's to `.mask-face`) — clash broke card layout.
Task 4: complete (verified all 9 scene variants render, tap-to-skip doesn't reveal underlying card, reduced-motion banner). Sound not audibly verified (no audio output in test browser); no console errors.
Task 5: complete (verified key matches board for same code, lowercase code ok, bad code -> entry form, typed code works, long words fit at 375px; start.sh syntax ok)
Ruling: start screen title shrunk to clamp(40px,7vw,80px) — overflowed card at 1024px.
Final review: fresh reviewer (opus) — no Critical.
Final: fixed mangled spymaster link (#% crashed key page) — codeFromHash test RED→GREEN, suite 19/19; key parts hidden by default in key.html.
Final: fixed double-tap-to-skip revealing a card — reproduced in browser (card 12 revealed), 700 ms post-scene tap grace, re-run shows no reveal; suite 19/19.
Final: minor (deferred): New game pressed during the 650 ms flip lets the old scene/toast play over the new game.
Final: minor (deferred): Escape closes the game-over panel with no way back to "Reveal all".
Final: minor (deferred): restore() trusts localStorage shape (old/corrupt save could blank the board).
Final: minor (deferred): start.sh only checks en0/en1 for the Wi-Fi address; doesn't check port 8000 is free.
Final: minor (deferred): scene outcomes not announced to screen readers; revealed cards not aria-disabled.
Final: minor (deferred): old saved games never pruned from localStorage (~2 KB each).
Final: Ruling: guessers could open the key from the code in the footer / QR shown on the shared screen — spec is an honour system (spymasters run the screen) — cost if wrong: a cheater could peek.

## Follow-up (2026-12-17): deferred minors fixed
- New game mid-flip: ignored while a card is flipping or its scene plays (verified in browser).
- Results panel: Esc may still close it (browser anti-abuse rule), so End turn becomes "Show results 🏆" after game over and reopens it (verified).
- Corrupt/old saves: `isValidState` guards restore, falling back to a fresh board (tests + browser check).
- Saved games pruned to the 10 most recent via `updateRecent` (tests + browser check; older keys swept).
- start.sh: uses the default-route interface for the address, picks the first free port from 8000, opens the browser only once the server answers (tested with a busy port).
- Screen readers: outcomes announced through a live region; revealed cards marked aria-disabled.
Suite: 22/22.

## Scene restyle review (branch scene-restyle)
Fresh reviewer: no Critical. 23/23 tests.
- Fixed: opponent glitch inverted teal to red-pink (red must be assassin-only); now brightens instead. Verified computed filter and screenshot.
- Fixed (raised from minor, since a TV can be the shared screen): slab font fell back to thin sans-serif where Impact is missing; added condensed fallbacks, weight 900, no faux bold.
- Fixed (raised from minor, same reason): victory panel had no colour without color-mix support; added plain team-colour fallback.
- Deferred minor: the white flash before the shards is hidden under them (cosmetic, shards are near-white).
- Deferred minor: leftover no-op CSS.
- Not verified: Safari handling of pathLength on the crack/fuse, and real-device look, timing and sound.
