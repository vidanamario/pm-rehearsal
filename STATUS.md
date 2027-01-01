# PM Rehearsal · 6.0

[Open rehearsal](https://vidanamario.github.io/pm-rehearsal/?v=60) · [Open chord study](https://vidanamario.github.io/pm-rehearsal/study.html) · [Development log](docs/handoffs/20261231-codex-guitar.md)

The nine existing arrangements remain listening-based estimates. The four-bar study is a separate deterministic exercise. No external service or new runtime dependency is required.

## Checked exercise

| Grip | Low E to high e | Fretting fingers | Pitches low to high |
|---|---|---|---|
| G | 3 2 0 0 0 3 | middle, index, pinky | G2 B2 D3 G3 B3 G4 |
| C | x 3 2 0 1 0 | ring, middle, index | C3 E3 G3 C4 E4 |
| Em | 0 2 2 0 0 0 | middle, ring | E2 B2 E3 G3 B3 E4 |
| D | x x 0 2 3 2 | index, ring, middle | D3 A3 D4 F♯4 |

Three strokes per bar, with adjacent attacks spaced 12 ms at full tempo. The hand releases ahead of the change and settles 45 ms before the next stroke. The pick clears the plane during recovery. The study uses a looped 24 kHz mono exercise buffer at the chosen tempo and samples the animation against the Web Audio output timestamp where available.

## Reproduction

Run `node --test` with Node 24. For the browser suite use Python with Playwright and its Chromium installation, then run `python tests/browser.py`. The tests run from local files. The legacy player receives a generated silent WAV in place of each recording.

Seven Node tests passed. Checks include independent MIDI fixtures, alternate voicing, a barre, drop D mapping, invalid grips, string exclusions, 1 ms target sampling and the loop seam. Isolated synthesized tones were within the two-cent test bound at 25%, 50%, 75% and 100%. Each attack started at its rounded sample with the first nonzero value one sample later.

Chromium sampled the deformed left hand at 72 poses per guitar, with 11 fretted contacts and 10 open strings across the four stationary grips. Each contact was assigned to the intended distal segment and within the correct fret bay. The pick tip matched each of 63 string targets per model within 0.001 mm. No sampled left-hand vertices entered the modeled neck box or rounded back. All five instrument selectors and their seven finish options, independent part choices, joint controls, mobile width, WebGL fallback, seek, loop modes, practice transport and the nine song configurations passed the browser suite.

| Model | Maximum absolute pad clearance | Minimum open clearance | Minimum sampled finger centerline spacing |
|---|---:|---:|---:|
| Stratocaster | 0.228 mm | 2.783 mm | 13.18 mm |
| Jaguar | 0.244 mm | 2.739 mm | 13.06 mm |
| Casino | 0.235 mm | 2.762 mm | 13.12 mm |

Pad clearance is the difference between the front of the string and the nearest surface at that string's center plane. Small negative values model slight overlap. The maximum column rounds up and minima round down. Finger spacing samples eight points per phalanx and excludes the thumb. Maximum sampled PIP and DIP flexion remained below the engineering limits of 110° and 80°. The four solved digits had less than 0.001 mm of segment-length error.

## Boundaries and next experiment

* These are virtual measurements at selected poses. They do not prove real contact force, buzzing, string deflection, full swept collision freedom, or anatomically correct motion for all players. The thumb, right hand and arms remain procedural approximations. Body appearance remains stylized.
* Timing checks validate the exercise data, rendered poses and PCM separately. Device output delay, dropped frames and screen-to-speaker sync require hardware capture. The song range loop uses the legacy frame-driven transport and can have a small boundary gap.
* No original recording was transcribed, replaced or certified. The study has no song import UI. The note path solver and F barre validator are engine fixtures. Live alternative tunings, legato and bends need dedicated animation and evidence.
* Next, record a consented two-angle reference for this exercise, review it with a guitarist, then test one authorized tab passage through a tempo change. See the [architecture and roadmap](docs/assessment.md) and [technology and licensing evaluation](docs/technology.md).
