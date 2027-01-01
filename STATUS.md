# PM Rehearsal · 7.1

[Open rehearsal](https://vidanamario.github.io/pm-rehearsal/?v=71) · [Open chord study](https://vidanamario.github.io/pm-rehearsal/study.html) · [Development log](docs/handoffs/20261231-original-cast-v71.md)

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

Twelve Node tests passed. Five exercise the new physical plans and verify that the open strings clear the fret crowns. Checks include independent MIDI fixtures, alternate voicing, a barre, drop D mapping, invalid grips, string exclusions, 1 ms target sampling and the loop seam. Isolated synthesized tones were within the two-cent test bound at 25%, 50%, 75% and 100%. Each attack started at its rounded sample with the first nonzero value one sample later.

Chromium sampled the deformed left hand at 72 poses per guitar, with 11 fretted contacts and 10 open strings across the four stationary grips. Each contact was assigned to the intended distal segment and within the correct fret bay. The pick tip matched each of 63 string targets per model within 0.001 mm. No sampled left-hand vertices entered the tapered fingerboard or rounded back. All five instrument selectors and their finish options (13 per Fender, 10 on the Casino), independent part choices, joint controls, mobile width, WebGL fallback, seek, loop modes, practice transport and the nine song configurations passed the browser suite.

| Model | Maximum absolute pad clearance | Minimum open clearance | Minimum sampled finger centerline spacing |
|---|---:|---:|---:|
| Stratocaster | 0.030 mm | 2.393 mm | 13.37 mm |
| Jaguar | 0.030 mm | 2.322 mm | 13.29 mm |
| Casino | 0.031 mm | 2.482 mm | 13.33 mm |

Pad clearance is the difference between the front of the string and the nearest surface at that string's center plane. Small negative values model slight overlap. The maximum column rounds up and minima round down. Finger spacing samples eight points per phalanx and excludes the thumb. Maximum sampled PIP and DIP flexion was 103.54° and 74.55° rounded up, within the 110° and 80° engineering limits. The four solved digits had less than 0.001 mm of segment-length error.

V7.0 measured 0.043 mm maximum absolute error and 2.225 mm minimum open clearance on these tapered string paths. V7.1 measured 0.031 mm and 2.322 mm. The same four known grips are used for calibration and evaluation. These values apply only to this exercise.

Run `python tests/cast.py` for the four identity checks and the 116-pose wrist test. At each sample the hand and arm boundaries on the study Strat were within 0.001 mm on both wrists. Repeating a seek produced the same wrist locations. In the sample window over the picking area, the lowest hand vertex was 5.14 mm above the nominal plane. This last check excludes the plectrum and uses a rectangular window, so it does not rule out contacts with hardware or collisions outside that area.

## Frame measurements

Run `python tests/performance.py`. These are 80 consecutive intervals per case in Playwright Chromium 156.0.8078.4 on Windows, ANGLE D3D11 on Intel UHD, i5-12450HX, 16 GB RAM. The system also reports an RTX 4050 Laptop GPU. Chromium used the integrated adapter. The benchmark advances the pose and renders the local rehearsal scene without audio decode. Timing varies with system load. The narrow viewport uses the same laptop GPU.

| Preset | View | Canvas pixels | Mean FPS | p95 frame ms |
|---|---|---:|---:|---:|
| Performance | Multi-view | 1045 × 470 | 60.0 | 16.8 |
| Balanced | Multi-view | 1045 × 470 | 60.0 | 16.7 |
| Balanced | Band | 1045 × 470 | 45.3 | 33.4 |
| High quality | Multi-view | 1567 × 705 | 40.3 | 33.4 |
| High quality | Player | 1567 × 705 | 60.0 | 16.7 |
| Performance | Multi-view at 390 CSS px | 368 × 380 | 60.0 | 16.8 |

V7.0 measured 53.9 FPS for Balanced multi-view and 46.6 FPS in the band view. V7.1 reached the 60 FPS target in Balanced multi-view in this run. The full band and high-quality multi-view remain below target. Treat differences between brief runs as indicative. Physical mobile performance and device output latency remain unmeasured. Next profile shadow passes and off-camera skinning on the discrete GPU and a real phone. See the [V7 development log](docs/handoffs/20261231-studio-v7.md) and [V6 measurements](https://github.com/vidanamario/pm-rehearsal/blob/2e34938/STATUS.md).

## Boundaries and next experiment

* These are virtual measurements at selected poses. They do not prove real contact force, buzzing, string deflection, full swept collision freedom, or anatomically correct motion for all players. The thumb, right hand and arms remain procedural approximations. Body appearance remains stylized.
* Timing checks validate the exercise data, rendered poses and PCM separately. Device output delay, dropped frames and screen-to-speaker sync require hardware capture. The song range loop uses the legacy frame-driven transport and can have a small boundary gap.
* No original recording was transcribed, replaced or certified. The study has no song import UI. The note path solver and F barre validator are engine fixtures. Live alternative tunings, legato and bends need dedicated animation and evidence.
* Next, record a consented two-angle reference for this exercise, review it with a guitarist, then test one authorized tab passage through a tempo change. See the [architecture and roadmap](docs/assessment.md) and [technology and licensing evaluation](docs/technology.md).
