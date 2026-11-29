# Portfolio mascots

Peter and Spider-Man share the local SVG rig in production and in `/mascot-lab/`. Peter's ink, paper, hair and eyes have the same values in both themes. The site's dark class enables a pale outer edge derived from the composited, animated silhouette. Clothing details and the chest emblem follow their local joint transforms.

## Scenes and controls

The existing loader consumes real media, app and scene readiness. Spider-Man descends, hangs, greets the visitor and exits on a web. Completed loads accelerate the sequence so the final 200 ms fade fits within 2.4 seconds. Reduced motion skips that sequence.

After the intro, Peter walks in, greets the visitor and tucks the web-patterned suit into his backpack. Hover or tap to reveal the mask button. Tab also reaches that button. Dragging starts after six pixels of pointer travel. Release selects a weighted web anchor, with a different anchor and outcome from the previous release.

The hash router's case studies start with `#/work/`. Spider-Man clings to the right edge there. The mask button is suppressed and a released character returns to the wall. The preferred home persona is stored in session storage when available.

## Implementation

- `Director.ts` handles persona, mode, transitions, storage, flights, wall positioning and return to the home scene.
- `HomeMascot.ts` handles local walking distances, safe-area placement, entrance, tucking, sitting and standing.
- `poses.ts` provides timed movement, critically damped joint tracking, stance foot targets, hair, pendant and backpack motion.
- `illustration/flex.ts` interpolates sole, toe, lace, tuft and eye contours. The gait solver uses the transformed sole's vertical extremum when placing an ankle.
- `illustration/features.ts` supplies the finger configurations and facial targets for both characters.
- `system.ts` owns the mascot animation clock, prebuilt rigs, pointer capture, chip, route changes, bounds caching and effect positioning.
- `web.ts` updates the preallocated thread, anchor detail, wrist pulse and dust.

## Verification

Run `pnpm test:mascot`, `pnpm exec tsc --noEmit` and `pnpm build`. The suite includes parent/child overlap sweeps, 200-frame sole contact, loader deadlines, theme identity, pointer and route behavior, nonrepeating web releases and teardown. The lab includes render sheets, both viewport sizes, and local reference-file overlays. SVG frame strips are software renders. Browser and physical-device performance require separate measurements.
