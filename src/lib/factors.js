// Emission factors and prices used by the carbon calculator.
// Every value names its source. Values marked `assumption: true` are our own
// estimates, and the app shows them to the farmer as assumptions.

export const GWP = {
  // IPCC AR6 WG1 (2021), Table 7.15, 100-year global warming potential
  N2O: { value: 273, source: "IPCC AR6 WG1 (2021), Table 7.15, GWP100" },
  CH4_biogenic: { value: 27.0, source: "IPCC AR6 WG1 (2021), Table 7.15, GWP100 (non-fossil methane)" },
};

export const NITROGEN = {
  // IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.1 and 11.3 (aggregated defaults)
  EF1_direct: { value: 0.010, unit: "kg N2O-N per kg N applied", source: "IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.1 (EF1, aggregated)" },
  FracGASF: { value: 0.11, unit: "fraction of synthetic N volatilised", source: "IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.3" },
  EF4_volatilisation: { value: 0.010, unit: "kg N2O-N per kg N volatilised", source: "IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.3 (EF4, aggregated)" },
  FracLEACH: { value: 0.24, unit: "fraction of N leached (wet climate or irrigated land)", source: "IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.3. Applied where IPCC applies it: irrigated land (except drip) and the monsoon (kharif) season. Zero for rain-fed or drip-irrigated rabi fields, where MP's dry winter makes leaching unlikely." },
  EF5_leaching: { value: 0.011, unit: "kg N2O-N per kg N leached", source: "IPCC 2019 Refinement, Vol. 4, Ch. 11, Table 11.3 (EF5)" },
  N2O_per_N2O_N: 44 / 28,
};

export const FERTILISERS = {
  urea: { nFraction: 0.46, label: "Urea (46% N)", source: "Fertiliser (Control) Order 1985, urea specification" },
  dap: { nFraction: 0.18, label: "DAP (18-46-0)", source: "Fertiliser (Control) Order 1985, DAP specification" },
};

export const UREA_CO2 = {
  // IPCC 2006, Vol. 4, Ch. 11, Eq. 11.13: 0.20 t C per t urea, x 44/12 for CO2
  value: 0.20 * (44 / 12),
  unit: "kg CO2 per kg urea",
  source: "IPCC 2006, Vol. 4, Ch. 11, Eq. 11.13 (urea hydrolysis)",
};

export const ENERGY = {
  diesel: {
    value: 2.68,
    unit: "kg CO2 per litre",
    source: "IPCC 2006, Vol. 2, Ch. 3, default for diesel (74,100 kg CO2/TJ), converted at typical density and calorific value",
  },
  grid: {
    value: 0.727,
    unit: "kg CO2 per kWh",
    source: "CEA CO2 Baseline Database (India) v20.0, Dec 2024: weighted average grid emission factor for FY 2023-24, 0.727 t CO2/MWh. Newer versions (v21.0 with FY 2024-25) exist; update when checked.",
  },
};

export const RESIDUE_BURNING = {
  // IPCC 2006, Vol. 4, Ch. 2, Table 2.5 (agricultural residues) and Table 2.6 (wheat)
  CH4_g_per_kg_dm: { value: 2.7, source: "IPCC 2006, Vol. 4, Ch. 2, Table 2.5" },
  N2O_g_per_kg_dm: { value: 0.07, source: "IPCC 2006, Vol. 4, Ch. 2, Table 2.5" },
  combustionFactor: { value: 0.90, source: "IPCC 2006, Vol. 4, Ch. 2, Table 2.6 (wheat residues)" },
  // CO2 from burning crop residue is biogenic and is not counted (IPCC guidance).
  residueDryMatterKgPerAcre: {
    value: 1000,
    assumption: true,
    source: "Our assumption: about 1 tonne of dry straw left to burn per acre after combine harvest (part of the straw is usually taken for bhusa). Change if you know your field.",
  },
};

export const PRICES = {
  urea_per_kg: { value: 266.5 / 45, source: "Urea MRP Rs 266.50 per 45 kg bag (Govt. of India, subsidised)" },
  dap_per_kg: { value: 1350 / 50, source: "DAP MRP about Rs 1,350 per 50 kg bag (approximate, 2025-26)", assumption: true },
  diesel_per_litre: { value: 90, source: "Diesel about Rs 90 per litre in Madhya Pradesh (approximate)", assumption: true },
};

// Effect sizes for the actions. These are planning estimates, not measurements,
// and the app labels them as such.
export const ACTION_ASSUMPTIONS = {
  ureaCutWithSoilTest: {
    value: 0.20,
    assumption: true,
    source: "Our assumption: following the Soil Health Card dose and splitting urea into 2-3 doses cuts urea use by about 20%. Field results vary.",
  },
  pumpingCutWithSprinkler: {
    value: 0.30,
    assumption: true,
    source: "Our assumption: sprinkler or drip uses about 30% less pumping than flood irrigation for the same crop.",
  },
};

// Typical water applied by flood irrigation in one season, in millimetres of
// water depth over the field. Used only to estimate water saved.
export const IRRIGATION_DEPTH_MM = {
  value: { wheat: 350, chana: 100, soybean: 50, maize: 75 },
  assumption: true,
  source: "Our estimate from usual irrigation counts in Madhya Pradesh: wheat 4-5 irrigations of about 7 cm; chana 1-2; soybean and maize (kharif) mostly rain-fed with 1 protective irrigation.",
};

export const SQ_M_PER_ACRE = 4046.86;

// Solar pump coverage: can this week's sunshine run the farm's pumping?
export const SOLAR_PUMP = {
  dieselLitresPerPumpHour: {
    value: 1.0,
    assumption: true,
    source: "Our assumption: a typical 5 HP diesel irrigation pump burns about 1 litre of diesel an hour.",
  },
  irrigationsPerSeason: {
    value: { wheat: 5, chana: 2, soybean: 1, maize: 1 },
    assumption: true,
    source: "Usual irrigation counts in Madhya Pradesh: wheat 4-5, chana 1-2, kharif soybean and maize about 1 protective irrigation (same schedule as the water estimate).",
  },
  irrigationMonths: {
    value: { wheat: [11, 12, 1, 2, 3], chana: [11, 12, 1, 2], soybean: [8, 9], maize: [8, 9] },
    source: "Months in which these crops are usually irrigated in Madhya Pradesh.",
  },
  windowDays: {
    value: 7,
    assumption: true,
    source: "Our assumption: one irrigation can be spread over up to 7 days by watering the field plot by plot.",
  },
  seasonalSunSource: "NASA POWER climatology (2001-2025), average for the crop's irrigation months.",
  // A solar pump sized like the diesel pump runs at full power for about one hour per peak sun hour.
};
