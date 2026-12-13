import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The review is one sentence, built from two beats:
// - the product verdict: being human arrived unfinished — the subject
//   is named outright, and the review frame (arrived, warranty,
//   instructions) makes it squarely a product review of being human;
// - the defects: it leaks feelings at 3am, and the warranty expired
//   before the owner learned the instructions. The angle is specific
//   to everyday human life — 3am feelings, a manual nobody read —
//   and the sentence closes with its star rating, which is part of
//   the joke: one star for a product that shipped broken.
// "3am" is written without periods on purpose: "3 a.m." would read
// as extra sentence breaks to a naive sentence counter.
const VERDICT_BEAT = "Being human arrived unfinished:";
const DEFECTS_BEAT =
  "leaks feelings at 3am, warranty expired before I learned the instructions";
const RATING_BEAT = "— one star.";

function buildLine(): string {
  return `${VERDICT_BEAT} ${DEFECTS_BEAT} ${RATING_BEAT}`;
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 180
// characters, not only white space. This line is 117 chars.
// The brief also requires a single sentence of 25 words or fewer that
// ends with a star rating. This line is 18 words.
const MIN_CHARS = 1;
const MAX_CHARS = 180;
const MAX_WORDS = 25;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function wordCount(line: string): number {
  return line.trim().split(/\s+/).length;
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  if (!line.startsWith(`${VERDICT_BEAT} ${DEFECTS_BEAT} ${RATING_BEAT}`)) {
    fail("entry beats did not compose cleanly");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  // No trailing whitespace: a stray space or tab at the end would
  // silently inflate the character count and leave a ragged line.
  if (/[ \t]$/.test(line)) {
    fail("entry must not end with trailing whitespace");
  }
  // Single sentence: exactly one terminal period, at the end, and no
  // other sentence-ending punctuation anywhere in the line.
  const terminators = (line.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1 || !line.endsWith(".")) {
    fail(`entry must be a single sentence, found ${terminators} terminators`);
  }
  // 25 words or fewer.
  const words = wordCount(line);
  if (words > MAX_WORDS) {
    fail(`entry is ${words} words, limit is ${MAX_WORDS}`);
  }
  // Squarely a product review of being a human, closing with the rating.
  if (!line.startsWith("Being human")) {
    fail("entry must name its subject: being human");
  }
  if (!line.endsWith("one star.")) {
    fail("entry must close with its star rating");
  }
  if (!line.includes("warranty")) {
    fail("entry must hold the product-review frame: the warranty");
  }
  if (!line.includes("3am")) {
    fail("entry must hold the specific angle: feelings leaking at 3am");
  }
  // Guard the deliberate "3am" spelling: a dotted "3 a.m." would read
  // as extra sentence breaks to a naive sentence counter and break
  // the single-sentence requirement above.
  if (/3\s?a\.m\./i.test(line)) {
    fail("entry must spell the hour '3am', never dotted '3 a.m.'");
  }
  // Exactly one em-dash: the separator before the star rating.
  if ((line.match(/—/g) ?? []).length !== 1) {
    fail("entry must hold exactly one em-dash, before the rating");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
