# PM Rehearsal · Rehearsal room V6.0

[Open the rehearsal room](https://vidanamario.github.io/pm-rehearsal/?v=60)

Select a track, then choose a player and a camera. Drag to orbit, scroll or pinch to zoom, and Shift-drag to pan. In Fretting, choose Over shoulder and See through neck to look at finger placement from the player's side. Markers show the suggested fingers. The 3D view requires WebGL. Audio, mixing and tabs remain available without it.

Use No lead, No bass or the individual mixer controls to play a part yourself. Space controls playback. The left and right arrow keys move by one bar. Select a section and turn on Loop to rehearse it. Click a tab column to seek.

## Multi-view and instrument choices

The player and both hands share one clock. Click any panel to enlarge it. Turn on **Joints** to inspect the simulated arm and finger chains. The **Markers** button controls the finger labels and pick guide. To return to the full ensemble, select **Band**.

Select rhythm, lead or bass to choose a model and finish. Each player keeps their own choice in this browser when local storage is available. Model changes alter the appearance and scale length. They preserve the audio and tuning. These are original simplified 3D studies, with no manufacturer logos or endorsement.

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

Serve this folder over HTTP, for example with `python -m http.server 8000`, and open [the local app](http://localhost:8000/). All media and scripts are included. The player requests audio for the current track. No sign-in or third-party services are required.

See [NOTICES.txt](NOTICES.txt) for credits and library terms. Those terms do not license the recordings or likenesses.
