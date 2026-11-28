import { test } from "node:test";
import assert from "node:assert/strict";
import { computeFootprint, candidateActions, n2oCo2ePerKgN } from "../src/lib/carbon.js";

const wheatFarm = {
  acres: 5, ureaKgPerAcre: 100, dapKgPerAcre: 50,
  pump: "diesel", dieselLitres: 200, electricKwh: 0,
  burnsResidue: true, irrigation: "flood",
};

test("N2O per kg N matches hand calculation", () => {
  // (0.010 + 0.11*0.010 + 0.24*0.011) * 44/28 * 273 = 0.01374 * 1.5714 * 273
  assert.ok(Math.abs(n2oCo2ePerKgN() - 5.894) < 0.01);
});

test("wheat farm footprint by source", () => {
  const f = computeFootprint(wheatFarm);
  const by = Object.fromEntries(f.sources.map((s) => [s.id, s.kg]));
  // N = 500*0.46 + 250*0.18 = 275 kg
  assert.equal(f.nitrogenKg, 275);
  assert.equal(by.fertiliser_n2o, Math.round(275 * n2oCo2ePerKgN()));
  assert.equal(by.urea_co2, Math.round(500 * 0.2 * 44 / 12)); // 367
  assert.equal(by.irrigation_energy, 536); // 200 L * 2.68
  // 5 acres * 1000 kg * 0.9 = 4500 kg dm; CH4 12.15 kg*27 + N2O 0.315 kg*273
  assert.equal(by.residue_burning, Math.round(12.15 * 27 + 0.315 * 273));
});

test("actions are priced by re-running the calculator", () => {
  const acts = candidateActions(wheatFarm);
  const ids = acts.map((a) => a.id);
  assert.deepEqual(new Set(ids), new Set(["soil_test_split_urea", "stop_residue_burning", "solar_pump", "sprinkler_or_drip"]));
  const solar = acts.find((a) => a.id === "solar_pump");
  assert.equal(solar.co2eSavedKg, 536);
  assert.equal(solar.rsSaved, 18000);
  for (let i = 1; i < acts.length; i++) assert.ok(acts[i - 1].co2eSavedKg >= acts[i].co2eSavedKg);
});

test("rainfed soybean farm gets no pump or burning actions", () => {
  const acts = candidateActions({ acres: 3, ureaKgPerAcre: 10, dapKgPerAcre: 50, pump: "rainfed", burnsResidue: false, irrigation: "flood" });
  assert.deepEqual(acts.map((a) => a.id), ["soil_test_split_urea"]);
});

test("zero or blank inputs do not crash", () => {
  const f = computeFootprint({ acres: "", ureaKgPerAcre: "", pump: "rainfed" });
  assert.equal(f.totalKg, 0);
  assert.equal(f.perAcreKg, 0);
});

import { samplePrices, MSP } from "../server/market.js";
test("sample mandi prices are stable, labelled and near MSP", () => {
  const d = { id: "indore", en: "Indore", hi: "इंदौर" };
  const day = new Date("2026-11-24T06:00:00Z");
  const a = samplePrices("wheat", d, day), b = samplePrices("wheat", d, day);
  assert.deepEqual(a, b);
  assert.equal(a.sample, true);
  assert.equal(a.mspRs, MSP.wheat.rsPerQuintal);
  assert.equal(a.series.length, 7);
  for (const p of a.series) assert.ok(p.modalRs > 2610 * 0.85 && p.modalRs < 2610 * 1.25);
});

import { waterSavedLitres } from "../src/lib/carbon.js";
test("water saved: 5 acres wheat, 30% of 350 mm", () => {
  // 5 * 4046.86 m2 * 0.35 m = 7082 m3 = 7,082,005 L; 30% = 2,124,602 -> rounded to 2,125,000
  assert.equal(waterSavedLitres(5, "wheat"), 2125000);
  assert.equal(waterSavedLitres(5, "unknown"), 0);
  const acts = candidateActions({ ...wheatFarm, cropId: "wheat" });
  const spr = acts.find((a) => a.id === "sprinkler_or_drip");
  assert.equal(spr.waterSavedLitres, 2125000);
  assert.equal(spr.category, "water_conservation");
  assert.equal(acts.find((a) => a.id === "solar_pump").category, "decentralised_renewable");
});

import { combinedSavings, solarCoverage, seasonalPeakSunHrs } from "../src/lib/carbon.js";
test("combined savings come from one re-run, not a sum of cards", () => {
  const farm = { ...wheatFarm, cropId: "wheat" };
  const acts = candidateActions(farm);
  const all = acts.map((a) => a.id);
  const sum = acts.reduce((s, a) => s + a.co2eSavedKg, 0);
  const c = combinedSavings(farm, all);
  // Solar removes all diesel, so sprinkler's diesel saving must not be added again.
  assert.equal(c.co2eSavedKg, 345 + 414 + 536);
  assert.ok(c.co2eSavedKg < sum);
  assert.equal(c.waterSavedLitres, 2125000);
  assert.equal(c.pctCut, Math.round((1295 / 2938) * 100));
  // Two low-cost actions match the impact case (759 kg, 26%).
  const two = combinedSavings(farm, ["soil_test_split_urea", "stop_residue_burning"]);
  assert.equal(two.co2eSavedKg, 759);
  assert.equal(two.pctCut, 26);
});

test("seasonal sunshine: NASA data averaged over irrigation months", () => {
  // Vidisha wheat, Nov-Mar: 4.53, 4.17, 4.31, 5.29, 6.31 -> 4.92 (from solar-climatology.js)
  const p = seasonalPeakSunHrs("vidisha", "wheat");
  assert.ok(p > 4.5 && p < 5.5, String(p));
  assert.equal(seasonalPeakSunHrs("nowhere", "wheat"), null);
});

test("solar coverage per irrigation: 200 L over 5 irrigations = 40 h each", () => {
  const farm = { ...wheatFarm, cropId: "wheat" };
  // 4 peak sun h x 7 days = 28 h per irrigation; need 40 -> 70%
  const c = solarCoverage(farm, 4);
  assert.equal(c.hoursPerIrrigation, 40);
  assert.equal(c.solarHoursPerIrrigation, 28);
  assert.equal(Math.round(c.share * 100), 70);
  const act = candidateActions(farm, { seasonalPeakSunHrs: 4 }).find((a) => a.id === "solar_pump");
  assert.equal(act.solarCoveragePct, 70);
  assert.ok(Math.abs(act.co2eSavedKg - 536 * 0.7) <= 1, String(act.co2eSavedKg)); // totals are rounded separately
});

test("shared pump-hour budget: sprinkler shortens hours, so the sun covers all of it", () => {
  const farm = { ...wheatFarm, cropId: "wheat" };
  // Sprinkler: 140 h -> 28 h per irrigation; 4 h x 7 = 28 -> 100%: all diesel gone
  const c = combinedSavings(farm, ["sprinkler_or_drip", "solar_pump"], { seasonalPeakSunHrs: 4 });
  assert.equal(c.co2eSavedKg, 536);
  assert.equal(c.rsSaved, 18000);
  // Less sun (3 h): 21 of 28 h per irrigation -> 75% of the remaining 140 L replaced; 35 L left
  const p = combinedSavings(farm, ["sprinkler_or_drip", "solar_pump"], { seasonalPeakSunHrs: 3 });
  assert.ok(Math.abs(p.co2eSavedKg - (536 - 35 * 2.68)) <= 1, String(p.co2eSavedKg));
  assert.equal(p.rsSaved, 18000 - 35 * 90);
});

test("missing sunshine is a labelled fallback; zero sunshine covers nothing", () => {
  const farm = { ...wheatFarm, cropId: "wheat" }; // no districtId
  const none = solarCoverage(farm);
  assert.equal(none.share, 1); assert.equal(none.fallback, true);
  const zero = solarCoverage(farm, 0);
  assert.equal(zero.share, 0); assert.equal(zero.fallback, false);
  assert.equal(candidateActions(farm, { seasonalPeakSunHrs: 0 }).find((a) => a.id === "solar_pump").co2eSavedKg, 0);
});

test("real district: Vidisha wheat, 200 L diesel", () => {
  const farm = { ...wheatFarm, cropId: "wheat", districtId: "vidisha" };
  const act = candidateActions(farm).find((a) => a.id === "solar_pump");
  assert.equal(act.coverageFallback, false);
  assert.ok(act.solarCoveragePct > 70 && act.solarCoveragePct < 100, String(act.solarCoveragePct));
});

import { leachingApplies } from "../src/lib/carbon.js";

test("N2O leaching only where IPCC applies it: irrigated (not drip) or monsoon season (review round 7)", () => {
  const base = { acres: 5, ureaKgPerAcre: 0, dapKgPerAcre: 50, pump: "diesel", dieselLitres: 0, electricKwh: 0, irrigation: "flood", burnsResidue: false };
  assert.equal(leachingApplies({ ...base, cropId: "wheat" }), true, "irrigated wheat");
  assert.equal(leachingApplies({ ...base, cropId: "chana", pump: "rainfed" }), false, "rain-fed rabi chana");
  assert.equal(leachingApplies({ ...base, cropId: "wheat", irrigation: "drip" }), false, "drip");
  assert.equal(leachingApplies({ ...base, cropId: "soybean", pump: "rainfed" }), true, "rain-fed kharif soybean (monsoon)");
  // 250 kg DAP x 18% N = 45 kg N. With leaching 5.894 kg CO2e/kg N; without, IPCC direct + volatilisation only.
  const withL = computeFootprint({ ...base, cropId: "chana" }).sources.find((s) => s.id === "fertiliser_n2o").kg;
  const noL = computeFootprint({ ...base, cropId: "chana", pump: "rainfed" }).sources.find((s) => s.id === "fertiliser_n2o").kg;
  assert.ok(Math.abs(withL - 45 * 5.894) <= 1, `${withL}`);
  assert.ok(Math.abs(noL - 45 * (0.010 + 0.11 * 0.010) * (44 / 28) * 273) <= 1, `${noL}`);
  assert.ok(noL < withL);
});
