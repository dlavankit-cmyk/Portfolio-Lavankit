# Expressive ghost face

The neutral ghost uses the same body path, smooth shading, colors, eye projection and neutral eye stroke as the existing `bot-avatars` renderer. The new code provides separate face and gesture drawing passes through that renderer. Drag positions, throw physics, accessory picker markup, speech duration, rate limits and game state remain owned by the existing personality runtime.

## Files

- `expressions.ts` defines each expression's two eyes, mouth, accents and posture.
- `config.ts` contains face timing, dimensions, springs, blink and motion settings.
- `model.ts` blends expression weights and controls blink, gaze, gestures, mouth rhythm and event mappings.
- `geometry.ts` produces the same 64-point topology for each eye and mouth variant.
- `renderer.ts` retains the library body and inserts the face inside its existing curved-surface clip.
- `controller.ts` subscribes to events and is advanced by `GhostRuntime`'s existing frame loop.
- `GhostLab.tsx` is the `/ghost-lab/` review page. Its animated previews share one lab clock.

## Adding or changing expressions

Add an ID to `expressionNames` and a corresponding pose to `expressions`. Each pose has:

- `left` and `right` eye width, height, tilt, roundness, x/y offsets, top and bottom lid covers, top-lid angle and shape.
- A mouth with visibility, width, height, curve, skew, x/y offsets and shape.
- Optional monochrome blush, sweat, tear, sparkle or z weights.
- Gaze, tilt, puff and sag values.

Start from the neutral pose helper. Neutral has two original oval eyes and zero mouth visibility. Lids clip the eyes to reveal the unchanged shaded body underneath. They do not paint over it with a flat color. The oval eye uses the original neutral stroke geometry. Other variants use numerically blended filled contours, with no sprite sheets or frame swaps. The mouth is always a filled contour.

The lab lets you select every expression at 1×, 2× and 4×, against both themes, with any existing hat and optional headphones. Expand Every face parameter for all eye and mouth controls. It also includes reaction buttons, 0.25× motion, freeze, pointer gaze and a talking test.

## Interaction playground

The `/ghost-lab/` page includes a stage that accepts taps, long presses and drags. Its sequence buttons replay pickup/drag/drop, throw/edge/bounce, shake, six poke tiers, sleep/wake, catch, hide-and-seek, party and accessory changes. The event buttons cover the full personality event list, plus the over-text landing and specific game outcomes. Reactions use the same `mapEvent` and `SpeechEngine` pools as the live bot; the speech controls can force a line or preview its configured odds.

The interaction sliders adjust body response, expression intensity, reaction hold, playback speed, blink frequency and quip chance in the lab only. Use the ghost's `ghostConfig.ts` and `face/config.ts` files to change the corresponding production defaults. The lab canvas explicitly disables the optional whirl trail and filter shadows so the ghost has a clean floating silhouette. Its demo movement also stops under `prefers-reduced-motion`.

## Tuning motion

`fastSpring` is the fast reaction settling time in seconds. `moodSpring` is the gentler mood settling time. Blending uses an analytic critically damped spring with explicit bounds and normalized weights.

`FaceModel.set(name, now, intensity, hold, gesture, then)` selects a reaction and an optional following mood. Intensity is bounded to 0–1. `mapEvent` is the editable link between personality events and expressions. Silent events still reach the face, including early pokes that produce no speech.

The face applies parallax and foreshortening on top of the library's spherical eye projection. Gaze can follow the pointer, the speech bubble, a newly selected accessory or a section-tip element. Blinks have their own clock and composite over the expression. Sleep closes the eyes without losing their readable dash shape.

Body bob, breathing, hem ripple, velocity lean and gesture targets use the same host clock. Squash is anchored at the hem and counter-scaled horizontally. There is a small damped front-accessory rotation, limited to three degrees, while the rear headphone arch stays attached to the body. This retains the original accessory artwork and avoids deforming or detaching it.

Reduced motion disables continuous bob, hem ripple and gestures. Face weights settle quickly without movement effects. Hidden tabs pause the host frame loop.

## Assigning an expression to a line

Plain strings keep their event's default face. Any line pool can also use objects:

```ts
pickup: [
  "Please please please",
  { text: "Handle with care", expression: "worried", intensity: 0.8 },
];
```

The text, shuffle order, duration, priorities and cooldowns still pass through the existing speech engine. The bubble carries optional expression metadata to the face. The live bubble displays its existing full text immediately. Mouth animation follows a deterministic virtual reading of that text across the same bubble lifetime. Vowels open wider, consonants narrow the mouth, spaces and punctuation close it, questions lift the eyes, and exclamations add a small body pulse. After the bubble ends, the mouth holds closed for 300ms and fades out over 150ms.

No bubble is needed for an expression. To trigger a face-only response, emit an existing personality event or call `FaceModel.set`.

## Rendering compatibility

The bridge is verified against `bot-avatars@0.2.2`, now pinned in the package and lockfile. Its exported frame renderer draws body, clipped face and front accessories in that order. The bridge substitutes only the two face eye strokes, draws the custom mouth inside the same clip, and applies a small spring offset to the front-accessory pass.

Accessory attachment bounds use the immutable ghost path. This prevents hem animation from invalidating the library's raster attachment cache every frame. The live ghost no longer mounts the library's animated React component. Cropped picker previews retain the existing paused library component.

When updating that library, repeat the neutral pixel comparison and accessory sheets before changing the pinned version.

## Verification and review artifacts

`public/ghost-lab/` contains:

- Neutral comparisons against the original renderer at 80px and 320px in both themes.
- The full expression contact sheet in light and dark.
- Expression sheets for every hat, both with and without headphones.
- A talking strip.
- Throw → edge → dizzy, pickup → worried → relieved, poke escalation and sleep → wake strips.

The software comparison produced zero differing RGBA values for neutral at 1× and 4×, including crown plus headphones. These compare against the current renderer source. The latest request supplied no separate screenshot file for an additional source-image overlay.

The artifacts use the production renderer with a software canvas. They are not browser screenshots. The managed browser preview relay was unavailable, so live browser screenshots, physical-phone frame rate and iOS Safari verification remain pending.

Run the logic and regression tests with:

```sh
node_modules/.bin/tsx --test src/bot/face/tests/*.test.ts src/bot/personality/tests/*.test.ts
node_modules/.bin/tsc --noEmit
node_modules/.bin/tsx scripts/ghost-frequency.ts
```
