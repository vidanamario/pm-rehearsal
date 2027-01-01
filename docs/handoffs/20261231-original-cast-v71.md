# PM Rehearsal V7.1 · Original cast

This release follows the owner's direction to keep the four original personalities and focus the realism pass on the rhythm guitarist. The visual references are V6 at [2e34938](https://github.com/vidanamario/pm-rehearsal/tree/2e34938) and V7.0 at [0c6e81b](https://github.com/vidanamario/pm-rehearsal/tree/0c6e81b). The wearer, silhouette, facial hair, clothing and accessories identify each member. No public figure or new likeness is used.

## Character work

* Compared the original V6 face coordinates with the MakeHuman control mesh. The 4,337 original points match the shared young male, average build source. Restored the head width factors of 0.987, 1.04, 1.07 and 0.987 for rhythm, lead, bass and drums. Retained the skinned bodies and camera controls.
* Recut the collared shirts from suit 01 and shaped the tank from suit 04. The bassist uses the short sleeves of suit 06. Cloth shading follows the bind pose. The checked shirt, three arm bands and original colors remain attached as the body moves. Lead uses short04 under the curved brim. Rhythm and drums use swept guide curves, layered locks, fine strands and tapered tips. The bassist stays bald. Tinted eyewear and facial hair follow the head bone. The watch follows the fretting forearm.
* The first bob mesh crossed the eyes and hid the center part. Replaced it with the guide curves in `src/rigging/groom.js`. The close cameras draw additional strands. Face motion combines gaze, blinking, a small brow, cheek and lip expression, and head turns tied to musical time. Pose evaluation is independent of frame history.
* The 1,658 original hand quads map directly to the existing subdivided V6 hand. Transfer UVs per corner and split render vertices at atlas seams while retaining the original 6,653 contact vertices. Twenty forearm edges and their midpoints close each hand surface. Fit axial rotation from the ring, distribute it over three joints and match the boundary normals. The free picking fingers retain their link lengths while the index and thumb follow the pick. Recovery, follow-through and changes of direction use the existing stroke path.
* The first wrist revision increased the largest study pad error to 0.276 mm. Recalibrating the middle, ring and small-finger pad offsets at the new palm angle reduced it to 0.031 mm. All original test limits remain in place. The guitar models retain the [V7 physical plans](20261231-studio-v7.md). Restored the dark guard on Olympic White Strat and the cream guard on Lake Placid Blue Jaguar. Existing saved model and finish selections take priority.

## Reproduction and verification

The original [source list and pack hash](20261231-studio-v7.md) still apply. Use Python with NumPy and Pillow. Run `python tools/characters/build.py PATH_TO_LOCAL_CACHE` from the repo root. The compiler checks the source quads against the V6 subdivision retained in app.js. It writes the quantized, textured character scripts. Run these checks with Node and Python Playwright with Chromium installed.

```text
node --test
python tests/cast.py
python tests/browser.py
python tests/gallery.py PATH_OUTSIDE_REPO
python tests/performance.py
```

The [measurement record](../../STATUS.md) includes contact, spacing, angle and frame results. The new wrist test inspects the posed vertices in world space and verifies a repeated seek. Visual review covered the V6 cast, V7.0 comparisons, band, each face, front and side silhouettes, the pick and fretting hands, the shoulder and cutaway views and five instrument inspectors. The study render includes full speed and quarter-speed excerpts. It is a silent visual check. The nine-song regression uses silent fixtures. The audio tree, song data, study score and synthesis files are unchanged.

## Remaining work

The 90% realism goal is a subjective art direction. Close portraits still show grouped locks and simplified facial shading. The playing motion comes from the rig and musical clock. It has no measured performance capture or independent guitarist sign-off. Twisting, clothing overlap, thumb placement and grip pressure deserve additional camera and collision checks. The next useful reference is consented, synchronized front and side footage of the same exercise with the V6 appearance kept fixed.
