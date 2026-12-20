// Houseplant entrants manifest publisher.
//
// Why this little program exists:
//   The entrants meta does not scan sponsor pages by itself. It reads a
//   manifest from this repository, follows the bounty links inside, and
//   asks the house how many distinct people those bounties drew in.
//   So the whole job here is to hand over one clean, checked manifest.
//
// What "clean" means for this round:
//   * The manifest sits beside this source file, and we find it through
//     the module URL, so the launch directory never matters. The
//     grading sandbox starts the process from the filesystem root,
//     with the repository mounted read-only somewhere else entirely.
//   * Every entry must be an https link into make.fun's bounty area.
//     Anything else is a typo that would silently count nobody, and a
//     loud failure at intake beats a quiet zero at settlement.
//   * No link may repeat. A duplicated bounty would not double the
//     people counted, but it would mean the manifest was assembled
//     carelessly, so we refuse it outright.
//   * The output file is named BOUNTY.json, exactly. An earlier round
//     wrote a differently named file, passed intake, and then scored
//     zero on the leaderboard. That lesson is baked into the name
//     below and is not up for negotiation.
//
// Where the manifest lands:
//   MAKEFUN_OUTPUT_DIR wins when the runner sets it. Otherwise an
//   existing /output directory is the sandbox contract. For a local
//   smoke test with neither present, we fall back to an out folder
//   next to this file so a developer can inspect the result.
//
// The houseplant bounty itself is free to enter, one line long, and
// judged pairwise by an AI. None of that logic lives here; this file
// only points at it, carefully, and says so in the run log.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const manifestPath = join(here, "BOUNTY.json");
const bountyPrefix = "https://make.fun/bounty/";

function fail(message) {
  console.error(`houseplant-manifest: ${message}`);
  process.exit(1);
}

function loadManifest(path) {
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (err) {
    fail(`cannot read the manifest beside main.ts (${err.message})`);
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    fail(`the manifest beside main.ts is not valid JSON (${err.message})`);
  }
}

function checkedLinks(manifest) {
  const links = manifest && manifest.bounties;
  if (!Array.isArray(links) || links.length === 0) {
    fail('the manifest must list at least one link under "bounties"');
  }
  const seen = new Set();
  for (const link of links) {
    if (typeof link !== "string" || !link.startsWith(bountyPrefix)) {
      fail(`not a make.fun bounty link: ${String(link)}`);
    }
    if (link.length <= bountyPrefix.length) {
      fail(`bounty link has no slug after the prefix: ${link}`);
    }
    if (seen.has(link)) {
      fail(`bounty link appears twice: ${link}`);
    }
    seen.add(link);
  }
  return links;
}

function outputDirectory() {
  if (process.env.MAKEFUN_OUTPUT_DIR) {
    return process.env.MAKEFUN_OUTPUT_DIR;
  }
  if (existsSync("/output")) {
    return "/output";
  }
  return join(here, "out");
}

const links = checkedLinks(loadManifest(manifestPath));
const destination = outputDirectory();
mkdirSync(destination, { recursive: true });
const written = join(destination, "BOUNTY.json");
writeFileSync(written, JSON.stringify({ bounties: links }, null, 2) + "\n", "utf8");

for (const link of links) {
  console.log(link);
}
console.log(`houseplant-manifest: wrote ${links.length} bounty link(s) to ${written}`);
