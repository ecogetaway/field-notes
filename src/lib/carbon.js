// Farm carbon calculator. Pure functions, shared by the browser and the server.
// The AI never computes these numbers; it only explains them.

import { GWP, NITROGEN, FERTILISERS, UREA_CO2, ENERGY, RESIDUE_BURNING, PRICES, ACTION_ASSUMPTIONS, IRRIGATION_DEPTH_MM, SQ_M_PER_ACRE } from "./factors.js";

// Litres of water saved per season by moving from flood to sprinkler or drip.
export function waterSavedLitres(acres, cropId) {
  const depthMm = IRRIGATION_DEPTH_MM.value[cropId];
  if (!depthMm || !(acres > 0)) return 0;
  const floodLitres = acres * SQ_M_PER_ACRE * (depthMm / 1000) * 1000; // m3 -> litres
  return Math.round((floodLitres * ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.value) / 1000) * 1000;
}

const round = (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d;

// kg CO2e of N2O (direct + indirect) per kg of nitrogen applied
export function n2oCo2ePerKgN() {
  const direct = NITROGEN.EF1_direct.value;
  const indirect =
    NITROGEN.FracGASF.value * NITROGEN.EF4_volatilisation.value +
    NITROGEN.FracLEACH.value * NITROGEN.EF5_leaching.value;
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

  const fertN2O = nKg * n2oCo2ePerKgN();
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
    burnAcres,
    totalKg: round(totalKg),
    perAcreKg: acres ? round(totalKg / acres) : 0,
    sources: sources.map((s) => ({ ...s, kg: round(s.kg), share: totalKg ? round(s.kg / totalKg, 3) : 0 })),
    inputCostRs: round(ureaKg * PRICES.urea_per_kg.value + dapKg * PRICES.dap_per_kg.value + (farm.pump === "diesel" ? (Number(farm.dieselLitres) || 0) * PRICES.diesel_per_litre.value : 0)),
  };
}

/**
 * Candidate actions, each priced by re-running the calculator with changed inputs.
 * Returns only actions that apply to this farm.
 */
export function candidateActions(farm) {
  const base = computeFootprint(farm);
  const actions = [];
  const diff = (changed) => {
    const after = computeFootprint({ ...farm, ...changed });
    return { co2eSavedKg: round(base.totalKg - after.totalKg), rsSaved: round(base.inputCostRs - after.inputCostRs) };
  };

  if (base.ureaKg > 0) {
    const cut = ACTION_ASSUMPTIONS.ureaCutWithSoilTest.value;
    actions.push({
      id: "soil_test_split_urea",
      ...diff({ ureaKgPerAcre: (Number(farm.ureaKgPerAcre) || 0) * (1 - cut) }),
      assumptions: [ACTION_ASSUMPTIONS.ureaCutWithSoilTest.source],
      scheme: "Soil Health Card scheme",
    });
  }

  if (farm.burnsResidue && base.burnAcres > 0) {
    actions.push({
      id: "stop_residue_burning",
      ...diff({ burnsResidue: false }),
      assumptions: [RESIDUE_BURNING.residueDryMatterKgPerAcre.source],
      scheme: "Crop residue management machines through Custom Hiring Centres",
      note: "The bigger gain is cleaner air and keeping straw nutrients in the soil; the greenhouse number alone understates it.",
    });
  }

  if (farm.pump === "diesel" && Number(farm.dieselLitres) > 0) {
    actions.push({
      id: "solar_pump",
      ...diff({ pump: "solar", dieselLitres: 0 }),
      category: "decentralised_renewable",
      assumptions: ["Saving counts diesel cost only; it excludes the cost of the solar pump and any subsidy."],
      scheme: "PM-KUSUM Component B (standalone solar pumps)",
    });
  }

  const pumped = (farm.pump === "diesel" && Number(farm.dieselLitres) > 0) || (farm.pump === "electric" && Number(farm.electricKwh) > 0);
  if (pumped && farm.irrigation === "flood") {
    const cut = ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.value;
    actions.push({
      id: "sprinkler_or_drip",
      ...diff({ dieselLitres: (Number(farm.dieselLitres) || 0) * (1 - cut), electricKwh: (Number(farm.electricKwh) || 0) * (1 - cut) }),
      category: "water_conservation",
      waterSavedLitres: waterSavedLitres(base.acres, farm.cropId),
      assumptions: [ACTION_ASSUMPTIONS.pumpingCutWithSprinkler.source, IRRIGATION_DEPTH_MM.source],
      scheme: "PMKSY Per Drop More Crop",
    });
  }

  return actions.sort((a, b) => b.co2eSavedKg - a.co2eSavedKg);
}
