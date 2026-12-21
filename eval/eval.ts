import fs from "node:fs";
import { extractText, getDocumentProxy } from "unpdf";
import { askGemini, MODEL, PROMPTS, type PromptVersion } from "../src/lib/gemini";
import type { Row } from "../src/lib/schema";

// Checks how accurate the AI is against my own labels.
//
//   npm run eval -- dev v0       (then v1, v2...)
//   npm run eval -- heldout v1   (only once, with the final prompt)
//
// Each outline goes in eval/dev or eval/heldout as name.pdf (or name.txt), with
// my labels in name.gold.json: { "assessments": [ ...rows... ] }. Label with the
// rules in src/lib/schema.ts, and use the outline's own wording for titles.
// AI answers are saved in eval/cache so running again doesn't use quota.

try {
  process.loadEnvFile(".env.local");
} catch {}

const set = process.argv[2];
const version = process.argv[3] as PromptVersion;
if (!["dev", "heldout"].includes(set) || !PROMPTS[version]) {
  console.log("Usage: npm run eval -- dev v0");
  process.exit(1);
}
if (set === "heldout" && fs.existsSync("eval/results.md") && fs.readFileSync("eval/results.md", "utf8").includes("| heldout |")) {
  console.log("Held-out was already run. Only run it once.");
  process.exit(1);
}

const sameTitle = (a: string, b: string) => a.toLowerCase().trim() === b.toLowerCase().trim();
const showDate = (r: Row) => r.dueDate ?? (r.dueWeek ? "week " + r.dueWeek : "none");

let total = 0;
let found = 0;
let datesRight = 0;
let weightsRight = 0;
let extra = 0;
const mistakes: string[] = [];

async function main() {
  fs.mkdirSync("eval/cache", { recursive: true });
  const names = fs.readdirSync("eval/" + set).filter((f) => f.endsWith(".gold.json")).map((f) => f.replace(".gold.json", ""));

  for (const name of names) {
    const path = `eval/${set}/${name}`;
    const cache = `eval/cache/${set}-${name}-${version}.json`;
    let answer: Row[];

    if (fs.existsSync(cache)) {
      answer = JSON.parse(fs.readFileSync(cache, "utf8"));
    } else {
      const text = fs.existsSync(path + ".txt")
        ? fs.readFileSync(path + ".txt", "utf8")
        : (await extractText(await getDocumentProxy(new Uint8Array(fs.readFileSync(path + ".pdf"))), { mergePages: true })).text;
      console.log("Asking Gemini about " + name);
      const result = await askGemini(text, version);
      // a failed call (busy server, quota) shouldn't count as "found nothing"
      if (!result.rows) {
        console.log(`${name} failed: ${result.error} Nothing was scored. Run the same command again later.`);
        process.exit(1);
      }
      answer = result.rows;
      fs.writeFileSync(cache, JSON.stringify(answer, null, 2));

      await new Promise((r) => setTimeout(r, 6000)); // stay under the per-minute limit
    }

    const gold: Row[] = JSON.parse(fs.readFileSync(path + ".gold.json", "utf8")).assessments;
    for (const g of gold) {
      total++;
      const a = answer.find((row) => sameTitle(row.title, g.title));
      if (!a) {
        mistakes.push(`${name}: missed "${g.title}"`);
        continue;
      }
      found++;
      if (a.dueDate === g.dueDate && a.dueWeek === g.dueWeek) datesRight++;
      else mistakes.push(`${name}: "${g.title}" date should be ${showDate(g)}, got ${showDate(a)} ("${g.dateText}")`);
      if (a.weightPercent === g.weightPercent && a.countBest === g.countBest) weightsRight++;
      else mistakes.push(`${name}: "${g.title}" weight should be ${g.weightPercent}, got ${a.weightPercent}`);
    }
    for (const a of answer) {
      if (!gold.some((g) => sameTitle(g.title, a.title))) {
        extra++;
        mistakes.push(`${name}: extra row "${a.title}"`);
      }
    }
  }

  const pct = (a: number, b: number) => `${Math.round((a / Math.max(b, 1)) * 100)}% (${a}/${b})`;
  const row = `| ${set} | ${version} | ${pct(found, total)} | ${pct(datesRight, found)} | ${pct(weightsRight, found)} | ${extra} | ${MODEL} |`;
  console.log(row);

  // add this run to results.md (make the file the first time)
  let results = fs.existsSync("eval/results.md")
    ? fs.readFileSync("eval/results.md", "utf8")
    : "# Eval results\n\nTarget: 90% for each. Dates and weights are out of the rows found.\n\n| Set | Prompt | Found | Dates right | Weights right | Extra rows | Model |\n| --- | --- | --- | --- | --- | --- | --- |\n";
  const [table, ...rest] = results.split("\n## ");
  results = table.trimEnd() + "\n" + row + "\n";
  for (const part of rest) results += "\n## " + part.trimEnd() + "\n";
  results += `\n## Mistakes: ${set} ${version}\n\n` + (mistakes.map((m) => "- " + m).join("\n") || "None.") + "\n";
  fs.writeFileSync("eval/results.md", results);
  console.log("Saved to eval/results.md");
}

main();