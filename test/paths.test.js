// Tests for what a user actually sees on the main paths (review round 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeFootprint, candidateActions, combinedSavings } from "../src/lib/carbon.js";
import { templateAdvice, buildAdvisorInput, enforceWater } from "../server/advisor.js";
import { DISTRICTS, CROPS } from "../src/lib/mp.js";

// The farm that ?demo submits: the form defaults (Indore, wheat, burning on).
const demoFarm = {
  acres: 5, ureaKgPerAcre: CROPS.wheat.ureaKgPerAcre, dapKgPerAcre: CROPS.wheat.dapKgPerAcre,
  pump: "diesel", dieselLitres: 200, electricKwh: 0, irrigation: "flood", burnsResidue: true,
  cropId: "wheat",
};

// Same steps as server/index.js for a demo-mode request.
function demoResponse(districtId) {
  const farm = { ...demoFarm, districtId };
  const footprint = computeFootprint(farm);
  const actions = candidateActions(farm);
  const advice = templateAdvice({ footprint, actions, weather: { ok: false }, market: null, lang: "hi" });
  const savings = combinedSavings(farm, advice.actions.map((a) => a.id));
  return { footprint, actions, advice, savings };
}

for (const districtId of ["indore", "vidisha"]) {
  test(`?demo headline includes water saved (${districtId})`, () => {
    const { advice, savings } = demoResponse(districtId);
    assert.ok(advice.actions.some((a) => a.id === "sprinkler_or_drip"), "sprinkler is recommended");
    assert.ok(savings.waterSavedLitres > 0, "headline shows water");
    assert.equal(advice.actions.length, 3);
    // Exact headline: solar + sprinkler clear all diesel (536 kg, Rs 18,000) + no burning (414 kg)
    assert.equal(savings.co2eSavedKg, 950);
    assert.equal(savings.rsSaved, 18000);
    assert.equal(savings.waterSavedLitres, 2125000);
    assert.equal(savings.pctCut, 32);
  });
}

test("headline equals the combined total of exactly the recommended steps", () => {
  const { advice, savings } = demoResponse("vidisha");
  assert.deepEqual(new Set(savings.actionIds), new Set(advice.actions.map((a) => a.id)));
});

test("demo/fallback path uses the same rule as AI mode (enforceWater)", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const actions = candidateActions(farm);
  const fromTemplate = templateAdvice({ footprint: computeFootprint(farm), actions, weather: { ok: false }, market: null, lang: "en" }).actions.map((a) => a.id);
  const sameRule = enforceWater(actions.slice(0, 3), actions, "en").map((a) => a.id);
  assert.deepEqual(fromTemplate, sameRule);
});

test("the AI sees per-action numbers only, never a combined total", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const input = buildAdvisorInput({
    farm, crop: CROPS.wheat, district: DISTRICTS.find((d) => d.id === "vidisha"),
    footprint: computeFootprint(farm), actions: candidateActions(farm),
    weather: { ok: false }, market: null, lang: "hi",
  });
  const text = JSON.stringify(input);
  assert.ok(!/combined|savingsAll|total_saved/i.test(text), "no totals given to the AI");
  assert.ok(Array.isArray(input.candidate_actions));
});

test("solar coverage does not depend on the weather forecast", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const solar = candidateActions(farm).find((a) => a.id === "solar_pump");
  assert.equal(solar.coverageFallback, false);
  assert.ok(solar.seasonalPeakSunHrs > 0);
  assert.ok(solar.solarCoveragePct > 0);
});

test("cards are 'on its own' savings: their sum can exceed the combined total", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const acts = candidateActions(farm);
  const pair = acts.filter((a) => ["solar_pump", "sprinkler_or_drip"].includes(a.id));
  const sum = pair.reduce((s, a) => s + a.co2eSavedKg, 0);
  const together = combinedSavings(farm, pair.map((a) => a.id)).co2eSavedKg;
  assert.ok(sum > together, `${sum} > ${together}`); // why the UI says not to add cards
  assert.equal(together, 536);
});

test("AI mode: the server adds the water step if the model leaves it out", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const actions = candidateActions(farm);
  const aiPicks = [{ id: "solar_pump", why: "x", steps: [], timing: "y" }, { id: "stop_residue_burning", why: "x", steps: [], timing: "y" }, { id: "soil_test_split_urea", why: "x", steps: [], timing: "y" }];
  const out = enforceWater(aiPicks, actions, "hi");
  assert.deepEqual(out.map((a) => a.id), ["solar_pump", "stop_residue_burning", "sprinkler_or_drip"]);
  assert.ok(out[2].why.length > 0, "template text filled in");
  // Already included: unchanged. Fewer than 3: appended.
  assert.equal(enforceWater(out, actions, "hi"), out);
  assert.deepEqual(enforceWater(aiPicks.slice(0, 1), actions, "en").map((a) => a.id), ["solar_pump", "sprinkler_or_drip"]);
  // No water action available (rain-fed): unchanged.
  const rainfed = candidateActions({ ...farm, pump: "rainfed" });
  assert.equal(enforceWater(aiPicks, rainfed, "hi"), aiPicks);
});

import { chooseSteps, alignToSteps } from "../server/advisor.js";

test("AI mode explains the code's steps: fixed headline whatever the model returns (review round 5)", () => {
  const farm = { ...demoFarm, districtId: "vidisha" };
  const actions = candidateActions(farm);
  const steps = chooseSteps(actions);
  assert.deepEqual(steps, ["solar_pump", "stop_residue_burning", "sprinkler_or_drip"]);
  // Model returns other ids, a different order and misses one: output is still exactly the steps.
  const ai = [{ id: "soil_test_split_urea", why: "x", steps: [], timing: "t" }, { id: "sprinkler_or_drip", why: "AI text", steps: [], timing: "t" }, { id: "solar_pump", why: "AI solar", steps: [], timing: "t" }];
  const out = alignToSteps(ai, steps, "hi");
  assert.deepEqual(out.map((a) => a.id), steps);
  assert.equal(out[0].why, "AI solar");
  assert.ok(out[1].why.length > 0, "missing step filled from the template");
  const s = combinedSavings(farm, out.map((a) => a.id));
  assert.equal(s.co2eSavedKg, 950); assert.equal(s.rsSaved, 18000); assert.equal(s.pctCut, 32);
});

import { farmReport } from "../src/lib/carbon.js";
import { readFileSync } from "node:fs";

test("chart total equals the headline's starting total for every crop, pump and irrigation (review round 8)", () => {
  for (const cropId of Object.keys(CROPS)) for (const pump of ["diesel", "electric", "solar", "rainfed"]) for (const irrigation of ["flood", "sprinkler", "drip"]) {
    const farm = { acres: 4, ureaKgPerAcre: CROPS[cropId].ureaKgPerAcre, dapKgPerAcre: CROPS[cropId].dapKgPerAcre, pump, dieselLitres: pump === "diesel" ? 150 : 0, electricKwh: pump === "electric" ? 300 : 0, irrigation, burnsResidue: true, cropId, districtId: "vidisha" };
    const r = farmReport(farm, chooseSteps(candidateActions(farm)));
    assert.equal(r.footprint.totalKg, r.savingsAll.totalBeforeKg, `${cropId}/${pump}/${irrigation}`);
    assert.equal(r.footprint.totalKg, r.savings.totalBeforeKg, `${cropId}/${pump}/${irrigation}`);
  }
});

test("rain-fed kharif soybean: leaching shows on the chart and in the headline", () => {
  const farm = { acres: 5, ureaKgPerAcre: CROPS.soybean.ureaKgPerAcre, dapKgPerAcre: CROPS.soybean.dapKgPerAcre, pump: "rainfed", dieselLitres: 0, electricKwh: 0, irrigation: "flood", burnsResidue: false, cropId: "soybean", districtId: "vidisha" };
  const r = farmReport(farm);
  assert.equal(r.footprint.leaching, true);
  assert.equal(r.footprint.totalKg, r.savingsAll.totalBeforeKg);
});

test("the server builds the chart from the same farm object as the headline", () => {
  const src = readFileSync(new URL("../server/index.js", import.meta.url), "utf8");
  assert.ok(!/computeFootprint\(farm\)/.test(src), "no footprint from the farm without crop");
  assert.ok(/farmReport\(farmWithCrop\)/.test(src));
});
