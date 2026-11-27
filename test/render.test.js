// Renders the real results screen (src/App.jsx, compiled by Vite) for the ?demo
// farm and checks the labels and figures a user sees.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { computeFootprint, candidateActions, combinedSavings } from "../src/lib/carbon.js";
import { templateAdvice } from "../server/advisor.js";
import { CROPS } from "../src/lib/mp.js";

let vite, Result, STRINGS;
before(async () => {
  vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
  ({ Result } = await vite.ssrLoadModule("/src/App.jsx"));
  ({ STRINGS } = await vite.ssrLoadModule("/src/i18n.js"));
});
after(() => vite?.close());

function demoResult(lang, districtId = "indore", weather = { ok: false }) {
  const farm = { acres: 5, ureaKgPerAcre: CROPS.wheat.ureaKgPerAcre, dapKgPerAcre: CROPS.wheat.dapKgPerAcre, pump: "diesel", dieselLitres: 200, electricKwh: 0, irrigation: "flood", burnsResidue: true, cropId: "wheat", districtId };
  const footprint = computeFootprint(farm);
  const actions = candidateActions(farm);
  const advice = { mode: "demo", ...templateAdvice({ footprint, actions, weather, market: null, lang }) };
  return { footprint, actions, advice, weather, market: null, savings: combinedSavings(farm, advice.actions.map((a) => a.id)), savingsAll: combinedSavings(farm, actions.map((a) => a.id)) };
}
const render = (lang, r) => renderToStaticMarkup(createElement(Result, { r, t: STRINGS[lang], lang }));
const text = (html) => html.replace(/<[^>]+>/g, " ")
  .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/\s+/g, " ");

for (const lang of ["hi", "en"]) {
  test(`results screen (${lang}): headline figures, card labels, no-add note`, () => {
    const t = STRINGS[lang];
    const out = text(render(lang, demoResult(lang)));
    assert.ok(out.includes(t.savingsTitle), "headline title");
    assert.ok(out.includes("950"), "950 kg");
    assert.ok(out.includes("18,000"), "Rs 18,000");
    assert.ok(out.includes(`21.3 ${t.lakhLitres}`), "21.3 lakh litres");
    assert.ok(out.includes(t.ofTotal(32)), "32%");
    assert.ok(out.includes(t.saves), "cards say saving on its own");
    assert.ok(out.includes(t.combinedNote), "do-not-add note");
    assert.ok(out.includes("1,295"), "all-options line");
  });
}

test("results screen: solar coverage shows when the forecast failed", () => {
  const out = text(render("en", demoResult("en", "vidisha", { ok: false })));
  assert.ok(out.includes("Seasonal sunshine (NASA"), "coverage sentence");
  assert.ok(out.includes("86%"), "Vidisha 86% coverage");
  assert.ok(!out.includes("This week:"), "no weekly line without a forecast");
});

test("emission numbers sit on the same row as their label (review round 5)", () => {
  const html = render("hi", demoResult("hi", "vidisha"));
  // Each bar item reads: label, then value, then the bar (value is not next to the following label).
  const items = [...html.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]).filter((li) => li.includes("bar-label"));
  assert.ok(items.length >= 4);
  for (const li of items) assert.ok(li.indexOf("bar-val") < li.indexOf("bar-track"), "value before bar");
  assert.ok(text(items[0]).includes("1,621 (55%)") && text(items[0]).includes(STRINGS.hi.sources.fertiliser_n2o));
});

test("Hindi screen: scheme names in Devanagari with the English short form", () => {
  const out = text(render("hi", demoResult("hi", "vidisha")));
  assert.ok(out.includes("पीएम-कुसुम (PM-KUSUM)"));
  assert.ok(out.includes("पीएमकेएसवाई (PMKSY)"));
  assert.ok(!/(^|[^(])PM-KUSUM/.test(out.replace(/\(PM-KUSUM\)/g, "")), "no bare PM-KUSUM");
});

test("solar box: NASA calculation with the 1 L/hour assumption; weekly weather kept outside", () => {
  const weather = { ok: true, solar: { avgSunshineHrs: 10.5, avgPeakSunHrs: 5.6 }, days: [], next48hRainMm: 0, heavyRainDays: 0 };
  const html = render("en", demoResult("en", "vidisha", weather));
  const box = html.match(/<p class="sun">(.*?)<\/p>/)[1];
  assert.ok(box.includes("1 litre of diesel an hour") && box.includes("86%"));
  assert.ok(!box.includes("Open-Meteo"), "weekly Open-Meteo line is not inside the NASA box");
  assert.ok(text(html).includes("For timing only"));
});
