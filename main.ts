// Saltmere Crossing hand-in: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit library. Deterministic:
// two runs over the same repository write identical bytes.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
for (const part of ["game", "screenshots"]) {
  rmSync(join(outputDir, part), { recursive: true, force: true });
  cpSync(join(repoRoot, part), join(outputDir, part), { recursive: true });
}

const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Saltmere Crossing handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
