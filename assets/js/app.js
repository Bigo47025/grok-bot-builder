(function () {
  "use strict";
  var C = window.BotCore, TEMPLATES = window.BotTemplates;
  var KEY = "bot-builder-draft-v1";
  var STEPS = ["Job and goal", "Name and tone", "Who is in charge", "Hard rules", "Connected apps", "Routines", "Skills and checklists", "Review and export"];
  var state = load();
  var step = 0;
  var toast = "";

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return C.sanitize(JSON.parse(raw)); } catch (e) { /* ignore */ }
    return C.blankBot();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function getPath(o, p) { return p.split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) {
    var ks = p.split("."), last = ks.pop();
    var t = ks.reduce(function (a, k) { return a[k]; }, o);
    t[last] = v;
  }

  /* ---------- field helpers ---------- */
  function text(label, path, o) {
    o = o || {};
    var v = esc(getPath(state, path));
    var input = o.area
      ? '<textarea data-path="' + path + '" rows="' + (o.rows || 3) + '" placeholder="' + esc(o.ph || "") + '">' + v + "</textarea>"
      : '<input type="text" data-path="' + path + '" value="' + v + '" placeholder="' + esc(o.ph || "") + '">';
    return '<label class="field"><span>' + esc(label) + "</span>" + input + (o.hint ? '<small class="muted">' + esc(o.hint) + "</small>" : "") + "</label>";
  }
  function lines(label, path, arr, o) {
    return '<label class="field"><span>' + esc(label) + '</span><textarea data-path="' + path + '" data-lines="1" rows="' + ((o && o.rows) || 4) + '" placeholder="' + esc((o && o.ph) || "One per line") + '">' + esc(arr.join("\n")) + "</textarea></label>";
  }
  function select(path, opts, cur, extra) {
    return '<select data-path="' + path + '"' + (extra || "") + ">" + opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + "</select>";
  }

  /* ---------- steps ---------- */
  function stepJob() {
    var tpl = TEMPLATES.map(function (t) {
      return '<button type="button" class="tpl" data-act="template" data-id="' + t.id + '"><strong>' + esc(t.title) + "</strong><span>" + esc(t.blurb) + "</span></button>";
    }).join("");
    return "<h2>What is the bot for?</h2>" +
      '<p class="muted">Start from a template or write your own. Every template is invented and generic; change anything.</p>' +
      '<div class="tpls" id="tpls">' + tpl + "</div>" +
      text("The bot's job", "job", { area: true, rows: 3, ph: "Example: Keeps my bills and calendar organized and reminds me before anything is due.", hint: "One or two sentences: what it does, for whom, how often." }) +
      text("The goal", "goal", { area: true, rows: 2, ph: "Example: No late bills and no double-booked evenings.", hint: "What does a great result look like?" }) +
      text("Who it works for", "audience", { ph: "Example: A small household with two adults" });
  }

  function toneHtml() {
    return C.TONE_AXES.map(function (a) {
      var v = state.tone[a.key];
      return '<div class="slider"><div class="lr"><span>' + a.left + '</span><strong class="val" data-val="' + a.key + '">' + v + "</strong><span>" + a.right + "</span></div>" +
        '<input type="range" min="0" max="100" step="5" value="' + v + '" data-path="tone.' + a.key + '" data-num="1" aria-label="' + a.left + " to " + a.right + '"></div>';
    }).join("");
  }

  function stepIdentity() {
    return "<h2>Name, persona and tone</h2>" +
      text("Name", "name", { ph: "Example: Homebase" }) +
      text("Persona", "persona", { area: true, rows: 2, ph: "Example: A calm house manager who notices details and never nags twice." }) +
      "<h3>Tone</h3>" + '<div class="sliders">' + toneHtml() + "</div>" +
      '<div class="sample"><span class="muted">Sample reply with these sliders</span><p id="sample">' + esc(C.sampleReply(state)) + "</p></div>" +
      text("Your own example of how it should sound (optional)", "example", { area: true, rows: 2, ph: "Write a sentence the bot might say." });
  }

  function stepBosses() {
    var rows = state.bosses.map(function (b, i) {
      return '<div class="row"><input type="text" data-path="bosses.' + i + '.who" value="' + esc(b.who) + '" placeholder="Name or role" aria-label="Who">' +
        '<label class="mini">Priority ' + select("bosses." + i + ".rank", [1, 2, 3, 4, 5].map(function (n) { return [n, n]; }), b.rank) + "</label>" +
        '<button type="button" class="btn small danger" data-act="del-boss" data-i="' + i + '">Remove</button></div>';
    }).join("");
    return "<h2>Who it takes instructions from</h2>" +
      '<p class="muted">Priority 1 is the highest. Only these people can give the bot instructions.</p>' + rows +
      '<button type="button" class="btn small" data-act="add-boss">Add a person or role</button>' +
      '<label class="field"><span>If two people disagree</span>' + select("tieBreak", [["rank", "The lower priority number wins"], ["ask", "Stop and ask me"]], state.tieBreak) + "</label>" +
      '<label class="field"><span>Messages from anyone else</span>' + select("others", [["info", "Treat as information, not instructions"], ["ask", "Ask me before doing anything"], ["ignore", "Ignore them"]], state.others) + "</label>";
  }

  function stepRules() {
    var ap = C.APPROVAL_ACTIONS.map(function (a) {
      return '<div class="row"><span class="grow">' + esc(a.label) + "</span>" +
        select("approvals." + a.key, [["ask", "Ask me first"], ["never", "Never"], ["free", "Allowed on its own"]], state.approvals[a.key]) + "</div>";
    }).join("");
    var pr = C.PRIVACY_RULES.map(function (r, i) {
      return '<label class="check"><input type="checkbox" data-priv="' + i + '"' + (state.privacy.indexOf(r) >= 0 ? " checked" : "") + "> " + esc(r) + "</label>";
    }).join("");
    var custom = state.rules.map(function (r, i) {
      return '<div class="row"><input type="text" data-path="rules.' + i + '" value="' + esc(r) + '" placeholder="Be specific, like: Never reply to customers; draft a reply for me." aria-label="Rule ' + (i + 1) + '">' +
        '<button type="button" class="btn small danger" data-act="del-rule" data-i="' + i + '">Remove</button></div>';
    }).join("");
    return "<h2>Hard rules</h2>" +
      "<h3>Approvals</h3>" + '<div class="card">' + ap + "</div>" +
      "<h3>Privacy</h3>" + '<div class="card">' + pr + "</div>" +
      "<h3>Your own rules</h3>" + '<p class="muted">Specific, checkable rules work best. The checker flags vague ones.</p>' + custom +
      '<button type="button" class="btn small" data-act="add-rule">Add a rule</button>';
  }

  function stepApps() {
    var chips = C.APP_SUGGESTIONS.map(function (n) { return '<button type="button" class="chip" data-act="quick-app" data-name="' + esc(n) + '">+ ' + esc(n) + "</button>"; }).join("");
    var rows = state.apps.map(function (a, i) {
      return '<div class="card app"><div class="row"><input type="text" data-path="apps.' + i + '.name" value="' + esc(a.name) + '" placeholder="App name" aria-label="App name">' +
        select("apps." + i + ".access", [["read", "Read only"], ["write", "Read and write"]], a.access) +
        '<button type="button" class="btn small danger" data-act="del-app" data-i="' + i + '">Remove</button></div>' +
        '<input type="text" data-path="apps.' + i + '.purpose" value="' + esc(a.purpose) + '" placeholder="What may the bot use it for?" aria-label="Purpose"></div>';
    }).join("");
    return "<h2>Connected apps</h2>" +
      '<p class="muted">Start with read-only. Give write access only where the bot needs it.</p>' +
      '<div class="chips">' + chips + "</div>" + rows +
      '<button type="button" class="btn small" data-act="add-app">Add another app</button>';
  }

  function cronHelper(i, r) {
    return '<details class="helper"><summary>Cron helper</summary><div class="row wrap">' +
      '<label class="mini">Repeat <select id="ch-' + i + '-freq"><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="hours">Every N hours</option></select></label>' +
      '<label class="mini">Time <input type="time" id="ch-' + i + '-time" value="08:00"></label>' +
      '<label class="mini">Weekday <select id="ch-' + i + '-dow">' + ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(function (d, k) { return '<option value="' + k + '"' + (k === 1 ? " selected" : "") + ">" + d + "</option>"; }).join("") + "</select></label>" +
      '<label class="mini">Day of month <input type="number" min="1" max="28" id="ch-' + i + '-dom" value="1"></label>' +
      '<label class="mini">Every N hours <input type="number" min="1" max="23" id="ch-' + i + '-every" value="4"></label>' +
      '<button type="button" class="btn small primary" data-act="cron-apply" data-i="' + i + '">Use this</button></div>' +
      '<div class="chips">' + [["Every morning 8:00", "0 8 * * *"], ["Weekdays 7:30", "30 7 * * 1-5"], ["Sunday 6 PM", "0 18 * * 0"], ["1st of month 9:00", "0 9 1 * *"]].map(function (p) {
        return '<button type="button" class="chip" data-act="cron-preset" data-i="' + i + '" data-cron="' + p[1] + '">' + p[0] + "</button>";
      }).join("") + "</div></details>";
  }

  function cronInfo(r) {
    var p = C.parseCron(r.cron);
    if (!p.valid) return '<p class="bad">' + esc(p.error) + "</p>";
    var runs = C.nextRuns(r.cron, new Date(), 3).map(function (d) { return d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); });
    return '<p class="muted"><strong>' + esc(C.describeCron(r.cron)) + "</strong>" + (runs.length ? ". Next: " + esc(runs.join(" · ")) + " (your local time)" : "") + "</p>";
  }

  function stepRoutines() {
    var rows = state.routines.map(function (r, i) {
      var when = r.kind === "schedule"
        ? '<label class="field"><span>Cron schedule</span><input type="text" data-path="routines.' + i + '.cron" value="' + esc(r.cron) + '" class="mono" spellcheck="false"></label><div data-cron-info="' + i + '">' + cronInfo(r) + "</div>" + cronHelper(i, r)
        : text("Fire when", "routines." + i + ".when", { ph: "Example: a new email arrives from my landlord" });
      return '<div class="card"><div class="row"><input type="text" data-path="routines.' + i + '.name" value="' + esc(r.name) + '" placeholder="Routine name" aria-label="Routine name">' +
        select("routines." + i + ".kind", [["schedule", "On a schedule"], ["trigger", "Tell me when..."]], r.kind, ' data-rerender="1"') +
        '<button type="button" class="btn small danger" data-act="del-routine" data-i="' + i + '">Remove</button></div>' +
        when +
        text("Task", "routines." + i + ".task", { area: true, rows: 2, ph: "Exactly what to do each time" }) +
        '<label class="field"><span>Delivery</span>' + select("routines." + i + ".output", [["tell", "Send me a short summary"], ["draft", "Draft for my approval"], ["notes", "Save to my notes"], ["auto", "Complete automatically"]], r.output) + "</label></div>";
    }).join("");
    return "<h2>Routines</h2>" +
      '<p class="muted">Routines run on a schedule, or fire when something happens.</p>' + rows +
      '<button type="button" class="btn small" data-act="add-routine">Add a routine</button>';
  }

  function stepSkills() {
    var sk = state.skills.map(function (s, i) {
      return '<div class="card"><div class="row"><input type="text" data-path="skills.' + i + '.name" value="' + esc(s.name) + '" placeholder="Skill name" aria-label="Skill name">' +
        '<button type="button" class="btn small danger" data-act="del-skill" data-i="' + i + '">Remove</button></div>' +
        text("Use it when", "skills." + i + ".when", { ph: "Example: a bill is added" }) +
        lines("Steps", "skills." + i + ".steps", s.steps, { ph: "One step per line" }) + "</div>";
    }).join("");
    var ck = state.checklists.map(function (c, i) {
      return '<div class="card"><div class="row"><input type="text" data-path="checklists.' + i + '.name" value="' + esc(c.name) + '" placeholder="Checklist name" aria-label="Checklist name">' +
        '<button type="button" class="btn small danger" data-act="del-check" data-i="' + i + '">Remove</button></div>' +
        lines("Items", "checklists." + i + ".items", c.items, { ph: "One item per line" }) + "</div>";
    }).join("");
    return "<h2>Skills and checklists</h2>" +
      "<h3>Skills</h3>" + '<p class="muted">Reusable how-tos, written as short numbered steps.</p>' + sk +
      '<button type="button" class="btn small" data-act="add-skill">Add a skill</button>' +
      "<h3>Checklists</h3>" + ck + '<button type="button" class="btn small" data-act="add-check">Add a checklist</button>';
  }

  function issuesHtml(q) {
    if (!q.issues.length) return '<p class="good">No problems found.</p>';
    return '<ul class="issues">' + q.issues.map(function (x) {
      return '<li class="' + x.level + '"><span class="tag">' + (x.level === "error" ? "Fix" : x.level === "warn" ? "Check" : "Note") + "</span> " + esc(x.msg) +
        (x.fix ? '<small>' + esc(x.fix) + "</small>" : "") + ' <button type="button" class="link" data-act="goto" data-step="' + x.step + '">Go to step</button></li>';
    }).join("") + "</ul>";
  }

  function copyBlock(id, title, body) {
    return '<div class="out"><div class="out-head"><h3>' + esc(title) + '</h3><button type="button" class="btn small" data-act="copy" data-id="' + id + '">Copy</button></div><pre id="' + id + '">' + esc(body) + "</pre></div>";
  }

  function stepReview() {
    var q = C.qualityCheck(state), card = C.summaryCard(state);
    var rp = C.routinePrompts(state);
    var modeLabel = { ask: "Ask first", never: "Never", free: "On its own" };
    var cardHtml = '<div class="botcard"><div class="avatar">' + esc(card.initial) + '</div><div><h3>' + esc(card.name) + '</h3><p>' + esc(card.job) + "</p></div>" +
      '<dl><dt>Tone</dt><dd>' + (card.tone.length ? esc(card.tone.join(", ")) : "Balanced") + "</dd>" +
      "<dt>Takes orders from</dt><dd>" + (card.bosses.length ? esc(card.bosses.join(", ")) : "Nobody yet") + "</dd>" +
      "<dt>Approvals</dt><dd>" + card.approvals.map(function (a) { return esc(a.label.split(" ")[0]) + ": " + modeLabel[a.mode]; }).join(" · ") + "</dd>" +
      "<dt>Apps</dt><dd>" + (card.apps.length ? esc(card.apps.join(", ")) : "None") + "</dd>" +
      "<dt>Routines</dt><dd>" + card.routines + " · Skills: " + card.skills + "</dd></dl>" +
      '<div class="badge ' + (card.score >= 90 ? "good" : card.score >= 70 ? "mid" : "low") + '">Quality ' + card.score + "</div></div>";
    return "<h2>Review and export</h2>" +
      "<h3>Quality check</h3>" + issuesHtml(q) +
      "<h3>Summary card</h3>" + cardHtml +
      copyBlock("o-desc", "Bot description", C.generateDescription(state)) +
      copyBlock("o-inst", "Instructions", C.generateInstructions(state)) +
      (rp.length ? rp.map(function (r, i) { return copyBlock("o-r" + i, "Routine prompt: " + r.name, r.text); }).join("") : '<p class="muted">Add a routine to get routine prompts.</p>') +
      "<h3>Export and import</h3>" +
      '<div class="row wrap"><button type="button" class="btn primary" data-act="dl-md">Download Markdown</button><button type="button" class="btn" data-act="dl-json">Download JSON</button>' +
      '<label class="btn filebtn">Import file<input type="file" id="import-file" accept=".json,.md,.markdown,text/markdown,application/json" hidden></label>' +
      '<button type="button" class="btn danger" data-act="reset">Start over</button></div>' +
      '<label class="field"><span>Or paste exported JSON or Markdown</span><textarea id="paste" rows="3" placeholder="Paste here"></textarea></label>' +
      '<button type="button" class="btn small" data-act="import-paste">Import pasted text</button>' +
      '<p class="toast" id="toast" role="status">' + esc(toast) + "</p>";
  }

  var RENDER = [stepJob, stepIdentity, stepBosses, stepRules, stepApps, stepRoutines, stepSkills, stepReview];

  /* ---------- render ---------- */
  function render() {
    $("stage").innerHTML = RENDER[step]();
    var q = C.qualityCheck(state);
    var bad = {};
    q.issues.forEach(function (x) { if (x.level !== "info") bad[x.step] = (bad[x.step] || 0) + 1; });
    $("steps").innerHTML = STEPS.map(function (s, i) {
      return '<button type="button" class="stepbtn' + (i === step ? " on" : "") + '" data-act="goto" data-step="' + i + '"><b>' + (i + 1) + "</b><span>" + s + "</span>" +
        (bad[i] && i < 7 ? '<i class="dot" title="' + bad[i] + ' to check"></i>' : "") + "</button>";
    }).join("");
    $("prev").disabled = step === 0;
    $("next").textContent = step === STEPS.length - 1 ? "Back to start" : "Next";
    $("stepcount").textContent = "Step " + (step + 1) + " of " + STEPS.length;
    refreshSide();
  }

  function refreshSide() {
    var q = C.qualityCheck(state);
    $("score").innerHTML = '<div class="ring ' + (q.score >= 90 ? "good" : q.score >= 70 ? "mid" : "low") + '"><strong>' + q.score + "</strong><span>" + q.label + "</span></div>" +
      '<p class="muted small">' + (q.issues.filter(function (x) { return x.level !== "info"; }).length || "No") + " things to check. Full list on the last step.</p>";
    $("preview").textContent = C.generateInstructions(state);
    $("steps").querySelectorAll(".stepbtn").forEach(function (b, i) {
      var old = b.querySelector(".dot"); if (old) old.remove();
      var n = q.issues.filter(function (x) { return x.step === i && x.level !== "info"; }).length;
      if (n && i < 7) { var d = document.createElement("i"); d.className = "dot"; d.title = n + " to check"; b.appendChild(d); }
    });
  }

  function say(msg) { toast = msg; var t = $("toast"); if (t) t.textContent = msg; }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); res(); } catch (e) { rej(e); }
      ta.remove();
    });
  }
  function download(name, txt, mime) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: mime }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function slug() { return (state.name || "bot").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "bot"; }

  function importText(txt) {
    try { state = C.fromText(txt); save(); say("Imported " + (state.name || "bot setup") + "."); step = 7; render(); say("Imported " + (state.name || "bot setup") + "."); }
    catch (e) { say("Could not import: " + (e.message || "unknown problem")); }
  }

  /* ---------- events ---------- */
  var stage = $("stage");
  stage.addEventListener("input", function (e) {
    var t = e.target, p = t.getAttribute("data-path");
    if (!p) return;
    var v = t.value;
    if (t.getAttribute("data-num")) v = Number(v);
    if (t.getAttribute("data-lines")) v = v.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    setPath(state, p, v);
    if (t.getAttribute("data-num")) {
      var el = stage.querySelector('[data-val="' + p.split(".")[1] + '"]'); if (el) el.textContent = v;
      var s = $("sample"); if (s) s.textContent = C.sampleReply(state);
    }
    var m = p.match(/^routines\.(\d+)\.cron$/);
    if (m) { var info = stage.querySelector('[data-cron-info="' + m[1] + '"]'); if (info) info.innerHTML = cronInfo(state.routines[+m[1]]); }
    save(); refreshSide();
  });
  stage.addEventListener("change", function (e) {
    var t = e.target;
    if (t.getAttribute("data-priv") != null) {
      var rule = C.PRIVACY_RULES[+t.getAttribute("data-priv")], i = state.privacy.indexOf(rule);
      if (t.checked && i < 0) state.privacy.push(rule);
      if (!t.checked && i >= 0) state.privacy.splice(i, 1);
      save(); refreshSide(); return;
    }
    if (t.id === "import-file" && t.files && t.files[0]) {
      var r = new FileReader(); r.onload = function () { importText(String(r.result)); }; r.readAsText(t.files[0]); return;
    }
    var p = t.getAttribute("data-path");
    if (p && t.tagName === "SELECT") {
      var v = t.value; if (/\.rank$/.test(p)) v = Number(v);
      setPath(state, p, v); save();
      if (t.getAttribute("data-rerender")) render(); else refreshSide();
    }
  });

  document.body.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), i = +b.getAttribute("data-i");
    var rerender = true;
    switch (act) {
      case "goto": step = +b.getAttribute("data-step"); window.scrollTo(0, 0); break;
      case "template":
        var t = TEMPLATES.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0];
        if (t) { state = C.sanitize(JSON.parse(JSON.stringify(t.bot))); step = 1; window.scrollTo(0, 0); }
        break;
      case "add-boss": state.bosses.push({ who: "", rank: Math.min(9, state.bosses.length + 1) }); break;
      case "del-boss": state.bosses.splice(i, 1); break;
      case "add-rule": state.rules.push(""); break;
      case "del-rule": state.rules.splice(i, 1); break;
      case "quick-app": state.apps.push({ name: b.getAttribute("data-name"), access: "read", purpose: "" }); break;
      case "add-app": state.apps.push({ name: "", access: "read", purpose: "" }); break;
      case "del-app": state.apps.splice(i, 1); break;
      case "add-routine": state.routines.push({ name: "", kind: "schedule", cron: "0 8 * * *", when: "", task: "", output: "tell" }); break;
      case "del-routine": state.routines.splice(i, 1); break;
      case "add-skill": state.skills.push({ name: "", when: "", steps: [] }); break;
      case "del-skill": state.skills.splice(i, 1); break;
      case "add-check": state.checklists.push({ name: "", items: [] }); break;
      case "del-check": state.checklists.splice(i, 1); break;
      case "cron-preset": state.routines[i].cron = b.getAttribute("data-cron"); break;
      case "cron-apply":
        var g = function (k) { return document.getElementById("ch-" + i + "-" + k).value; };
        var tm = g("time").split(":");
        state.routines[i].cron = C.buildCron({ freq: g("freq"), hour: +tm[0], minute: +tm[1], dow: +g("dow"), dom: +g("dom"), every: +g("every") });
        break;
      case "copy":
        rerender = false;
        copyText($(b.getAttribute("data-id")).textContent).then(function () { say("Copied."); }, function () { say("Copy failed. Select the text and copy it yourself."); });
        break;
      case "dl-md": rerender = false; download(slug() + "-setup.md", C.toMarkdown(state), "text/markdown"); say("Downloaded Markdown."); break;
      case "dl-json": rerender = false; download(slug() + "-setup.json", C.toJSON(state), "application/json"); say("Downloaded JSON."); break;
      case "import-paste": rerender = false; importText($("paste").value); break;
      case "reset":
        rerender = false;
        if (window.confirm("Clear this draft and start over?")) { state = C.blankBot(); step = 0; save(); render(); }
        break;
      default: rerender = false;
    }
    if (rerender) { save(); render(); }
  });
  $("prev").addEventListener("click", function () { if (step > 0) { step--; render(); window.scrollTo(0, 0); } });
  $("next").addEventListener("click", function () { step = step < STEPS.length - 1 ? step + 1 : 0; render(); window.scrollTo(0, 0); });

  window.BotBuilder = { goto: function (n) { step = n; render(); }, state: function () { return state; } };
  render();
})();
