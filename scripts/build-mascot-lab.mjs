import { mkdir, copyFile } from "node:fs/promises";
// Materialize the unlinked review route for static hosts without SPA rewrites.
await mkdir("dist/mascot-lab", { recursive: true });
await copyFile("dist/index.html", "dist/mascot-lab/index.html");

await mkdir("dist/bot-lab", { recursive: true });
await copyFile("dist/index.html", "dist/bot-lab/index.html");

await mkdir("dist/ghost-lab", { recursive: true });
await copyFile("dist/index.html", "dist/ghost-lab/index.html");
