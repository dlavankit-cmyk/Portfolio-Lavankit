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
Worker entry point is required for an assets-only Worker. The configured Worker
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
