# PM Rehearsal · 7.2

[Simple mode](https://vidanamario.github.io/pm-rehearsal/) · [Advanced mode](https://vidanamario.github.io/pm-rehearsal/advanced.html) · [Open chord study](https://vidanamario.github.io/pm-rehearsal/study.html) · [Homepage and navigation](docs/handoffs/20270101-codex-rehearsal-home.md) · [V7.2 log](docs/handoffs/20270101-v72-styles.md)

The nine existing arrangements remain listening-based estimates. The four-bar study is a separate deterministic exercise. No external service or new runtime dependency is required.

## V7.2 character styles

Realistic is the default. Anime and Arcade 3D change the look and expressive gestures. All three use the same contact geometry. Run `python tests/styles.py` for the nine style and instrument combinations. The same 72 poses and 63 pick targets per combination give 648 pose checks and 567 pick checks in total. The maximum absolute contact error stayed at 0.031 mm, rounded up, as in V7.1.

Run `python tests/motion.py --compare` for the 800-sample V7.1 comparison. The median angle between the forearm and the hand axis fell from 67.48° to 57.16° on the fretting side and 37.71° to 33.33° on the picking side. Peak picking elbow displacement increased slightly, from 9.11 to 9.27 mm per 16 ms. See the [motion table](docs/handoffs/20270101-v72-styles.md) for details and limitations.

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

V7.0 measured 0.043 mm maximum absolute error and 2.225 mm minimum open clearance on these tapered string paths. Both V7.1 and V7.2 measured 0.031 mm and 2.322 mm. The same four known grips are used for calibration and evaluation. These values apply only to this exercise.

Run `python tests/cast.py` for the four identity checks and the 116-pose wrist test. At each sample the hand and arm boundaries on the study Strat were within 0.001 mm on both wrists. Repeating a seek produced the same wrist locations. In the sample window over the picking area, the lowest hand vertex was 5.57 mm above the nominal plane. This last check excludes the plectrum and uses a rectangular window, so it does not rule out contacts with hardware or collisions outside that area.

## Frame measurements

Run `python tests/performance.py`. These are 80 consecutive intervals per case in Playwright Chromium 156.0.8078.4 on Windows, ANGLE D3D11 on Intel UHD, i5-12450HX, 16 GB RAM. The system also reports an RTX 4050 Laptop GPU. Chromium used the integrated adapter. The benchmark advances the pose and renders the local rehearsal scene without audio decode. Timing varies with system load. The narrow viewport uses the same laptop GPU.

| Preset | View | Canvas pixels | V7.1 rerun FPS | V7.2 FPS | V7.2 p95 ms |
|---|---|---:|---:|---:|---:|
| Performance | Multi-view | 1045 × 470 | 57.8 | 60.0 | 16.7 |
| Balanced | Multi-view | 1045 × 470 | 42.1 | 51.1 | 33.3 |
| Balanced | Band | 1045 × 470 | 21.7 | 39.3 | 33.4 |
| High quality | Multi-view | 1567 × 705 | 30.8 | 36.1 | 33.4 |
| High quality | Player | 1567 × 705 | 59.3 | 44.9 | 33.4 |
| Performance | Multi-view at 390 CSS px | 368 × 380 | 60.0 | 60.0 | 16.8 |

The table compares a local rerun of the V7.1 code with V7.2 in Realistic mode on the same laptop. The previous [V7.1 release measurements](https://github.com/vidanamario/pm-rehearsal/blob/7a9511f/STATUS.md) were 60 FPS for Balanced multi-view and 45.3 FPS in the band view. The differences between those readings and the rerun show the variability of short samples. The final V7.2 run followed geometric detail reduction at a distance, cached hair construction and a faster hand normal calculation. High-quality Player still renders the dense face and layered hair and ran slower than the V7.1 rerun. Try Performance for smooth playback. Physical phone performance, discrete GPU results and device playback latency remain unmeasured.

## Boundaries and next experiment

* These are virtual measurements at selected poses. They do not prove real contact force, buzzing, string deflection, full swept collision freedom, or anatomically correct motion for all players. The thumb, right hand and arms remain procedural approximations. Body appearance remains stylized.
* Timing checks validate the exercise data, rendered poses and PCM separately. Device output delay, dropped frames and screen-to-speaker sync require hardware capture. The song range loop uses the legacy frame-driven transport and can have a small boundary gap.
* No original recording was transcribed, replaced or certified. The study has no song import UI. The note path solver and F barre validator are engine fixtures. Live alternative tunings, legato and bends need dedicated animation and evidence.
* Next, record a consented two-angle reference for this exercise, review it with a guitarist, then test one authorized tab passage through a tempo change. See the [architecture and roadmap](docs/assessment.md) and [technology and licensing evaluation](docs/technology.md).
