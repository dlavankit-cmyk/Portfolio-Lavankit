# Deploy the portfolio on Cloudflare

This repository is a single Vite app. Run commands from the repository root.
The production output is `dist/`. Use Node 24.22.1 and pnpm 9.10.0 (pinned in
`.node-version` and `package.json`).

## Cloudflare Pages

Connect this repository and the `main` branch, then set:

- Root directory: repository root (leave blank).
- Build command: `pnpm run build`.
- Build output directory: `dist`.

Pages installs dependencies automatically. No `wrangler deploy` command is
needed in a Pages Git build. The site uses hash routes, so case-study URLs
work without server rewrites. Generated lab entry pages are included in `dist/`.

## Cloudflare Workers Builds

The error logs with a deploy command of `npx wrangler deploy` are from Workers
Builds. If using that setup, keep:

- Root directory: repository root.
- Build command: `pnpm run build`.
- Deploy command: `pnpm run deploy` (or `npx wrangler deploy`).

`wrangler.jsonc` deploys `dist/` as static assets with SPA fallback. No JavaScript
Worker entry point is required for an assets-only Worker, but this project now uses
a small one specifically for video seeking. The configured Worker
name is `lavankit-dariwal`; use the same name in the connected Cloudflare project.
Wrangler is pinned as a development dependency, so `npx` does not need to download
an unpinned version during deployment. Keep dev dependencies enabled during builds.
Cloudflare supplies deployment credentials; do not commit account tokens.

## Reproduce the build locally

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run deploy:check
```

`deploy:check` validates and packages the Worker deployment without publishing.
When dependencies change, run `pnpm install` and commit `pnpm-lock.yaml`.
This repository uses `pnpm-lock.yaml` as its dependency lockfile.

## Cloudinary media migration

The portfolio's 22 formerly Cloudinary-hosted files now live in `public/media/`.
Vite copies them into `dist/media/`. Keep each below the Workers static asset
limit of 25 MiB. The three oversized source recordings were encoded as H.264
MP4 with the original dimensions and a web-friendly metadata layout. Keep
the uncompressed Cloudinary downloads as a separate private backup.

For Cloudflare **Workers**, the existing Wrangler config routes only
`/media/*.mp4` through a small Worker that serves single byte-range requests
for video playback and seeking (including Safari's initial two-byte probe).
Other assets still use the static path. No R2 bucket or paid service is
required. Requests routed to Worker code count against the Workers invocation
allowance; check usage if traffic grows. Plain Vite preview does not test this
Worker; use Wrangler for deployment-parity tests.

```sh
pnpm run build
node --test workers/media.test.mjs
pnpm run deploy:check
pnpm exec wrangler dev --port 8787
```

Before replacing production, review the clinical case-study screenshots and
team photo for permission to keep them public. Test the homepage, both case
studies, and project-screen galleries on a non-production Workers preview.
On iPhone Safari, start each video and seek near the end. A request with
`Range: bytes=0-1` should return `206 Partial Content`, not `200`. Check
that the browser makes no requests to the former Cloudinary account.
Do not connect or deploy this branch to the production Worker before review.
