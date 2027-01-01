# Development log · PM Rehearsal 6.0

Based on 7a536a8. Branch `codex/20261231-guitar-study`. The repository and Pages path change from suno-rehearsal to pm-rehearsal. Preserve the original audio tree, song estimates, notices and bundled renderer. [Validation report](../../STATUS.md)

1. **af357c2** compared V5.2 with the checkout and documented the roadmap before changes. Keep the static architecture and add an independent testable exercise.
2. **6227e9b** added tuning, note positions, monophonic path planning, triad and barre checks, grip transitions and per-string timing. A short open-chord exercise makes pitch and contact independently measurable.
3. **de1b1da** reused the embedded hand weights and instrument frame. Coupled the two finger bends and corrected same-fret ordering. Early targets hovered several millimetres above strings. Per-digit pad offsets and a treble-side adjustment were calibrated against deformed geometry.
4. **1aa5d0f** added PCM and Chromium checks. Moved the idle ring finger to improve separation, cleared the thumb from the neck and included a no-WebGL path.
5. **17644b0** added three synchronized viewports, optional joint projection, monochrome controls, upcoming rhythm chord diagrams and a range loop over the six-part energy envelope. Each frame evaluates the rig once. The subviews reuse it. The mockup inspired the interaction design. No reference photos were embedded.
6. **e8545e4** added lazy model construction, player-specific finishes, lighting, breath and gaze changes. Guitar-local X scales the normalized 354-unit fretboard to the selected scale. The hand targets and fret wires share that transform. Scale changes do not transpose or resynthesize the existing recordings.

## Model references

Original procedural approximations use [Stratocaster](https://www.fender.com/products/player-ii-stratocaster) proportions at 25.5 inches, the [Jaguar](https://www.fender.com/articles/instruments/60-anniversary-jaguar) offset body and 24-inch scale, and the [Casino](https://www.gibson.com/products/epiphone-casino-natural-1) at 24.75 inches with twin dog-ear pickups and a trapeze tailpiece. The [Precision](https://www.fender.com/products/player-ii-precision-bass) and [Jazz](https://www.fender.com/products/player-ii-jazz-bass) use 34-inch scales with split and twin pickups respectively. These are visual interpretations with common string spacing per instrument family, a shared 22-fret renderer and simplified hardware. Finishes are selectable palettes, independent of manufacturer catalogs.

For future maintenance, keep the score and target tests independent of the camera. Run the geometry checks whenever changing scale, finger lengths, palm placement, pad offsets or the source mesh.
