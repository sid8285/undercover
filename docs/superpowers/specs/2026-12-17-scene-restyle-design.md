# Scene restyle: fast, high-contrast, comic-book style

Date: 2026-12-17
Status: approved in conversation
Replaces: the "Full-screen 'bowling alley' animations" section of `2026-12-17-word-spy-game-design.md`.

## Intent

The user wants the reveal scenes to have the energy of a stylish, fast-cut RPG presentation, and named Persona 5 Royal as the reference.
We build an **original** style with that energy rather than copying the game's look.

## Goals

- **Snappy:** scenes are about 1.2–1.6 s, with hard cuts, slashes and wipes rather than fades.
  The assassin and victory scenes are a little longer. Tapping still skips any scene.
- **High contrast:** black and white, with the acting team's colour (teal or amber) as the only accent.
  - Halftone dots, speed lines, jagged burst shapes and hard offset shadows.
  - Heavy condensed capitals on tilted panels that slam in one after another.
- **Plain wording, nothing corny:**
  - Correct card: **CORRECT**.
  - Bystander: **MISS... CIVILIAN**, with a small **TURN OVER** tag.
  - Other team's card: **INTERCEPTED**, in the other team's colour, with a **TURN OVER** tag.
  - Assassin: **MISSION FAILED**.
  - Victory: the team name, then **MISSION COMPLETE**.
- **One scene per outcome:**
  - **Correct card:** a diagonal band slashes across the screen with an original fedora-spy silhouette in the team colour, then CORRECT slams in.
  - **Bystander:** the colour drains to grey, a crack runs through the panel, then the text.
  - **Other team's card:** the screen tears and glitches into the other team's colour, then the text.
  - **Assassin:** a slow push-in on a ticking fuse, then the screen shatters into falling shards, then the text.
    This is the only scene that uses red.
  - **Victory:** a full-screen comic-panel collage in the team colour, then the text.
- **Sound:** sharper effects: slash swishes, bass hits, a record scratch for misses, a glitch, and glass shattering.
  Sounds are still synthesized, and the mute toggle still works.

## Non-goals

- No **hat trick**: remove the three-in-a-row event from the game rules and from the scenes.
- The board, the card flips and the panels stay unchanged.

## Anti-goals

- Don't copy Persona 5 Royal's look:
  - not its red, black and white colour scheme as the base;
  - not cut-out "ransom note" lettering;
  - not its calling cards, finishing-move screen, characters, logos or text.
- No corny copy or subtitles.

## Approaches

1. **Rewrite the scenes in CSS and SVG (chosen).** This keeps the current system:
   - scenes are built as overlays;
   - they play through `playScene`;
   - tap or key skips them;
   - reduced motion shows banners instead.
   Only the markup, keyframes and sounds change. It's cheap, and the skipping, reduced-motion and screen-reader behaviour stays tested.
2. **Canvas or a sprite-animation library.** This could give smoother effects, such as true shattering,
   but it's a new dependency and a rewrite of the skip and accessibility behaviour. Not worth it for 5 scenes.
3. **Pre-rendered video clips.** These would look polished, but they're heavy files, can't take the team colour, and need art we don't have.

## Left to the builder

- Exact timings within the ranges above, and the shapes of the panels, shards and bursts.
