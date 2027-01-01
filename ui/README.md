# Simplified rehearsal interface

The simplified interface in `index.html` is the homepage. It shares the songs, audio player, mixer and 3D scene with the original V7.2 room in `advanced.html`. Old `rehearsal.html` links redirect to the homepage.

## Try it

Serve the repository over HTTP, for example with `python -m http.server 8000`, and open `http://localhost:8000/`.

## What changes on screen

- A start screen asks what you play, then which song.
- The tab, the current chord and the next two are always in view, with the hands beside them. On a phone you switch between both. On its side, a phone shows only the chords and the tab.
- Slow down, Repeat a part and Mute your part are the three main buttons. Play stays fixed at the bottom.
- The mixer, camera, instrument, character and quality settings open in a sheet.
- Short tips appear one at a time, next to the button they describe.

## How it works

| File | Role |
|---|---|
| `rehearsal.js` | Draws the visible screen and calls the functions in `app.js` |
| `views.js` | Stands in for `multiview.js` with the panel layout of this screen |
| `rehearsal.css` | Styles |
| `symbols.woff2`, `inter.woff2` | Icons and typeface, see `NOTICE.txt` |
| `band.jpg` | Still of the 3D band for the start screen |

`app.js` expects its original controls in the page, so `rehearsal.html` keeps them in a hidden `#engine` block. If a control is added to `advanced.html`, add it there too. `node --test` checks that none is missing.

Finger markers in the 3D view use 1 to 4 here, to match the chord diagrams. Audio downloads when a song is chosen.

Left out of this screen: the finger legend, the play-along presets that repeated the mixer, and the bar and beat counter.
