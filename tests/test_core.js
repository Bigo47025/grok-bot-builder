const assert = require("assert");
const C = require("../assets/js/core.js");
const T = require("../assets/js/templates.js");

// templates: at least six, all clean, all round-trip through Markdown and JSON
assert.ok(T.length >= 6, "six or more templates");
T.forEach((t) => {
  const bot = C.sanitize(t.bot);
  const q = C.qualityCheck(bot);
  assert.ok(q.score >= 90, t.id + " scores " + q.score + ": " + q.issues.map((i) => i.msg).join("; "));
  assert.deepStrictEqual(C.fromText(C.toMarkdown(bot)), bot, t.id + " markdown round trip");
  assert.deepStrictEqual(C.fromText(C.toJSON(bot)), bot, t.id + " json round trip");
  assert.ok(C.generateInstructions(bot).includes("## Hard rules"));
});

// quality checker catches the three problem types
const bad = C.sanitize({
  name: "Tester", job: "Helps me out with various things all day long.", goal: "Be good",
  bosses: [{ who: "A", rank: 1 }, { who: "B", rank: 1 }], tieBreak: "rank",
  approvals: { send: "free", post: "ask", buy: "free", delete: "ask", share: "ask" },
  rules: ["Be careful with things", "Always reply to customers quickly", "Never reply to customers without a draft first",
          "Post updates automatically without asking"],
  apps: [{ name: "Email", access: "write", purpose: "" }],
  routines: [{ name: "Auto buy", kind: "schedule", cron: "0 8 * * *", task: "Order supplies when low", output: "auto" }]
});
const q = C.qualityCheck(bad);
const msgs = q.issues.map((i) => i.msg).join("\n");
assert.ok(/Vague rule/.test(msgs), "vague rule flagged");
assert.ok(/Missing approval step/.test(msgs), "missing approval flagged");
assert.ok(/Conflict/.test(msgs), "conflict flagged");
assert.ok(/Conflicting rules/.test(msgs), "always/never conflict flagged");
assert.ok(/same priority/.test(msgs), "priority tie flagged");
assert.ok(q.score < 40, "bad bot scores low: " + q.score);

// cron helper
assert.strictEqual(C.describeCron("30 7 * * 1-5"), "Every weekday at 7:30 AM");
assert.strictEqual(C.describeCron("0 17 * * 0"), "Every Sunday at 5:00 PM");
assert.strictEqual(C.describeCron("0 */4 * * *"), "Every 4 hours, on the hour");
assert.strictEqual(C.buildCron({ freq: "weekly", hour: 18, minute: 0, dow: 0 }), "0 18 * * 0");
assert.strictEqual(C.parseCron("99 * * * *").valid, false);
const runs = C.nextRuns("30 7 * * 1-5", new Date("2026-12-04T09:00:00"), 3); // Friday 9am
assert.deepStrictEqual(runs.map((d) => d.getDay()), [1, 2, 3]);

// import rejects junk safely
assert.throws(() => C.fromText("hello"));
assert.strictEqual(C.sanitize({ tone: { warmth: 900 } }).tone.warmth, 100);
console.log("test_core.js ok");
