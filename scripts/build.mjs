// Copies the static site into dist/ (no dependencies needed).
import { rmSync, mkdirSync, cpSync, existsSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
for (const p of ["index.html", "preview.html", "src", "assets", "_headers"]) {
  if (existsSync(p)) cpSync(p, `dist/${p}`, { recursive: true });
}
console.log("Built to dist/");
