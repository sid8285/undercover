# Word spy game: design

Date: 2026-12-17
Status: awaiting approval

## Intent

A digital, same-room version of the classic team word-association spy game, for playing with friends.
Everyone looks at one shared screen, such as a laptop or a TV. The two spymasters are the only people who touch it,
which keeps the game fair. They see the secret key privately on their phones through a link.

## Goals

- A start screen with **Start game** and **How to play**, which opens a rules panel.
- A 5×5 board of random words on the shared screen.
- A **spymaster link**, also shown as a QR code, that opens the secret key on a phone.
- A random starting team that gets 9 cards. The other team gets 8, and there are 7 bystanders and 1 assassin.
  The key view and the board both show who starts.
- Alternating turns, with an **End turn** button that passes play to the other team.
- A different reveal animation for each card type: your team's card, a bystander, the other team's card and the assassin.
- A score showing each team's cards left, plus win and lose detection.

## Non-goals

- No live sync between devices, no accounts and no server-side game state.
- No typed clues: spymasters say their clues out loud.
- No timers. No undo, because spymasters are the only ones tapping.

## Anti-goals

- Guessers must never be able to see the key on the shared screen. The key view stays on the spymasters' phones only.
- Don't copy the commercial game's name, artwork, look or official word list.
  The game uses an original name, an original visual style and an original word list.

## Constraints

- One shared screen, operated by the spymasters. When their team settles on a guess, the spymaster taps that card.
- The spymaster's phone must be able to load the page.
  - Same Wi-Fi: a one-line local static server.
  - Anywhere: deploy the folder to any free static host.

## Approaches

1. **Static page, seeded key (chosen).** The board makes a random game code.
   The spymaster link carries that code (`key.html#<code>`), and the phone rebuilds the identical words and key from it.
   - No server, and it's simple.
   - The phone doesn't see reveals live. That's fine, because spymasters are watching the shared screen.
2. **Live sync server.** A Node server with WebSockets updates every device live.
   The user rejected this: playing on phones isn't the experience they want.
3. **Key shown on the shared screen behind a toggle.** Rejected: guessers would see it.

## Design

- **Stack:** plain HTML, CSS and JavaScript with no build step.
  - `index.html` holds the start screen, the rules panel and the board.
  - `key.html` holds the spymaster view.
  - `words.js` holds the word list (about 400 original, family-friendly words).
  - `game.js` holds the seeded random generator, the board generation and the turn logic.
- **Seeded generation:** game code → pseudo-random generator → 25 words + starting team + colour layout.
  The same code always gives the same board on both pages.
- **Turn rules:**
  - A correct card means the team keeps going.
  - A bystander or the opponent's card ends the turn automatically.
    An opponent's card also counts toward the opponent's total.
  - The assassin means the current team loses immediately.
  - Finding all of your team's cards wins. This can happen on the opponent's turn if they reveal your last card.
  - End turn passes play at any time.
- **Animations:**
  - Correct card: a 3D flip, a glow and a confetti burst in the team colour.
  - Bystander: a soft flip to a neutral tone.
  - Opponent's card: a flip, a shake, a flash of the opponent's colour and a "turn over" banner.
  - Assassin: a slow flip, then the screen darkens and pulses, then a game-over panel appears.
- **Full-screen "bowling alley" animations:** after the card flips, a full-screen cartoon scene takes over for about 2 seconds,
  then fades back to the board.
  - Each scene has big bouncy text, an original cartoon character or object drawn in SVG and CSS, and a sound effect.
    Sounds are made in the browser, so there are no audio files.
  - Each card type has 2–3 variants, chosen at random, so it doesn't get stale.
    - Correct card: for example "BULLSEYE!", with a spy character diving in on a rope and confetti.
    - Bystander: for example "Just a civilian...", with a pigeon wandering across, or "Wrong door!".
    - Other team's card: for example "DOUBLE AGENT!", with a disguised spy whose mask falls off,
      or "OOPS!", with a cartoon slip on a banana peel.
    - Assassin: a longer scene of about 4 seconds, like a lit fuse burning down to a cartoon explosion, then the game-over panel.
  - Special moments:
    - Three correct cards in a row: "HAT TRICK!".
    - A team's last card: a victory parade scene.
  - Tapping anywhere skips a scene.
  - A sound toggle (🔊/🔇) sits in the corner of the board.
  - The game honours the reduced-motion setting: scenes become a short banner instead.
  - All characters, scenes and sounds are original. Nothing is copied from real bowling-alley animation packages.
- **Spymaster view:** a grid tinted by the key, a strong border showing the starting team, and the game code at the top
  so spymasters can confirm it matches the shared screen.
- **Game over:** a panel naming the winner, with **New game** (a new code and a new spymaster link) and **Reveal all**.
- **Look:** an original theme, a dark "dossier" style with two distinct team colours (teal and amber).
  Card colours never rely on colour alone: each tinted card also gets an icon or pattern.
- **Run:** a `start.sh` script serves the folder (`python3 -m http.server`).
  It opens the board at the Mac's Wi-Fi address, not `localhost`, so the spymaster link and QR code work on phones.
  The README lists free static hosts for playing anywhere.

## Left to the builder

- The exact game name, typography and fine animation timing.
- The QR code: a small vendored, MIT-licensed QR library, included as a local file.
- The rules panel copy.
