// AI advisor. The code chooses the steps (chooseSteps); Claude explains them in
// Hindi or English. It receives the calculator's numbers and must not invent new ones.
// Without an API key, a plain template is used and the app labels it "demo mode".

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

// Sonnet 5.5: fast enough to answer within the web proxy time limit; set AI_MODEL to override.
const MODEL = process.env.AI_MODEL || "claude-sonnet-5-5";

export const hasAiKey = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

const AdviceSchema = z.object({
  summary: z.string().describe("2-3 short sentences: where this farm's emissions come from and the single most useful change."),
  actions: z
    .array(
      z.object({
        id: z.string().describe("The id of the candidate action this entry explains."),
        why: z.string().describe("One or two sentences, in the farmer's language, on why this helps this farm."),
        steps: z.array(z.string()).describe("Up to 3 short practical steps the farmer can take."),
        timing: z.string().describe("When to do it, using the season and the weather forecast if relevant."),
      }),
    )
    .describe("One entry for each candidate action, in the same order as given."),
  weather_note: z.string().describe("One sentence on what the 7-day forecast means for fertiliser or irrigation this week. Empty string if no forecast."),
  market_note: z.string().describe("One or two sentences comparing the mandi price with MSP and the 7-day trend. Say these are sample prices. Empty string if no market data."),
  voice_script: z.string().describe("The same advice as a short spoken message, under 80 words, simple words, no numbers with decimals."),
});

// Frozen system prompt (kept byte-stable so it can be cached).
const SYSTEM = `You are Kisan Saarthi, a farm advisor for smallholder farmers in Madhya Pradesh, India.
You help a farmer cut greenhouse gas emissions in ways that also save money or effort.

Rules:
- You are given the farm's numbers, already calculated by code from published emission factors. Use only those numbers. Never invent, recalculate or estimate any number, price, subsidy amount or yield.
- The code has already chosen the steps for this farm: they are the candidate_actions. Write one entry for each of them, in the same order, using their exact ids. Do not add, drop or reorder steps. If there are none, return an empty actions list and say the farm is already low-emission.
- Be practical and local: mention Krishi Vigyan Kendra (KVK), the Soil Health Card, Custom Hiring Centres or the named scheme when relevant, and tell the farmer to confirm current scheme terms with the local agriculture office.
- Some actions carry a category: "decentralised_renewable" (say it is decentralised renewable energy on the farm; use solarCoveragePct for how much of the pumping solar can run, and never say it removes all diesel unless solarCoveragePct is 100) or "water_conservation" (mention the water saved in litres if waterSavedLitres is given, using lakh litres for large numbers).
- All kg and rupee figures are for one crop season. Say "per season" (Hindi: "हर सीज़न" or "इस फसल में"), never "per year".
- Never state a total or add up the savings of different actions: they overlap, and the app shows the combined total itself.
- Use the weather forecast for timing. Example: do not top-dress urea just before heavy rain, because rain washes nitrogen away.
- Market prices in this prototype are sample data, except MSP, which is official. In market_note, compare the mandi price with MSP and mention government procurement at MSP when the mandi price is below it. Always say the mandi prices are sample prices.
- If language is "hi", write everything in simple everyday Hindi in Devanagari, the way a KVK officer speaks to farmers. Prefer common words (खाद, सिंचाई, पराली, मिट्टी की जांच). Write scheme and official names in Devanagari with the English short form in brackets, for example पीएम-कुसुम (PM-KUSUM), पीएमकेएसवाई (PMKSY), सॉइल हेल्थ कार्ड, न्यूनतम समर्थन मूल्य (MSP).
- If language is "en", write plain simple English.
- Be respectful and short. No lectures about climate change.`;

// Exactly what the AI sees. Kept separate so tests can check it.
export function buildAdvisorInput({ farm, crop, district, footprint, actions, weather, market, lang }) {
  return {
    language: lang,
    district: district.en,
    crop: crop.en,
    season: crop.season,
    farm,
    footprint_kg_co2e: footprint,
    candidate_actions: actions,
    weather_7_day: weather.ok
      ? { next_48h_rain_mm: weather.next48hRainMm, heavy_rain_days: weather.heavyRainDays, solar_7_day_avg: weather.solar, days: weather.days }
      : "not available",
    mandi_prices_sample: market
      ? { mandi: market.mandi, msp_rs_per_quintal: market.mspRs, today_modal_rs: market.todayModalRs, vs_msp_rs: market.vsMspRs, change_7d_pct: market.changePct7d, trend: market.trend, note: "Mandi prices are sample data; MSP is official." }
      : "not available",
  };
}

// Netlify's /api proxy gives up after about 26 s, so stop waiting for the AI before that
// and show the template advice instead (same numbers, labelled demo mode).
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 22000;

let client;
const getClient = () => (client ??= new Anthropic());

export async function getAdvice({ farm, crop, district, footprint, actions, weather, market, lang }) {
  const fallback = (extra = {}) => ({ mode: "demo", ...extra, ...templateAdvice({ footprint, actions, weather, market, lang }) });
  if (!hasAiKey()) return fallback();

  // The code picks the steps; the AI only explains them, so the headline is the same every time.
  const steps = chooseSteps(actions);
  const chosen = steps.map((id) => actions.find((a) => a.id === id));
  const input = buildAdvisorInput({ farm, crop, district, footprint, actions: chosen, weather, market, lang });

  try {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(AdviceSchema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Advise this farmer.\n\n${JSON.stringify(input, null, 2)}` }],
    }, { timeout: AI_TIMEOUT_MS, maxRetries: 0 });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return fallback({ reason: response.stop_reason });
    }

    const advice = response.parsed_output;
    advice.actions = alignToSteps(advice.actions, steps, lang);
    return { mode: "ai", model: response.model, ...advice };
  } catch (error) {
    let reason = "error";
    if (error instanceof Anthropic.APIConnectionTimeoutError) reason = "AI took too long";
    else if (error instanceof Anthropic.AuthenticationError) reason = "invalid API key";
    else if (error instanceof Anthropic.RateLimitError) reason = "rate limited";
    else if (error instanceof Anthropic.APIConnectionError) reason = "no connection to AI service";
    else if (error instanceof Anthropic.APIError) reason = `AI service error ${error.status}`;
    console.error("advisor:", reason, error?.message);
    return fallback({ reason });
  }
}

// ---------- Demo-mode template (no AI) ----------

const T = {
  hi: {
    summary: (src) => `आपके खेत का सबसे बड़ा उत्सर्जन ${src} से है। नीचे दिए कदम उत्सर्जन और खर्च दोनों घटा सकते हैं।`,
    none: "आपका खेत पहले से कम उत्सर्जन वाला है।",
    rain: (mm) => `अगले 2 दिन में लगभग ${mm} मिमी बारिश का अनुमान है। भारी बारिश से ठीक पहले यूरिया न डालें।`,
    dry: "अगले 2 दिन में खास बारिश का अनुमान नहीं है।",
    market: (m) => `${m.mandiHi} में आज का भाव ₹${m.todayModalRs}/क्विंटल है, न्यूनतम समर्थन मूल्य (MSP) ₹${m.mspRs} से ${m.vsMspRs >= 0 ? "₹" + m.vsMspRs + " ज़्यादा" : "₹" + -m.vsMspRs + " कम"}।${m.vsMspRs < 0 ? " समर्थन मूल्य पर सरकारी खरीद केंद्र देखें।" : ""} (ये नमूना भाव हैं।)`,
    src: { fertiliser_n2o: "खाद (नाइट्रोजन)", urea_co2: "यूरिया", irrigation_energy: "सिंचाई पंप", residue_burning: "पराली जलाने" },
    act: {
      soil_test_split_urea: ["मिट्टी की जांच कराकर यूरिया की सही मात्रा डालें और उसे 2-3 बार में बांटें।", ["KVK या कृषि विभाग से मिट्टी की जांच कराएं", "सॉइल हेल्थ कार्ड की मात्रा से ज़्यादा न डालें", "यूरिया 2-3 बार में डालें"], "अगली खाद डालने से पहले"],
      stop_residue_burning: ["पराली न जलाएं; मशीन से मिट्टी में मिलाएं या भूसा बनाएं।", ["कस्टम हायरिंग सेंटर से सुपर सीडर या हैप्पी सीडर किराए पर लें", "पराली से भूसा बनवाएं", "पराली खेत में मल्च की तरह छोड़ें"], "कटाई के तुरंत बाद"],
      solar_pump: ["डीज़ल पंप की जगह सोलर पंप लगाएं।", ["पीएम-कुसुम (PM-KUSUM) योजना की जानकारी कृषि कार्यालय से लें", "आवेदन की शर्तें पक्की करें"], "अगले सीज़न से पहले"],
      sprinkler_or_drip: ["फ्लड सिंचाई की जगह स्प्रिंकलर या ड्रिप अपनाएं।", ["पीएमकेएसवाई (PMKSY) 'पर ड्रॉप मोर क्रॉप' की जानकारी लें", "पहले एक हिस्से में आज़माएं"], "अगली सिंचाई से पहले"],
    },
  },
  en: {
    summary: (src) => `Your farm's biggest emission source is ${src}. The steps below can cut both emissions and costs.`,
    none: "Your farm is already low-emission.",
    rain: (mm) => `About ${mm} mm of rain is forecast in the next 2 days. Do not apply urea just before heavy rain.`,
    dry: "No significant rain is forecast for the next 2 days.",
    market: (m) => `Today's price at ${m.mandi} is Rs ${m.todayModalRs}/quintal, Rs ${Math.abs(m.vsMspRs)} ${m.vsMspRs >= 0 ? "above" : "below"} the MSP of Rs ${m.mspRs}.${m.vsMspRs < 0 ? " Check government procurement at MSP." : ""} (These are sample prices.)`,
    src: { fertiliser_n2o: "fertiliser nitrogen", urea_co2: "urea", irrigation_energy: "the irrigation pump", residue_burning: "burning crop residue" },
    act: {
      soil_test_split_urea: ["Get a soil test, use the recommended urea dose and split it into 2-3 applications.", ["Get a soil test at the KVK or agriculture office", "Do not exceed the Soil Health Card dose", "Split urea into 2-3 doses"], "Before your next fertiliser dose"],
      stop_residue_burning: ["Do not burn straw; mix it into the soil by machine or sell it as bhusa.", ["Hire a super seeder or happy seeder from a Custom Hiring Centre", "Have the straw made into bhusa", "Leave straw as mulch"], "Right after harvest"],
      solar_pump: ["Replace the diesel pump with a solar pump.", ["Ask the agriculture office about PM-KUSUM", "Confirm the current application terms"], "Before next season"],
      sprinkler_or_drip: ["Switch from flood irrigation to sprinkler or drip.", ["Ask about PMKSY Per Drop More Crop", "Try it on part of the field first"], "Before your next irrigation"],
    },
  },
};

// Text for one action from the fixed template (used in demo mode and to fill in
// an action the AI left out).
export function templateAction(id, lang) {
  const t = T[lang] || T.en;
  const [why, steps, timing] = t.act[id];
  return { id, why, steps, timing };
}

/**
 * The server, not the model, guarantees the water-conservation step is shown
 * when it applies: if the AI's picks leave it out, it replaces the last pick
 * (or is added if there are fewer than 3), with template text.
 */
export function enforceWater(picked, candidates, lang, n = 3) {
  const water = candidates.find((a) => a.category === "water_conservation");
  if (!water || picked.some((a) => a.id === water.id)) return picked;
  const out = picked.slice(0, n);
  const add = templateAction(water.id, lang);
  if (out.length >= n) out[n - 1] = add;
  else out.push(add);
  return out;
}

/**
 * The steps shown and counted in the headline: top 3 by carbon saved, with the
 * water-conservation step always included when it applies. Same in AI and demo mode.
 */
export function chooseSteps(actions, n = 3) {
  return enforceWater(actions.slice(0, n), actions, "en", n).map((a) => a.id);
}

/** Put the AI's text onto exactly the chosen steps, in order; fill any gap from the template. */
export function alignToSteps(aiActions, steps, lang) {
  const byId = new Map((aiActions || []).map((a) => [a.id, a]));
  return steps.map((id) => byId.get(id) ?? templateAction(id, lang));
}

export function templateAdvice({ footprint, actions, weather, market, lang }) {
  const t = T[lang] || T.en;
  const top = [...footprint.sources].sort((a, b) => b.kg - a.kg)[0];
  const summary = !actions.length || !top || top.kg === 0 ? t.none : t.summary(t.src[top.id]);
  // Same steps as AI mode.
  const acts = chooseSteps(actions).map((id) => templateAction(id, lang));
  const weather_note = weather?.ok ? (weather.next48hRainMm >= 5 ? t.rain(weather.next48hRainMm) : t.dry) : "";
  const market_note = market ? t.market(market) : "";
  return { summary, actions: acts, weather_note, market_note, voice_script: [summary, ...acts.map((a) => a.why)].join(" ") };
}
