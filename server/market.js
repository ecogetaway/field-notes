// Mandi prices for the prototype.
// MSP values are real (Govt. of India). Mandi prices and the 7-day trend are
// SAMPLE DATA generated from the MSP, and the app labels them as sample data.
// Next step: replace samplePrices() with live Agmarknet data from data.gov.in.

const RABI_HI = "आर्थिक मामलों की मंत्रिमंडलीय समिति (CCEA), 30 सितंबर 2026 (रबी MSP 2027-28)";
const KHARIF_HI = "आर्थिक मामलों की मंत्रिमंडलीय समिति (CCEA), 13 मई 2026 (खरीफ MSP 2026-27)";

export const MSP = {
  wheat: { rsPerQuintal: 2610, season: "RMS 2027-28", source: "CCEA, 30 Sep 2026 (rabi MSP 2027-28)", sourceHi: RABI_HI },
  chana: { rsPerQuintal: 5958, season: "RMS 2027-28", source: "CCEA, 30 Sep 2026 (rabi MSP 2027-28)", sourceHi: RABI_HI },
  soybean: { rsPerQuintal: 5708, season: "KMS 2026-27", source: "CCEA, 13 May 2026 (kharif MSP 2026-27)", sourceHi: KHARIF_HI },
  maize: { rsPerQuintal: 2410, season: "KMS 2026-27", source: "CCEA, 13 May 2026 (kharif MSP 2026-27)", sourceHi: KHARIF_HI },
};

// Small deterministic pseudo-random generator, so the same district, crop and
// day always show the same sample prices (stable for demos).
function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function samplePrices(cropId, district, today = new Date()) {
  const msp = MSP[cropId];
  if (!msp) return null;
  const day = today.toISOString().slice(0, 10);
  const rand = seeded(`${cropId}|${district.id}|${day}`);

  // Start between -6% and +12% of MSP, then drift a little each day.
  let level = 0.94 + rand() * 0.18;
  const drift = (rand() - 0.5) * 0.02;
  const series = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    level += drift + (rand() - 0.5) * 0.01;
    series.push({ date: d.toISOString().slice(0, 10), modalRs: Math.round(msp.rsPerQuintal * level) });
  }

  const first = series[0].modalRs;
  const last = series[series.length - 1].modalRs;
  const changePct = Math.round(((last - first) / first) * 1000) / 10;
  const trend = changePct > 1.5 ? "rising" : changePct < -1.5 ? "falling" : "stable";

  return {
    sample: true,
    mandi: `${district.en} APMC`,
    mandiHi: `${district.hi} मंडी`,
    mspRs: msp.rsPerQuintal,
    mspSeason: msp.season,
    mspSource: msp.source,
    mspSourceHi: msp.sourceHi,
    todayModalRs: last,
    vsMspRs: last - msp.rsPerQuintal,
    changePct7d: changePct,
    trend,
    series,
  };
}
