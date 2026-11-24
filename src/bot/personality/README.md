# Ghost personality

The approved ghost is still rendered by `bot-avatars` in the existing React portfolio. Its smooth black/white appearance, two independent accessory slots, accessory hotspot and cropped picker row are retained.

## Editing

- `ghostConfig.ts` contains personality probabilities, timings, physical thresholds, game limits and special dates. Times are milliseconds and movement is CSS pixels unless a property says otherwise. Avatar material settings remain in the existing `../config.ts`.
- `ghostLines.ts` contains the editable voice. Each array is a separate shuffled pool. Keep quips to eight words and section tips to about 140 characters. Runtime length limits apply.
- `../accessories.ts` is the source of the existing picker IDs. The real IDs are `none`, `beret`, `beanie`, `party`, `crown`, `headphones`. Hats and headphones remain independently selectable. Clearing accessories removes both. The supplied cloche copy maps to the existing `beanie` ID, and party-hat copy maps to `party`. Every current ID has a pool. Add a new pool under `accessory` when adding an ID, otherwise the generic pool is used.
- `core.ts` holds the event bus, shuffle bags, speech arbitration, input classifiers, physics and game state.
- `runtime.ts` coordinates the live host. `siteInputs.ts` connects browser and site events. `PortfolioBot.tsx` connects React and the existing picker.

## Tips and routes

These snippets are examples for future authored content. They are not inserted into real portfolio pages.

```html
<section
  data-ghost-tip="This is where the redesign started."
  data-ghost-tip-id="redesign-introduction"
>
  ...
</section>
```

```html
<a href="/source" data-ghost-hover="The source is worth a look."> Source </a>
```

```tsx
<h2 data-ghost-tip="A small decision with a large effect.">Design decisions</h2>
```

Tips require at least 60% visibility for two seconds. If several qualify, the one nearest the viewport center wins. Blocked tips retry while still visible. Use a compact heading or paragraph as the observed element when a section is taller than the viewport. Tip IDs default to a hash of their text and are remembered in sessionStorage.

Hover tips need a desktop pointer resting for 900 ms. Route copy lives in `ghostLines.routes`. The two example route keys are empty arrays until you author their content. The router uses hashes, so a URL ending in `#/work/clinical-data-capture` uses the key `/work/clinical-data-capture`. The longest prefix wins, once per session.

## Speech

There is one shared bubble. It stays anchored to the ghost, uses 11px site text, stays within the viewport, and has a tail. Quips are content-sized up to 220px and tips up to 260px. A small spring follows movement. Accessory selection speech is placed away from the picker. All other speech is silenced while the picker is open.

Priority is section tip, game, physical reaction, route/hover, ambient/offer. A six-second global gap applies. Ordinary speech is additionally capped at three bubbles in a rolling minute. Mandatory fifth-poke and sulk lines are queued behind the gap and can exceed that ordinary cap during deliberate repeated pokes. Earlier pokes are mostly silent.

Ambient slots occur every 45–90 seconds while resting, visible and available. Wearing accessories changes the choice of pool. The rare pool occupies one in fifty ambient slots.

## Inputs and games

A body tap is a poke. The existing accessory hotspot still opens the picker on hover, focus or tap. Pokes do not intercept that hotspot. A stationary 600ms body press has a suspicious reaction and the first one offers games after the speech gap. Hovering for two seconds can trigger a personal-space reaction.

Drag still uses pointer capture, the existing five-pixel threshold, and the same small fast shiver. A fast release adds a friction-based glide and edge bounces. A gentle release or completed glide retains the existing return to the bottom edge/header and two-second sleep. Cancelled pointers release safely. Nav rectangles are cached outside the frame loop. Header perching is retained. Case studies retain their bottom-right resting corner and leftward gaze.

Game offers contain real keyboard-accessible buttons. Offers time out after six seconds. Nah and timeouts suppress offers for five minutes.

- Catch me lasts 20 seconds on desktop and 12 seconds on touch. Click/tap the ghost to win.
- Hide & seek peeks from an edge, hints after 25 seconds, and ends at 60 seconds.
- Party lasts six seconds, with a shared effects canvas and up to 100 preallocated confetti particles.
- Throw bounces and distance count toward local personal bests.

A picker opening, drag, or route change cancels an active game. Typing `ghost` or the Konami code starts Party. Typing `boo` startles him. Keyboard eggs ignore input, textarea, select and contenteditable targets. Reduced motion disables Catch me and animated Party; a keyboard Party request becomes a short glow. Hide & seek remains available.

## Storage and dates

All personality keys use `ghost:`. Reads, writes and resets are guarded for browsers that deny storage.

- localStorage contains visit count and game bests.
- sessionStorage contains seen tip, hover-tip and route IDs.
- An in-memory page guard prevents React StrictMode from double-counting visits.
- `?ghostreset=1` clears only `ghost:` keys once on page load.

Add a `{month, day, lines}` entry to `ghostConfig.specialDates`. Months are 1–12. Halloween and New Year's Day are provided, followed by a disabled zero-date placeholder.

## Debugging

Open the portfolio with `?ghostdebug=1` before the hash. The panel shows recent events, cooldowns, throw count, active game and best scores. It has buttons for every event, game start/end/win, storage reset, and Force speech. Force speech bypasses probability, cooldown and priority checks but still respects a hidden tab and picker silence.

Normal URLs render no debug controls. Test with:

```sh
node_modules/.bin/tsx --test src/bot/personality/tests/*.test.ts
node_modules/.bin/tsx scripts/ghost-frequency.ts
node_modules/.bin/tsc --noEmit
```

The frequency script uses production speech code, a deterministic seed and ten-minute scenarios. See `frequency-report.md`.

## Rendering and verification limits

The library composites the eyes, hats and headphones into a single canvas. Additional gestures therefore use whole-canvas squash, tilt, hops and wobble. Independent accessory lag, hat straightening and crown-pop physics are skipped to preserve the approved art and picker. The crown pool remains editable for a future separately layered renderer.

The host uses one requestAnimationFrame loop, stops it on hidden tabs, and uses a low-frequency scheduler when no movement is needed. The library retains its own internal animation scheduler for its existing blink, breathing and rendered poses. All new listeners, observers, timers and host frames are cleaned up. Physics and effects allocate no DOM in the frame loop. Layout reads occur in input/resize/observer callbacks, with cached frame-time bounds.

The managed preview relay was unavailable during implementation. Browser screenshots/frame strips, physical-phone 60fps and iOS Safari verification remain pending. Unit tests and the frequency report validate logic and simulated input, not those device/rendering claims.
