# A Little Adventure to Remember

A responsive pixel-art runner starring Janani and Neha, using the character designs from the supplied sprite sheets. After the win, the ending reveals the letter for Janani; **Our Little Memories** opens Neha's full farewell page with its photos, video, story, wishes, and letter for Janani.

## Run
Open `index.html` in a browser, or use VS Code Live Server. No package install or build step is required.

## Controls
- `Space` or `Up`: hop over rocks; after landing on a floating sky tile, press again for a higher second hop and speed boost
- `Down`: duck under the large tree branches
- `Left` and `Right`: move Janani slightly; Neha follows
- `P`: pause or resume
- Touch buttons are available below the game field.

## Files
- `index.html`: title, game HUD, pause/game-over overlays, letter ending, and the full post-win farewell page
- `adventure.css`: pixel UI and responsive layouts
- `adventure.js`: sprite extraction, animation, rendering, gameplay, audio, and screen transitions
- `flower_girl_animation_sheet.png` and `braided_girl_animation_sheet.png`: original character sheets (kept unchanged)

The sprite renderer crops the labeled animation cells and keys out their flat blue backdrop in memory; the source sheets are never modified. Sound and music are synthesized with the Web Audio API after a user gesture, so no audio files are needed.
