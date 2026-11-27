// 7-day forecast from Open-Meteo (free, no API key). Returns a short summary
// the advisor can use to time fertiliser and irrigation.

const cache = new Map(); // key -> { at, data }
const TTL_MS = 30 * 60 * 1000;

export async function getForecast(lat, lon) {
  const key = `${lat},${lon}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunshine_duration,shortwave_radiation_sum` +
    `&timezone=Asia%2FKolkata&forecast_days=7`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const j = await res.json();
    const d = j.daily;
    const days = d.time.map((date, i) => ({
      date,
      maxC: d.temperature_2m_max[i],
      minC: d.temperature_2m_min[i],
      rainMm: d.precipitation_sum[i],
      rainChance: d.precipitation_probability_max[i],
      sunshineHrs: Math.round((d.sunshine_duration[i] / 3600) * 10) / 10,
      // MJ/m2/day / 3.6 = kWh/m2/day = 'peak sun hours'
      peakSunHrs: Math.round((d.shortwave_radiation_sum[i] / 3.6) * 10) / 10,
    }));
    const next48hRainMm = Math.round((days[0].rainMm + days[1].rainMm) * 10) / 10;
    const heavyRainDays = days.filter((x) => x.rainMm >= 20).map((x) => x.date);
    const avg = (k) => Math.round((days.reduce((s, x) => s + (x[k] || 0), 0) / days.length) * 10) / 10;
    const solar = { avgSunshineHrs: avg("sunshineHrs"), avgPeakSunHrs: avg("peakSunHrs") };
    const data = { ok: true, source: "Open-Meteo", days, next48hRainMm, heavyRainDays, solar };
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch (err) {
    return { ok: false, error: String(err.message || err) };
  }
}
