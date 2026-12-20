# Saves and settings

Two screens, opened from the start screen and from the pause menu (`הגדרות`, `שמירות`). Esc, or B / ○ on a
controller, leaves them back to the screen they were opened from. Code: `src/ui/menus.js`, `src/save/slots.js`,
`src/audio/media-volume.js`. Test: `node tests/saves-settings.test.mjs`.

## Settings

| Setting | What it does |
| --- | --- |
| Game sounds | volume of the game's own synthesized sounds (engine, hits, ambience) |
| Music, speech and films | volume of everything played through `<audio>` / `<video>` |
| Camera sensitivity | ×0.4 – ×2.0, for mouse, touch drag and the right stick |
| Camera sideways / up-down | regular or inverted |
| Controller rumble | a short shake on a hit taken and on a crash; needs a pad and a browser that support it |
| Captions | regular or large |

Kept in this browser under `nehorai-game:settings:v1`.

## Saves

- **Three places to save in.** The game always plays in one of them; the others wait. Changing place saves the
  game in use, brings the other one out and loads the page again. Not offered in the middle of a mission.
- **Backups** of the place in use, up to five, newest first. One is taken by itself whenever a mission is finished,
  and one before a backup or an imported save replaces the game, so that step can be taken back.
- **Out of the browser.** "Export" shows the save as text and also hands it over as a `.json` file where the page may
  (some hosts block downloads: then copy the text). "Read a save file" / pasting text and "Load the text" bring one
  back; only saves exported by this game are accepted (the text carries the game's own mark and is checked for shape).

The save format is this game's own small JSON; no other game's save files are read.
