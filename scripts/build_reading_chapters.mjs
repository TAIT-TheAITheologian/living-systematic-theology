// Regenerates the 23 non-governing public reading pages from the single
// authoritative public Systematic mirror. Run after Drive -> GitHub sync.
// Usage: node scripts/build_reading_chapters.mjs [--check]
import fs from "node:fs";
import path from "node:path";

const check = process.argv.includes("--check");
const sourcePath = "LIVING_SYSTEMATIC_THEOLOGY.md";
const outDir = "THEOLOGY/CHAPTERS";
const src = fs.readFileSync(sourcePath, "utf8");
const headings = [...src.matchAll(/^## (\d+)\. ([^\n]+)$/gm)];
if (headings.length !== 23) throw Error(`Expected 23 sections; found ${headings.length}`);
const version = src.match(/\*\*VERSION ([0-9]+\.[0-9]+)\*\*/)?.[1];
if (!version) throw Error("Cannot determine version from Systematic header");
fs.mkdirSync(outDir, { recursive: true });

function write(target, content) {
  const file = path.join(outDir, target);
  if (check) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== content)
      throw Error(`Generated reading copy differs from its source: ${file}`);
  } else fs.writeFileSync(file, content, "utf8");
}
function titleCase(s) {
  return s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/'S\b/g, "'s");
}
// Keep reading aids separate from the published theological text.
const questions = [
  "How can we tell when our theology needs to change?",
  "How should we read a passage in its context?",
  "How does Scripture speak of the Father, Son and Holy Spirit?",
  "How does God carry out his purposes in history?",
  "What does it mean to bear God’s image in a fallen world?",
  "Who is Jesus Christ, and what did he accomplish for us?",
  "What did Christ’s death accomplish, and for whom?",
  "How does the Holy Spirit work in the church?",
  "What does it mean to be saved by grace?",
  "How does Scripture describe God’s call to everyone who hears the gospel?",
  "How do God’s promises and warnings shape our assurance?",
  "How do the biblical covenants fit together?",
  "How do we recognize when a promise has been fulfilled?",
  "How does Scripture relate Israel, the nations and the church?",
  "What becomes of the land promised to Abraham?",
  "How does Jesus fulfill the promise to David?",
  "What does Scripture reveal about the return of Christ?",
  "How should we read Ezekiel’s vision of the temple?",
  "How does obedience fit into a life of grace?",
  "What is the church called to do?",
  "What can we know about the unseen conflict?",
  "How does faith shape our choices, prayers and witness in suffering?",
  "What hope does Scripture hold out beyond death?",
];
if (questions.length !== headings.length) throw Error("Chapter introductions are out of sync");
function readingHeader(title, introduction, nav) {
  const safeTitle = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<p align="center">
  <img src="../../assets/library/study.webp" width="100%" alt="An olive sprig marks a page in an open Bible beside a library window">
</p>

<h1 align="center">${safeTitle}</h1>
<p align="center"><em>${introduction}</em></p>

<p align="center">${nav}<br>
LST ${version} · <a href="../../LIVING_SYSTEMATIC_THEOLOGY.md#contents">Complete Systematic</a></p>`;
}
for (let i = 0; i < headings.length; i++) {
  const m = headings[i];
  const end = i < 22 ? headings[i + 1].index : src.indexOf("## CONCLUSION", m.index);
  if (end < m.index) throw Error("Missing conclusion");
  const body = src.slice(m.index + m[0].length, end)
      .replace(/\[↑ Back to Contents\]\(#contents\)/g, "").trim().split(/\n+/).join("\n\n");
  const n = Number(m[1]), title = titleCase(m[2]).replace(/ (And|Of|The|In|For|To|By)\b/g, v => v.toLowerCase());
  const next = n === 23 ? "CONCLUSION.md" : `${String(n + 1).padStart(2, "0")}.md`;
  const label = n === 23 ? "Conclusion" : `Chapter ${n + 1}`;
  const back = n === 1 ? "[Reading guide](../README.md)" : `[Previous](${String(n-1).padStart(2, "0")}.md)`;
  const backLink = n === 1 ? '<a href="../README.md">Reading guide</a>'
    : `<a href="${String(n - 1).padStart(2, "0")}.md">Previous</a>`;
  const navigation = `${backLink} · <a href="README.md">Chapters</a> · <a href="${next}">Next</a>`;
  const introduction = `Chapter ${n} · ${questions[i]}`;
  const page = `${readingHeader(title, introduction, navigation)}

${body}

---

**[Next → ${label}](${next})**

${back} · [Chapters](README.md) · [Challenge a claim](../../CHALLENGE/01_SUBMIT_A_CHALLENGE.md) · [Start here](../../README.md#start-here)
`;
  write(`${String(n).padStart(2, "0")}.md`, page);
}
const start = src.indexOf("## CONCLUSION");
const stop = src.indexOf("Soli Deo Gloria.", start) + "Soli Deo Gloria.".length;
if (start < 0 || stop <= start) throw Error("Cannot find conclusion");
const conclusion = src.slice(start + "## CONCLUSION".length, stop).trim().split(/\n+/).join("\n\n");
const lastNav = '<a href="23.md">Previous</a> · <a href="README.md">Chapters</a> · <a href="../../README.md#start-here">Start here</a>';
const conclusionPage = `${readingHeader("Conclusion", "A closing statement of faith and an invitation to test it against Scripture", lastNav)}

${conclusion}

---

[Previous](23.md) · [Chapters](README.md) · [Challenge a claim](../../CHALLENGE/01_SUBMIT_A_CHALLENGE.md) · [Start here](../../README.md#start-here)
`;
write("CONCLUSION.md", conclusionPage);
if (check) {
  const expectations = [
    ["README.md", `Current theological version: ${version}`],
    ["THEOLOGY/CONFIDENCE_MAP.md", `Current Systematic: Version ${version}`],
    ["THEOLOGY/CHAPTERS/README.md", `current Version ${version} Systematic`],
    ["HISTORY/README.md", `index reflects Version **${version}**`],
    ["index.md", `Current version: ${version}`],
    ["HISTORY/CHANGELOG.md", `**${version} —`],
  ];
  for (const [name, required] of expectations) {
    if (!fs.readFileSync(name, "utf8").includes(required))
      throw Error(`Navigation or history version is out of sync with LST ${version}: ${name}`);
  }
}
console.log(`${check ? "Verified" : "Generated"} 23 chapters and conclusion for LST ${version}`);
