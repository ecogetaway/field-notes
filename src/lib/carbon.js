// Farm carbon calculator. Pure functions, shared by the browser and the server.
// The AI never computes these numbers; it only explains them.

import { GWP, NITROGEN, FERTILISERS, UREA_CO2, ENERGY, RESIDUE_BURNING, PRICES, ACTION_ASSUMPTIONS, IRRIGATION_DEPTH_MM, SQ_M_PER_ACRE, SOLAR_PUMP } from "./factors.js";
import { PEAK_SUN_HRS_BY_MONTH } from "./solar-climatology.js";
import { CROPS } from "./mp.js";

// Litres of water saved per season by moving from flood to sprinkler or drip.
export function waterSavedLitres(acres, cropId) {
  const depthMm = IRRIGATION_DEPTH_MM.value[cropId];
  if (!depthMm || !(acres > 0)) return 0;
  const floodLitres = acres * SQ_M_PER_ACRE * (depthMm / 1000) * 1000; // m3 -> litres
  return Math.round((floodLitres * ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.value) / 1000) * 1000;
}

const round = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;

// kg CO2e of N2O (direct + indirect) per kg of nitrogen applied
// IPCC counts nitrogen leaching on irrigated land (except drip) and in wet seasons.
// In MP that means irrigated fields and the monsoon (kharif) crop; a rain-fed or
// drip-irrigated rabi field in the dry winter gets no leaching.
export function leachingApplies(farm = {}) {
  const irrigated = farm.pump !== "rainfed" && farm.irrigation !== "drip";
  const monsoon = CROPS[farm.cropId]?.season === "kharif";
  return irrigated || monsoon;
}

export function n2oCo2ePerKgN(leaching = true) {
  const direct = NITROGEN.EF1_direct.value;
  const indirect =
    NITROGEN.FracGASF.value * NITROGEN.EF4_volatilisation.value +
    (leaching ? NITROGEN.FracLEACH.value * NITROGEN.EF5_leaching.value : 0);
  return (direct + indirect) * NITROGEN.N2O_per_N2O_N * GWP.N2O.value;
}

/**
 * @param {object} farm
 * @param {number} farm.acres
 * @param {number} farm.ureaKgPerAcre
 * @param {number} farm.dapKgPerAcre
 * @param {"diesel"|"electric"|"solar"|"rainfed"} farm.pump
 * @param {number} farm.dieselLitres   season total (diesel pump)
 * @param {number} farm.electricKwh    season total (electric pump)
 * @param {boolean} farm.burnsResidue
 * @param {number} [farm.burnAcres]    defaults to all acres
 * @param {"flood"|"sprinkler"|"drip"} farm.irrigation
 */
export function computeFootprint(farm) {
  const acres = Math.max(0, Number(farm.acres) || 0);
  const ureaKg = acres * (Number(farm.ureaKgPerAcre) || 0);
  const dapKg = acres * (Number(farm.dapKgPerAcre) || 0);
  const nKg = ureaKg * FERTILISERS.urea.nFraction + dapKg * FERTILISERS.dap.nFraction;

  const sources = [];

  const fertN2O = nKg * n2oCo2ePerKgN(leachingApplies(farm));
  sources.push({ id: "fertiliser_n2o", kg: fertN2O });

  const ureaCo2 = ureaKg * UREA_CO2.value;
  sources.push({ id: "urea_co2", kg: ureaCo2 });

  let pumpKg = 0;
  if (farm.pump === "diesel") pumpKg = (Number(farm.dieselLitres) || 0) * ENERGY.diesel.value;
  if (farm.pump === "electric") pumpKg = (Number(farm.electricKwh) || 0) * ENERGY.grid.value;
  sources.push({ id: "irrigation_energy", kg: pumpKg });

  let burnKg = 0;
  const burnAcres = farm.burnsResidue ? Math.min(acres, Number(farm.burnAcres ?? acres) || 0) : 0;
  if (burnAcres > 0) {
    const dmBurnt = burnAcres * RESIDUE_BURNING.residueDryMatterKgPerAcre.value * RESIDUE_BURNING.combustionFactor.value;
    const ch4 = (dmBurnt * RESIDUE_BURNING.CH4_g_per_kg_dm.value) / 1000;
    const n2o = (dmBurnt * RESIDUE_BURNING.N2O_g_per_kg_dm.value) / 1000;
    burnKg = ch4 * GWP.CH4_biogenic.value + n2o * GWP.N2O.value;
  }
  sources.push({ id: "residue_burning", kg: burnKg });

  const totalKg = sources.reduce((s, x) => s + x.kg, 0);
  return {
    acres,
    ureaKg: round(ureaKg),
    dapKg: round(dapKg),
    nitrogenKg: round(nKg, 1),
    leaching: leachingApplies(farm),
    burnAcres,
    totalKg: round(totalKg),
    perAcreKg: acres ? round(totalKg / acres) : 0,
    sources: sources.map((s) => ({ ...s, kg: round(s.kg), share: totalKg ? round(s.kg / totalKg, 3) : 0 })),
    inputCostRs: round(ureaKg * PRICES.urea_per_kg.value + dapKg * PRICES.dap_per_kg.value + (farm.pump === "diesel" ? (Number(farm.dieselLitres) || 0) * PRICES.diesel_per_litre.value : 0)),
  };
}

// Seasonal sunshine for a district and crop: NASA POWER long-term average
// peak sun hours, averaged over the crop's irrigation months.
export function seasonalPeakSunHrs(districtId, cropId) {
  const months = PEAK_SUN_HRS_BY_MONTH[districtId];
  const irr = SOLAR_PUMP.irrigationMonths.value[cropId];
  if (!months || !irr) return null;
  return round(irr.reduce((s, m) => s + months[m - 1], 0) / irr.length, 2);
}

/**
 * Solar pump coverage: share of the farm's pumping the sun can supply.
 * One shared pump-hour budget: hours come from the diesel the farmer reports
 * (after any sprinkler cut), split across the crop's irrigations. Each irrigation
 * can use up to SOLAR_PUMP.windowDays days of seasonal sunshine.
 * @param {object} farm  needs dieselLitres, cropId, districtId
 * @param {number} [peakOverride] seasonal peak sun hours (tests only)
 */
export function solarCoverage(farm, peakOverride) {
  const pumpHours = (Number(farm.dieselLitres) || 0) / SOLAR_PUMP.dieselLitresPerPumpHour.value;
  const irrigations = SOLAR_PUMP.irrigationsPerSeason.value[farm.cropId] ?? 1;
  const windowDays = SOLAR_PUMP.windowDays.value;
  const peak = Number.isFinite(peakOverride) ? peakOverride : seasonalPeakSunHrs(farm.districtId, farm.cropId);
  const base = { pumpHours: round(pumpHours), irrigations, windowDays, hoursPerIrrigation: round(pumpHours / irrigations, 1) };
  if (!Number.isFinite(peak)) {
    // No sunshine data: assume full coverage and label it as a fallback.
    return { ...base, share: 1, peakSunHrs: null, solarHoursPerIrrigation: null, fallback: true };
  }
  const solarPerIrrigation = Math.max(0, peak) * windowDays;
  const need = pumpHours / irrigations;
  const share = need <= 0 ? 1 : Math.min(1, solarPerIrrigation / need);
  return { ...base, share, peakSunHrs: peak, solarHoursPerIrrigation: round(solarPerIrrigation, 1), fallback: false };
}

// Each action is a change to the farm inputs. Applying several in order gives
// the combined effect without double counting (e.g. solar and sprinkler both cut diesel).
const ACTION_CHANGES = {
  soil_test_split_urea: (f) => ({ ...f, ureaKgPerAcre: (Number(f.ureaKgPerAcre) || 0) * (1 - ACTION_ASSUMPTIONS.ureaCutWithSoilTest.value) }),
  stop_residue_burning: (f) => ({ ...f, burnsResidue: false }),
  solar_pump: (f, ctx) => {
    // Coverage is worked out on the pumping that is left at this point,
    // so a sprinkler that shortens the schedule lets the sun cover more.
    const share = solarCoverage(f, ctx.peak).share;
    const left = (Number(f.dieselLitres) || 0) * (1 - share);
    return share >= 1 ? { ...f, pump: "solar", dieselLitres: 0 } : { ...f, dieselLitres: left };
  },
  sprinkler_or_drip: (f) => {
    const cut = ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.value;
    return { ...f, dieselLitres: (Number(f.dieselLitres) || 0) * (1 - cut), electricKwh: (Number(f.electricKwh) || 0) * (1 - cut) };
  },
};
const ORDER = ["soil_test_split_urea", "stop_residue_burning", "sprinkler_or_drip", "solar_pump"];

/**
 * Candidate actions, each priced by re-running the calculator with changed inputs.
 * Returns only actions that apply to this farm.
 * @param {object} [opts] { solar: { avgPeakSunHrs } } from the weather forecast
 */
export function candidateActions(farm, opts = {}) {
  const base = computeFootprint(farm);
  const ctx = { peak: opts.seasonalPeakSunHrs, coverage: solarCoverage(farm, opts.seasonalPeakSunHrs) };
  const actions = [];
  const diff = (id) => {
    const after = computeFootprint(ACTION_CHANGES[id](farm, ctx));
    return { co2eSavedKg: round(base.totalKg - after.totalKg), rsSaved: round(base.inputCostRs - after.inputCostRs) };
  };

  if (base.ureaKg > 0) {
    actions.push({
      id: "soil_test_split_urea",
      ...diff("soil_test_split_urea"),
      assumptions: [ACTION_ASSUMPTIONS.ureaCutWithSoilTest.source],
      scheme: "Soil Health Card scheme",
    });
  }

  if (farm.burnsResidue && base.burnAcres > 0) {
    actions.push({
      id: "stop_residue_burning",
      ...diff("stop_residue_burning"),
      assumptions: [RESIDUE_BURNING.residueDryMatterKgPerAcre.source],
      scheme: "Crop residue management machines through Custom Hiring Centres",
      note: "The bigger gain is cleaner air and keeping straw nutrients in the soil; the greenhouse number alone understates it.",
    });
  }

  if (farm.pump === "diesel" && Number(farm.dieselLitres) > 0) {
    actions.push({
      id: "solar_pump",
      ...diff("solar_pump"),
      category: "decentralised_renewable",
      solarCoveragePct: Math.round(ctx.coverage.share * 100),
      pumpHours: ctx.coverage.pumpHours,
      coverageFallback: ctx.coverage.fallback,
      seasonalPeakSunHrs: ctx.coverage.peakSunHrs,
      irrigations: ctx.coverage.irrigations,
      hoursPerIrrigation: ctx.coverage.hoursPerIrrigation,
      solarHoursPerIrrigation: ctx.coverage.solarHoursPerIrrigation,
      windowDays: ctx.coverage.windowDays,
      assumptions: [
        "Saving counts diesel cost only; it excludes the cost of the solar pump and any subsidy. Solar replaces diesel only for the share of pumping the sun can cover.",
        SOLAR_PUMP.dieselLitresPerPumpHour.source,
        SOLAR_PUMP.irrigationsPerSeason.source,
        SOLAR_PUMP.windowDays.source,
        SOLAR_PUMP.seasonalSunSource,
      ],
      scheme: "PM-KUSUM Component B (standalone solar pumps)",
    });
  }

  const pumped = (farm.pump === "diesel" && Number(farm.dieselLitres) > 0) || (farm.pump === "electric" && Number(farm.electricKwh) > 0);
  if (pumped && farm.irrigation === "flood") {
    actions.push({
      id: "sprinkler_or_drip",
      ...diff("sprinkler_or_drip"),
      category: "water_conservation",
      waterSavedLitres: waterSavedLitres(base.acres, farm.cropId),
      assumptions: [ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.source, IRRIGATION_DEPTH_MM.source],
      scheme: "PMKSY Per Drop More Crop",
    });
  }

  return actions.sort((a, b) => b.co2eSavedKg - a.co2eSavedKg);
}

/**
 * Combined effect of several actions, from ONE re-run of the calculator with
 * all of them applied together (no double counting).
 */
export function combinedSavings(farm, actionIds, opts = {}) {
  const base = computeFootprint(farm);
  const ctx = { peak: opts.seasonalPeakSunHrs, coverage: solarCoverage(farm, opts.seasonalPeakSunHrs) };
  const ids = ORDER.filter((id) => actionIds.includes(id));
  let changed = { ...farm };
  for (const id of ids) changed = ACTION_CHANGES[id](changed, ctx);
  const after = computeFootprint(changed);
  const co2eSavedKg = round(base.totalKg - after.totalKg);
  return {
    actionIds: ids,
    co2eSavedKg,
    rsSaved: round(base.inputCostRs - after.inputCostRs),
    waterSavedLitres: ids.includes("sprinkler_or_drip") ? waterSavedLitres(base.acres, farm.cropId) : 0,
    pctCut: base.totalKg ? Math.round((co2eSavedKg / base.totalKg) * 100) : 0,
    totalBeforeKg: base.totalKg,
    totalAfterKg: after.totalKg,
  };
}

/**
 * Everything the results screen shows, from ONE farm object (crop and district
 * included), so the chart, the step cards and the headline can never disagree.
 */
export function farmReport(farm, stepIds) {
  const footprint = computeFootprint(farm);
  const actions = candidateActions(farm);
  const savingsAll = combinedSavings(farm, actions.map((a) => a.id));
  const savings = stepIds ? combinedSavings(farm, stepIds) : null;
  return { footprint, actions, savingsAll, savings };
}
