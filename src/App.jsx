import { useEffect, useState } from "react";
import { STRINGS } from "./i18n.js";
import { DISTRICTS, CROPS } from "./lib/mp.js";
import VoiceFill from "./VoiceFill.jsx";

const fmt = (n, lang) => Math.round(n).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");
const fmtWater = (l, lang, t) =>
  l >= 100000
    ? `${(l / 100000).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { maximumFractionDigits: 1 })} ${t.lakhLitres}`
    : `${fmt(l, lang)} ${t.litres}`;


export default function App() {
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const [lang, setLang] = useState(params.get("lang") === "en" ? "en" : "hi");
  const t = STRINGS[lang];
  useEffect(() => { document.documentElement.lang = lang; document.title = t.appName; }, [lang, t.appName]);

  const [districtId, setDistrictId] = useState(DISTRICTS.some((d) => d.id === params.get("district")) ? params.get("district") : params.has("demo") ? "vidisha" : "indore");
  const [cropId, setCropId] = useState("wheat");
  const [farm, setFarm] = useState({
    acres: 5, ureaKgPerAcre: CROPS.wheat.ureaKgPerAcre, dapKgPerAcre: CROPS.wheat.dapKgPerAcre,
    pump: "diesel", dieselLitres: 200, electricKwh: 0, irrigation: "flood", burnsResidue: true,
  });
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | error

  const set = (k) => (e) => setFarm((f) => ({ ...f, [k]: e.target.type === "number" ? e.target.value : e.target.value }));

  const changeCrop = (id) => {
    setCropId(id);
    const c = CROPS[id];
    setFarm((f) => ({ ...f, ureaKgPerAcre: c.ureaKgPerAcre, dapKgPerAcre: c.dapKgPerAcre, burnsResidue: c.burnCommon }));
  };

  const [filled, setFilled] = useState(new Set());
  const applyVoice = (fields) => {
    const { districtId: d, cropId: c, ...rest } = fields;
    if (d) setDistrictId(d);
    let base = {};
    if (c) { setCropId(c); const cd = CROPS[c]; base = { ureaKgPerAcre: cd.ureaKgPerAcre, dapKgPerAcre: cd.dapKgPerAcre, burnsResidue: cd.burnCommon }; }
    setFarm((f) => ({ ...f, ...base, ...rest }));
    setFilled(new Set(Object.keys(fields)));
    setTimeout(() => setFilled(new Set()), 4000);
  };
  const hl = (k) => (filled.has(k) ? "filled" : undefined);

  // ?demo runs the sample farm straight away (for judges and the demo video).
  useEffect(() => {
    if (params.has("demo")) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e) {
    e?.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/advise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, districtId, cropId, farm }),
      });
      if (res.status === 429) { setStatus("busy"); return; }
      if (!res.ok) throw new Error(String(res.status));
      setResult(await res.json());
      setStatus("idle");
      setTimeout(() => document.getElementById("result")?.focus(), 50);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>🌾 {t.appName}</h1>
          <p className="tagline">{t.tagline}</p>
        </div>
        <button type="button" className="lang" onClick={() => { setLang(lang === "hi" ? "en" : "hi"); setResult(null); }} lang={lang === "hi" ? "en" : "hi"}>
          {t.switchLang}
        </button>
      </header>

      <main>
        <form className="card" onSubmit={submit}>
          <h2>{t.formTitle}</h2>
          <VoiceFill lang={lang} t={t} onFields={applyVoice} />
          <div className="grid">
            <label>{t.district}
              <select className={hl("districtId")} value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
                {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d[lang]}</option>)}
              </select>
            </label>
            <label>{t.crop}
              <select className={hl("cropId")} value={cropId} onChange={(e) => changeCrop(e.target.value)}>
                {Object.entries(CROPS).map(([id, c]) => <option key={id} value={id}>{c[lang]}</option>)}
              </select>
            </label>
            <label>{t.acres}
              <input type="number" min="0" step="0.5" inputMode="decimal" className={hl("acres")} value={farm.acres} onChange={set("acres")} required />
            </label>
            <label>{t.urea}
              <input type="number" min="0" inputMode="numeric" className={hl("ureaKgPerAcre")} value={farm.ureaKgPerAcre} onChange={set("ureaKgPerAcre")} />
            </label>
            <label>{t.dap}
              <input type="number" min="0" inputMode="numeric" className={hl("dapKgPerAcre")} value={farm.dapKgPerAcre} onChange={set("dapKgPerAcre")} />
            </label>
          </div>
          <p className="hint">{t.prefillNote}</p>

          <fieldset>
            <legend>{t.pump}</legend>
            <div className="chips">
              {Object.entries(t.pumpOpts).map(([k, v]) => (
                <label key={k} className={`chip ${farm.pump === k ? "on" : ""}`}>
                  <input type="radio" name="pump" value={k} checked={farm.pump === k} onChange={set("pump")} />{v}
                </label>
              ))}
            </div>
          </fieldset>

          {farm.pump === "diesel" && (
            <label>{t.dieselLitres}
              <input type="number" min="0" inputMode="numeric" className={hl("dieselLitres")} value={farm.dieselLitres} onChange={set("dieselLitres")} />
            </label>
          )}
          {farm.pump === "electric" && (
            <label>{t.electricKwh}
              <input type="number" min="0" inputMode="numeric" className={hl("electricKwh")} value={farm.electricKwh} onChange={set("electricKwh")} />
            </label>
          )}

          {farm.pump !== "rainfed" && (
            <fieldset>
              <legend>{t.irrigation}</legend>
              <div className="chips">
                {Object.entries(t.irrOpts).map(([k, v]) => (
                  <label key={k} className={`chip ${farm.irrigation === k ? "on" : ""}`}>
                    <input type="radio" name="irrigation" value={k} checked={farm.irrigation === k} onChange={set("irrigation")} />{v}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend>{t.burns}</legend>
            <div className="chips">
              {[[true, t.yes], [false, t.no]].map(([v, label]) => (
                <label key={String(v)} className={`chip ${farm.burnsResidue === v ? "on" : ""}`}>
                  <input type="radio" name="burns" checked={farm.burnsResidue === v} onChange={() => setFarm((f) => ({ ...f, burnsResidue: v }))} />{label}
                </label>
              ))}
            </div>
          </fieldset>

          <button className="primary" type="submit" disabled={status === "loading"}>
            {status === "loading" ? t.loading : t.submit}
          </button>
          {status === "error" && <p role="alert" className="error">{t.error}</p>}
          {status === "busy" && <p role="alert" className="error">{t.tooMany}</p>}
        </form>

        {result && <Result r={result} t={t} lang={lang} />}
      </main>

      <footer>
        <p>Build 2036 · TiE Global Summit 2026 · Frontier 02: Climate &amp; Clean Energy</p>
      </footer>
    </div>
  );
}

export function Result({ r, t, lang }) {
  const { footprint: f, actions, savings, savingsAll, weather, market, advice } = r;
  const byId = Object.fromEntries(actions.map((a) => [a.id, a]));
  const max = Math.max(1, ...f.sources.map((s) => s.kg));

  return (
    <section id="result" tabIndex={-1} aria-live="polite" className="results">
      {savings && savings.co2eSavedKg > 0 && (
        <div className="card savings">
          <h2>{t.savingsTitle}</h2>
          <div className="save-stats">
            <div className="stat"><strong>{fmt(savings.co2eSavedKg, lang)}</strong><span>{t.co2Saved}</span><em>{t.ofTotal(savings.pctCut)}</em></div>
            {savings.rsSaved > 0 && <div className="stat"><strong>₹{fmt(savings.rsSaved, lang)}</strong><span>{t.rsSavedLabel}</span></div>}
            {savings.waterSavedLitres > 0 && <div className="stat"><strong>{fmtWater(savings.waterSavedLitres, lang, t)}</strong><span>{t.waterSavedLabel}</span></div>}
          </div>
          {savingsAll && savingsAll.actionIds.length > savings.actionIds.length && (
            <p className="all-options">
              {t.allOptions([
                `${fmt(savingsAll.co2eSavedKg, lang)} ${t.co2Saved} (${savingsAll.pctCut}%)`,
                savingsAll.rsSaved > 0 ? `₹${fmt(savingsAll.rsSaved, lang)}` : null,
                savingsAll.waterSavedLitres > 0 ? `💧 ${fmtWater(savingsAll.waterSavedLitres, lang, t)}` : null,
              ].filter(Boolean).join(" · "))}
            </p>
          )}
          <p className="hint">{t.combinedNote}</p>
        </div>
      )}
      <div className="card">
        <h2>{t.resultTitle}</h2>
        <div className="big">
          <div><strong>{fmt(f.totalKg, lang)}</strong> <span>{t.kg} {t.perSeason}</span></div>
          <div><strong>{fmt(f.perAcreKg, lang)}</strong> <span>{t.kg} {t.perAcre}</span></div>
        </div>
        <ul className="bars">
          {f.sources.filter((s) => s.kg > 0).sort((a, b) => b.kg - a.kg).map((s) => (
            <li key={s.id}>
              <span className="bar-label">{t.sources[s.id]}</span>
              <span className="bar-val">{fmt(s.kg, lang)} ({Math.round(s.share * 100)}%)</span>
              <span className="bar-track"><span className={`bar ${s.id}`} style={{ width: `${(s.kg / max) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <div className="advice-head">
          <h2>{t.adviceTitle}</h2>
          <Speak text={advice.voice_script} lang={lang} t={t} />
        </div>
        <p className={`mode ${advice.mode}`}>{advice.mode === "ai" ? `✨ ${t.aiMode}` : `ⓘ ${t.demoMode}`}</p>
        <p className="summary">{advice.summary}</p>
        {advice.weather_note && <p className="weather-note">🌦️ {advice.weather_note}</p>}

        {advice.actions.length === 0 && <p>{t.noActions}</p>}
        <ol className="actions">
          {advice.actions.map((a) => {
            const n = byId[a.id];
            return (
              <li key={a.id} className="action">
                {n.category && <span className={`badge ${n.category}`}>{t.category[n.category]}</span>}
                <h3>{t.actions[a.id]}</h3>
                <p className="saves">
                  {t.saves}: <strong>{fmt(n.co2eSavedKg, lang)} {t.kg}</strong>
                  {n.rsSaved > 0 && <> · <strong>{t.rs}{fmt(n.rsSaved, lang)}</strong> {t.moneyLabel}</>} {t.perSeasonShort}
                </p>
                {n.waterSavedLitres > 0 && (
                  <p className="water">
                    {t.water}: <strong>{fmtWater(n.waterSavedLitres, lang, t)}</strong> {t.perSeasonShort}
                  </p>
                )}
                {a.id === "solar_pump" && <p className="sun">☀️ {t.coverage(n)}</p>}
                {a.id === "solar_pump" && weather?.ok && weather.solar && <p className="hint">{t.sunLine(weather.solar)}</p>}
                <p>{a.why}</p>
                {a.steps?.length > 0 && <ul>{a.steps.map((s, i) => <li key={i}>{s}</li>)}</ul>}
                <p className="meta"><b>{t.when}:</b> {a.timing}</p>
                {t.schemes[a.id] && <p className="meta"><b>{t.scheme}:</b> {t.schemes[a.id]}</p>}
                {t.assume[a.id] && <p className="assume"><b>{t.assumptions}:</b> {t.assume[a.id]}</p>}
              </li>
            );
          })}
        </ol>

        {(() => {
          const shown = new Set(advice.actions.map((a) => a.id));
          const more = actions.filter((a) => !shown.has(a.id));
          if (!more.length) return null;
          return (
            <div className="more">
              <h3>{t.moreOptions}</h3>
              <ul>
                {more.map((n) => (
                  <li key={n.id}>
                    {n.category && <span className={`badge ${n.category}`}>{t.category[n.category]}</span>}
                    <b>{t.actions[n.id]}</b>: {fmt(n.co2eSavedKg, lang)} {t.kg}
                    {n.rsSaved > 0 && <> · {t.rs}{fmt(n.rsSaved, lang)}</>}
                    {n.waterSavedLitres > 0 && <> · 💧 {fmtWater(n.waterSavedLitres, lang, t)}</>}
                    {t.schemes[n.id] && <span className="hint"> ({t.schemes[n.id]})</span>}
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}
      </div>

      {market && (
        <div className="card">
          <h2>{t.marketTitle}</h2>
          <p className="mode demo">ⓘ {t.sampleLabel}</p>
          <div className="big">
            <div><strong>₹{fmt(market.todayModalRs, lang)}</strong> <span>{t.perQuintal} · {lang === "hi" ? market.mandiHi : market.mandi}</span></div>
            <div><strong>₹{fmt(market.mspRs, lang)}</strong> <span>{t.msp} ({market.mspSeason})</span></div>
          </div>
          <p className={`trend ${market.trend}`}>
            {market.trend === "rising" ? "▲" : market.trend === "falling" ? "▼" : "▬"} {t.trend[market.trend]} ({market.changePct7d > 0 ? "+" : ""}{market.changePct7d}% {t.in7days})
          </p>
          <ul className="spark" aria-label={t.last7days}>
            {market.series.map((p) => {
              const lo = Math.min(...market.series.map((x) => x.modalRs)), hi = Math.max(...market.series.map((x) => x.modalRs));
              const h = hi === lo ? 50 : 15 + ((p.modalRs - lo) / (hi - lo)) * 85;
              return <li key={p.date} title={`${p.date}: ₹${p.modalRs}`} style={{ height: `${h}%` }}><span className="sr-only">{p.date}: ₹{p.modalRs}</span></li>;
            })}
          </ul>
          {advice.market_note && <p>{advice.market_note}</p>}
          <p className="hint">{t.mspSource}: {lang === "hi" && market.mspSourceHi ? market.mspSourceHi : market.mspSource}</p>
        </div>
      )}

      {weather?.ok && (
        <div className="card">
          <h2>{t.weatherTitle}</h2>
          <ul className="days">
            {weather.days.map((d) => (
              <li key={d.date}>
                <span>{new Date(d.date).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric" })}</span>
                <span>{Math.round(d.maxC)}° / {Math.round(d.minC)}°</span>
                <span>{d.rainMm > 0 ? `🌧️ ${d.rainMm} mm` : "☀️"}</span>
              </li>
            ))}
          </ul>
          <p className="hint">
            {t.weatherCredit} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
          </p>
        </div>
      )}

      <details className="card">
        <summary>{t.method}</summary>
        <p>{t.methodText}</p>
      </details>
    </section>
  );
}

function Speak({ text, lang, t }) {
  const [on, setOn] = useState(false);
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return null;
  const toggle = () => {
    if (on) { speechSynthesis.cancel(); setOn(false); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN";
    u.rate = 0.95;
    u.onend = () => setOn(false);
    speechSynthesis.speak(u);
    setOn(true);
  };
  return <button type="button" className="speak" onClick={toggle} aria-pressed={on}>{on ? `⏹ ${t.stop}` : `🔊 ${t.listen}`}</button>;
}
