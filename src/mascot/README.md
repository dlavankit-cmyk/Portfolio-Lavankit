# Portfolio mascot system

The old Clover/sprite/canvas system is replaced by one local-space SVG skeleton renderer. Spider-Man belongs to the existing loader; Peter belongs to the home page. The portfolio's layout, theme toggle, Saturn scene, single loading bar and greeting remain in place.

## Review

Open `/mascot-lab` (or `/#/mascot-lab` on hosts without path fallback). This unlinked review page renders both characters in every named state on white and #0A0A0A. Use the time scrubber, play/pause, skeleton, joints, hitbox and 4× zoom controls. Expand the 600 px spider-emblem inspection.

Run `pnpm test:mascot`, `pnpm exec tsc --noEmit`, and `pnpm build`.

## Files and tuning

- `skeleton.ts`: `JOINT_LIMITS`, shared segment lengths, overlap radii, neutral pose and forward kinematics. Segments overlap their parent by ten design units; each local origin has a round cap.
- `renderer.ts`: `MascotRenderer` interface and the SVG renderer. A rig has a 240 × 440 viewBox, namespaced definitions, five depth groups and outline/fill passes. Only SVG transform **attributes** animate children. `PeterRig.ts` and `SpiderRig.ts` construct a renderer.
- `poses.ts`: pure state/time/phase → target pose. Feet use two-bone stance targets; breathing, eye blink, head look, hair and pendant are secondary controls. The walking phase is driven by world distance, not an unrelated timer.
- `springs.ts`: analytic critically damped joint springs, stiffness 120, with a 160 ms state blend. Reduced motion applies static poses.
- `theme.css`: exact `--m-*` tokens inherit `html.dark` immediately, without rebuilding or remounting SVG nodes. Lab cards explicitly override their theme.
- `emblem.ts`: a reusable symbol with an oval thorax/abdomen and eight separately curved legs, plus one local-space web pattern per rig. The live emblem uses the torso transform and clip.
- `web.ts`: preallocated catenary-style quadratic thread, a small anchor-web hint, dash drawing and dust shapes.
- `LoaderSequence.ts`: descend → hang/wave/clock → swing → landing → hi → change → exit. `step(dt,progress,complete,w,h)` is deterministic; the last ready job gates reveal. It speeds the farewell on completion and caps it at 2.15 s, leaving 200 ms for the existing loader's fade.
- `HomeMascot.ts`: delayed entrance, idle, sit/stand, bounded wandering, drag, drop and walk home. Resize caches home/safe-area/nav bounds. Tweak `nextSit`, `nextWander` and the bounded 46–58 px wander distance here.
- `system.ts`: the only mascot rAF loop, cached viewport geometry, pointer capture, SVG lifecycle and failure isolation. Pause/resume follows document visibility. There are no layout reads or node creation in its frame loop.

## Loader integration and events

`src/intro/boot.ts` reuses `#intro`, `[data-intro-stage]`, `[data-intro-bar]` and `[data-intro-greeting]`. The existing media-preload promises now expose completed-job progress as `window.__portfolioLoadProgress` (0–1). Application readiness, media readiness and dither readiness form the completion gate. Failed or timed-out media jobs count as settled, so a failed request cannot hold the loader forever.

Listen for `loader:progress` (`event.detail.progress`) or `loader:loadComplete`. `intro:reveal` mounts the home page, and `intro:done` starts Peter's 500 ms entrance delay. The loader's progress is no longer a decorative elapsed-time estimate.

## Triggering states

In the lab, each state already has a labeled card; scrub or play its time. In code call `poseFor(state,time,phase,yaw)` and `renderer.render(pose)`. Runtime drag/drop uses actual pointer events on Peter's painted SVG only: pick up, move, release. Picking up enables the right-wrist flick/glow pose; releasing draws a short web to the bottom, lands, then walks home. Idle sitting begins around 12 s; wandering stays near the home spot. Other portfolio routes hide Peter.

The mascot and bubble are `aria-hidden`, with no focusable children. Only Peter's painted SVG can receive pointer input. No extra navigation controls or loader indicators are added.

## Verification limits

Automated tests cover joint sweeps in 5° increments, capsule overlap, limit/spring stability, planted stance feet, loader deadlines (including low frame rates), home states, symbol structure, SVG identity, touch capture, theme identity, one-loop behavior, visibility and cleanup. Static SVG renders were inspected in both themes. Browser screenshot QA and mid-range-phone 60 fps measurements require an available browser/preview connection; they are not implied by the unit tests.
