import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const reportPath = resolve("coverage/lcov.info");
const report = readFileSync(reportPath, "utf8");
const expected = [
  "index.js",
  ...Array.from(new Bun.Glob("src/**/*.js").scanSync(".")).sort(),
];
const records = new Map();
let current;
for (const line of report.split(/\r?\n/)) {
  if (line.startsWith("SF:")) {
    current = {
      lines: [],
      branches: [],
      functionsFound: 0,
      functionsHit: 0,
      linesFound: 0,
      linesHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    };
    records.set(
      line
        .slice(3)
        .replaceAll("\\", "/")
        .replace(/^.*?(?=(?:src\/|index\.js))/, ""),
      current,
    );
  } else if (line.startsWith("DA:") && current) {
    current.lines.push(Number(line.split(",")[1]));
  } else if (line.startsWith("BRDA:") && current) {
    current.branchesFound++;
    if (line.split(",")[3] !== "-" && Number(line.split(",")[3]) > 0)
      current.branchesHit++;
  } else if (line.startsWith("FNF:") && current) {
    current.functionsFound = Number(line.slice(4));
  } else if (line.startsWith("FNH:") && current) {
    current.functionsHit = Number(line.slice(4));
  } else if (line.startsWith("LF:") && current) {
    current.linesFound = Number(line.slice(3));
  } else if (line.startsWith("LH:") && current) {
    current.linesHit = Number(line.slice(3));
  }
}

const normalize = (file) => file.replaceAll("\\", "/");
const missing = expected.filter((file) => !records.has(normalize(file)));
const failures = [];
for (const file of expected) {
  const record = records.get(normalize(file));
  if (!record) continue;
  const missedLines = record.linesFound - record.linesHit;
  const missedFunctions = record.functionsFound - record.functionsHit;
  const missedBranches = record.branchesFound - record.branchesHit;
  if (missedLines || missedFunctions || missedBranches)
    failures.push(
      `${file}: ${missedLines} uncovered lines, ${missedFunctions} uncovered functions, ${missedBranches} uncovered branches`,
    );
}

const branchDataAvailable = [...records.values()].some(
  (record) => record.branchesFound > 0,
);
if (!branchDataAvailable)
  console.warn(
    "Bun's LCOV output contains no branch records; branch coverage cannot be measured by this Bun version.",
  );

if (missing.length || failures.length) {
  if (missing.length)
    console.error(`Missing coverage files: ${missing.join(", ")}`);
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
