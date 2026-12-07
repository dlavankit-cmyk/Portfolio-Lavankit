# Performance optimization verification

The design, copy, visible animations, five-second intro minimum, wipe timing,
and navigation destinations were preserved.

## Changes

- The loader preloads only the hero and avatar needed for Home. Removed early
  requests for five case-study images and the 31,690,310-byte old UI video.
  Those assets remain available on their actual routes.
- Re-encoded the 1672 × 941 hero as lossless WebP. Original: 2,081,637 bytes;
  optimized: 1,475,348 bytes. Every decoded RGBA pixel matches. The avatar is
  an unchanged local copy of the original JPEG.
- Generated the existing transition textures ahead of time. Every RGBA pixel
  was checked against the original JavaScript formulas. This removes more than
  1.5 million startup pixel iterations and synchronous canvas PNG encoding.
- Split case-study route modules and warm them on pointer/focus interaction.
  React transitions retain the previous screen while a route module loads.
- Initialize planet engines near the viewport; stop their RAF when off-screen
  and resume at the original frame rate. Pause testimonial and footer animation
  work off-screen. Cache footer geometry outside its animation loop.
- Self-host the same Bodoni Moda font and remove the remote CSS import.
- Add cache headers for versioned media/fonts and Vite's hashed assets.
- Disable unnecessary WebGL drawing-buffer preservation.

## Evidence and limitations

The old startup asset list totaled 36,174,039 bytes at full resource sizes. The
new list totals 1,708,729 bytes, including the precomputed transition textures.
This is a comparison of scheduled resources, not measured browser transfer:
video range requests and browser prefetch behavior can change actual transfer.

TypeScript and production build passed. All 26 mascot/face tests passed.
Pixel-preservation and engine RAF pause/resume checks passed.

A live mobile Lighthouse run against
https://lavankit-dariwal.dlavankit.workers.dev/ failed with
`net::ERR_CERT_AUTHORITY_INVALID` in this environment's Chromium/proxy setup.
The public PageSpeed API also returned its daily quota limit. No new Lighthouse
score is claimed. Re-run the same mobile Lighthouse audit after Cloudflare's
GitHub deployment completes. The existing 5-second loader minimum can still
contribute to perceived loading metrics; it was kept as requested.
