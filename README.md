# PM Rehearsal · Rehearsal room V7.2

[Open PM Rehearsal](https://vidanamario.github.io/pm-rehearsal/) · [Advanced mode](https://vidanamario.github.io/pm-rehearsal/advanced.html)

Choose your part and a song on the homepage. Use **Slow down**, **Repeat a part** or mute your part to play along. On a phone, tap **Watch the hands** to switch from the tab to the player. **Songs** takes you back to the homepage.

## Advanced mode

Choose **Advanced mode** on the homepage for the original V7.2 room. Use **Simple mode** to return. Switching modes loads a new page and starts a fresh session.

Use the **Realistic**, **Anime** or **Arcade 3D** selector beside the camera angle to change the whole band. V7.2 keeps the four original V6 characters and remembers the style in your browser. Try **Rhythm**, **Player** and **Face** for the portrait. Open [Guitar Study](https://vidanamario.github.io/pm-rehearsal/study.html?v=72) and choose **Multi-view** at 25% to see how the pick and fretting wrist move during a change. See the [V7.2 release notes and comparison](docs/handoffs/20270101-v72-styles.md).

Select a track, then choose a player and a camera. Drag to orbit, scroll or pinch to zoom, and Shift-drag to pan. In Fretting, choose Over shoulder and See through neck to look at finger placement from the player's side. Markers show the suggested fingers. The 3D view requires WebGL. Audio, mixing and tabs remain available without it.

Use No lead, No bass or the individual mixer controls to play a part yourself. Space controls playback. The left and right arrow keys move by one bar. Select a section and turn on Loop to rehearse it. Click a tab column to seek.

## Multi-view and instrument choices

The player and both hands share one clock. Click any panel to enlarge it. Turn on **Joints** to inspect the simulated arm and finger chains. The **Markers** button controls the finger labels and pick guide. To return to the full ensemble, select **Band**.

Select rhythm, lead or bass to choose a model and finish. Each player keeps their own choice in this browser when local storage is available. Instrument changes preserve the audio and tuning. The fretboard and both hands adapt to the selected scale, string gauges and taper. The models are original visual studies. See the [V7 reference notes](docs/handoffs/20261231-studio-v7.md) for the specific versions, measured dimensions and estimates.

**Inspect** isolates the current instrument. Switch between the whole instrument, body, headstock, bridge and back. Drag to orbit, zoom as usual, and use **Done** to return. The Stratocaster and both basses offer rosewood and maple boards. The first seven finish choices are retained, including saved choices from V6. Finishes are simulations and include custom combinations.

Use **Full body** or **Face** in the angle menu for a closer look at the four performers. **Performance** turns off real-time shadows and caps the pixel ratio. **Balanced** adds shadows. **High quality** increases the pixel and shadow budgets. The quality preference is stored locally.

Drag on the intensity strip to loop a range. Click it to seek. **Loop bar** repeats the current bar and **Clear range** exits it. Choosing a point outside the range releases it. **Loop** selects section looping instead. The strip shows combined part energy. Chord cards jump to the start of each estimated voicing.

## [Four-chord study](https://vidanamario.github.io/pm-rehearsal/study.html)

Open [study.html](study.html) directly in a browser. This self-contained lesson runs without an HTTP server, recordings or an API key. The full rehearsal room links to it from **Guitar study**. The full room still requires HTTP and its original audio folder.

Try **Fretting** at 50%, then **Picking** and **Next string** to freeze each contact. **Loop chord** isolates the selected grip. Choose another tab card to switch. The chart reads bass to treble from left to right. Tab shows high e on top. Each bar has downstrokes on 1 and 3 and an upstroke on the “and” of 3. The four-bar exercise repeats at 75 BPM. Its synthesized tones demonstrate the specified pitches and attack order.

[Assessment and roadmap](docs/assessment.md) · [Technology screen](docs/technology.md) · [Validation and limitations](STATUS.md)

## Recordings

1. Every us
2. Ride my mind (full)
3. Narrow
4. But I kno
5. She’s Kind of Lost (2017)
6. And Nobody Knows
7. Honey to the moon
8. Little ways
9. Ride my mind

The recordings are encoded from stereo playback. Six separated parts per song power mute and solo. Some sound carries between parts, especially the two guitars. Tabs, chord voicings, timing and animated movements are listening-based practice estimates. They may differ from the original performances.

## Running locally

Serve this folder over HTTP, for example with `python -m http.server 8000`, and open [the local app](http://localhost:8000/). The full checkout includes all media and scripts. A sparse development checkout without the audio folder can run Guitar Study directly. The room needs those original files for playback. The player requests audio for the current track. No sign-in or third-party services are required.

See [NOTICES.txt](NOTICES.txt) for credits and library terms. Those terms do not license the recordings or likenesses.

## Reproduce the checks

Run `node --test` and `python tests/browser.py` with Playwright Chromium installed. `python tests/gallery.py PATH` captures the camera matrix without markers, and `python tests/performance.py` measures frame delivery. Both use local pages with recording requests blocked. See [STATUS](STATUS.md) for measurements and caveats. No asset rebuild is needed to serve this repository.
