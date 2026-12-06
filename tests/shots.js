// Checks the app in headless Chrome and takes the README screenshots:
//   node tests/shots.js [baseUrl] [--no-shots]
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
const base = process.argv[2] || "http://127.0.0.1:8000/";
const shots = !process.argv.includes("--no-shots");
const docs = path.resolve(__dirname, "../docs");
fs.mkdirSync(docs, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = require("assert");

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"] });
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror " + e));
  p.on("console", (m) => { if (m.type() === "error") errors.push("console " + m.text()); });
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem("fresh")) { localStorage.clear(); sessionStorage.setItem("fresh", "1"); } });
  await p.setViewport({ width: 1360, height: 900, deviceScaleFactor: 1 });
  const res = await p.goto(base, { waitUntil: "networkidle0", timeout: 60000 });
  assert.strictEqual(res.status(), 200, "status");
  assert.ok(/Grok Bot Builder/.test(await p.title()), "title");
  assert.ok((await p.$eval("footer", (e) => e.textContent)).includes("Unofficial fan project, not affiliated with xAI or Grok."), "footer disclaimer");
  assert.strictEqual(await p.$$eval(".tpl", (e) => e.length), 7, "7 templates");
  if (shots) await p.screenshot({ path: path.join(docs, "start.png") });

  // template fills the wizard and the live preview
  await p.click('[data-id="deal-watcher"]');
  assert.ok((await p.$eval("#preview", (e) => e.textContent)).includes("You are Deal Hawk."), "preview shows template bot");
  assert.strictEqual(await p.$eval('input[data-path="name"]', (e) => e.value), "Deal Hawk");

  // sliders change the sample reply
  const before = await p.$eval("#sample", (e) => e.textContent);
  await p.$eval('input[data-path="tone.formality"]', (e) => { e.value = 95; e.dispatchEvent(new Event("input", { bubbles: true })); });
  await p.$eval('input[data-path="tone.brevity"]', (e) => { e.value = 10; e.dispatchEvent(new Event("input", { bubbles: true })); });
  const after = await p.$eval("#sample", (e) => e.textContent);
  assert.notStrictEqual(before, after, "sample reply changes with sliders");
  assert.ok((await p.$eval("#preview", (e) => e.textContent)).includes("Write formally"), "formal tone reaches the instructions");
  if (shots) await p.screenshot({ path: path.join(docs, "tone.png"), fullPage: true });

  // quality checker flags a missing approval, then clears it
  await p.evaluate(() => BotBuilder.goto(3));
  await p.select('select[data-path="approvals.buy"]', "free");
  await p.evaluate(() => BotBuilder.goto(7));
  let issues = await p.$eval(".issues", (e) => e.textContent);
  assert.ok(/Missing approval step/.test(issues), "missing approval flagged");
  if (shots) await p.screenshot({ path: path.join(docs, "quality.png"), fullPage: true });
  await p.evaluate(() => BotBuilder.goto(3));
  await p.select('select[data-path="approvals.buy"]', "ask");
  await p.evaluate(() => BotBuilder.goto(3));
  await p.click('[data-act="add-rule"]');
  await p.type('input[data-path="rules.3"]', "Be careful with things and use your judgment");
  await p.evaluate(() => BotBuilder.goto(7));
  issues = await p.$eval(".issues", (e) => e.textContent);
  assert.ok(/Vague rule/.test(issues), "vague rule flagged");
  await p.evaluate(() => BotBuilder.goto(3));
  await p.click('[data-act="del-rule"][data-i="3"]');

  // cron helper
  await p.evaluate(() => BotBuilder.goto(5));
  await p.click("details.helper summary");
  await p.select("#ch-0-freq", "weekly");
  await p.select("#ch-0-dow", "3");
  await p.$eval("#ch-0-time", (e) => { e.value = "18:30"; e.dispatchEvent(new Event("input", { bubbles: true })); });
  await p.click('[data-act="cron-apply"][data-i="0"]');
  assert.strictEqual(await p.$eval('input[data-path="routines.0.cron"]', (e) => e.value), "30 18 * * 3", "cron built");
  assert.ok((await p.$eval("[data-cron-info]", (e) => e.textContent)).includes("Every Wednesday at 6:30 PM"), "cron described");
  if (shots) await p.screenshot({ path: path.join(docs, "routines.png"), fullPage: true });

  // review: outputs, export and import round trip
  await p.evaluate(() => BotBuilder.goto(7));
  assert.ok((await p.$eval("#o-inst", (e) => e.textContent)).includes("## Hard rules"), "instructions");
  assert.ok((await p.$$eval(".out", (e) => e.length)) >= 4, "outputs shown");
  const md = await p.evaluate(() => BotCore.toMarkdown(BotBuilder.state()));
  await p.evaluate(() => { const s = BotBuilder.state(); s.name = "Changed"; });
  await p.$eval("#paste", (e, v) => { e.value = v; }, md);
  await p.click('[data-act="import-paste"]');
  await sleep(200);
  assert.strictEqual(await p.evaluate(() => BotBuilder.state().name), "Deal Hawk", "markdown import restores the bot");
  if (shots) await p.screenshot({ path: path.join(docs, "review.png"), fullPage: true });

  if (shots) {
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.evaluate(() => { BotBuilder.goto(1); window.scrollTo(0, 0); }); await sleep(300);
    await p.screenshot({ path: path.join(docs, "mobile.png") });
  }
  await b.close();
  if (errors.length) { console.error("CONSOLE ERRORS:\n" + errors.join("\n")); process.exit(2); }
  console.log("grok-bot-builder browser checks ok");
})().catch((e) => { console.error(e); process.exit(1); });
