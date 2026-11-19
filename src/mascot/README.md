# Portfolio mascots

The loader and home page mount the same articulated illustrations as the review lab. The original reference-image coordinate systems preserve the proportions of the approved still drawings.

## Artwork and theme

The paths and local attachment points live in `illustration/peter.ts` and `illustration/spider.ts`. Each ink pass draws the silhouette before the fill pass paints the clothing, face and suit markings. The spider badge and suit webbing move with their respective body parts. The renderer caches SVG nodes and changes their transform attributes. The live rigs omit inspection guides.

Peter uses the site's existing `html.dark` switch. The dark palette reverses filled and outlined areas, with fixed black pupils and white catchlights. Adjust the palette in `illustration/art.css`.

## Motion and scenes

- `poses.ts` contains the keyed actions, joint limits, damped secondary movement, two-bone walking solver and wrist coordinates. Walking phase follows distance traveled. A planted ankle maintains its world position through the stance.
- `LoaderSequence.ts` uses the existing asset, app and scene readiness signals. An offset web descent and suspended hold precede the release, landing, greeting, costume-change line and upward exit. Even an immediately completed load shows the entrance. The 200 ms intro fade is included in the completion budget.
- `HomeMascot.ts` manages Peter's entrance, bounded walks, sit and stand, pointer pickup, web-assisted drop and return. The figure is 128 px tall on phones and 168 px on desktop, subject to a short-viewport cap.
- `system.ts` handles pointer capture, the 500 ms entrance delay, safe-area and navigation measurements, the loader handoff and a single animation clock. It pauses in hidden tabs. Reduced motion shows static poses and suspends the clock when settled.
- `web.ts` draws the anchored curved thread, wrist click marks and landing dust in a preallocated, pointer-transparent SVG overlay.

## Review and tests

Open `/mascot-lab/` for both themes, scale controls, a matching-image overlay, the emblem at 600 px, joint guides, state selection, a time scrubber and mobile/desktop frame strips. The strips render the SVG poses at their scene viewport dimensions.

Run `pnpm test:mascot`, `pnpm exec tsc --noEmit` and `pnpm build`. The tests check actual silhouette overlap around pivots, planted foot travel in either direction, finite joint limits, loader timing, home interactions, visibility and teardown. Frame rates and browser-specific rendering require measurements on those devices.

Peter greets the visitor with a wave, turns toward his walk destination and pauses in a curious pose. The loader reserves about six seconds for the normal-motion entrance and farewell. Reduced motion bypasses that choreography.
