// make-fun-meta-entrants-20261220
// Entrants-meta entry: name the free houseplant bounty so the
// leaderboard can count the people it brought in. The manifest is
// resolved relative to this file, never the working directory.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const sourceDir = dirname(fileURLToPath(import.meta.url));
const manifestFile = fileURLToPath(new URL("./BOUNTY.json", import.meta.url));

let parsed;
try {
  parsed = JSON.parse(readFileSync(manifestFile, "utf8"));
} catch (err) {
  console.error(`Unable to parse BOUNTY.json next to main.ts: ${err.message}`);
  process.exit(1);
}

const entries = parsed ? parsed.bounties : undefined;
if (!Array.isArray(entries) || entries.length === 0) {
  console.error('Expected BOUNTY.json to list at least one bounty under "bounties".');
  process.exit(1);
}

const unique = new Set();
for (const entry of entries) {
  if (typeof entry !== "string" || !entry.startsWith("https://make.fun/bounty/")) {
    console.error(`Entry is not a make.fun bounty link: ${String(entry)}`);
    process.exit(1);
  }
  if (unique.has(entry)) {
    console.error(`Bounty link listed more than once: ${entry}`);
    process.exit(1);
  }
  unique.add(entry);
}

let destination;
if (process.env.MAKEFUN_OUTPUT_DIR) {
  destination = process.env.MAKEFUN_OUTPUT_DIR;
} else if (existsSync("/output")) {
  destination = "/output";
} else {
  destination = join(sourceDir, "out");
}

mkdirSync(destination, { recursive: true });
const destinationFile = join(destination, "BOUNTY.json");
writeFileSync(destinationFile, JSON.stringify({ bounties: entries }, null, 2) + "\n", "utf8");

// Echo each bounty link so the run log shows exactly what was counted.
entries.forEach((entry) => console.log(entry));
console.log(`Saved ${entries.length} entrant-drawing bounties to ${destinationFile}`);
