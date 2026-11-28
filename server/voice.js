// Voice input: turn what the farmer said (Hindi or English) into form fields.
// The browser does speech-to-text; this file does text-to-fields.
// With an API key, Claude extracts the fields. Without one, a simple keyword
// parser handles the common phrases, and the app labels it "demo mode".

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { DISTRICTS, CROPS } from "../src/lib/mp.js";
import { hasAiKey } from "./advisor.js";

// Sonnet 5.5: fast enough to answer within the web proxy time limit; set AI_MODEL to override.
const MODEL = process.env.AI_MODEL || "claude-sonnet-5-5";
const UREA_BAG_KG = 45;
const DAP_BAG_KG = 50;

const FieldsSchema = z.object({
  districtId: z.enum(DISTRICTS.map((d) => d.id)).nullable(),
  cropId: z.enum(Object.keys(CROPS)).nullable(),
  acres: z.number().nullable(),
  ureaKgPerAcre: z.number().nullable().describe("kg per acre. A bag (बोरी) of urea is 45 kg. If the farmer gives a total for the whole field, divide by acres."),
  dapKgPerAcre: z.number().nullable().describe("kg per acre. A bag of DAP is 50 kg. If the farmer gives a total for the whole field, divide by acres."),
  pump: z.enum(["diesel", "electric", "solar", "rainfed"]).nullable(),
  dieselLitres: z.number().nullable().describe("Diesel for the whole season, litres."),
  electricKwh: z.number().nullable().describe("Electricity for the whole season, units (kWh)."),
  irrigation: z.enum(["flood", "sprinkler", "drip"]).nullable(),
  burnsResidue: z.boolean().nullable(),
  heard: z.string().describe("One short sentence, in the farmer's language, repeating back what you understood, so they can check it."),
});

const SYSTEM = `You fill in a farm form for a farmer in Madhya Pradesh from what they said aloud.
The text comes from speech recognition, so expect spelling mistakes, Hindi number words (पांच, दस, डेढ़, ढाई) and mixed Hindi and English.
Rules:
- Fill only what the farmer actually said. Use null for anything not mentioned. Never guess.
- Districts: ${DISTRICTS.map((d) => `${d.id} (${d.hi}, ${d.en})`).join("; ")}. Map nearby towns to their district only if you are sure (for example Itarsi to narmadapuram, Mhow to indore); otherwise null.
- Crops: ${Object.entries(CROPS).map(([id, c]) => `${id} (${c.hi}, ${c.en})`).join("; ")}.
- A bag (बोरी/कट्टा) of urea is ${UREA_BAG_KG} kg; a bag of DAP is ${DAP_BAG_KG} kg. Give fertiliser per acre: if the farmer says "per acre" (प्रति एकड़ / एक एकड़ में) use it as is; if they give a total for the field, divide by acres.
- Pump: diesel (डीज़ल), electric (बिजली/मोटर), solar (सोलर), rainfed (बारिश पर / सिंचाई नहीं).
- Irrigation: flood (खुली/पानी छोड़कर/नाली), sprinkler (स्प्रिंकलर/फव्वारा), drip (ड्रिप/टपक).
- burnsResidue: true if they burn stubble (पराली/नरवाई जलाते हैं), false if they say they do not.
- "heard": repeat back briefly in the language given.`;

let client;
const getClient = () => (client ??= new Anthropic());

export async function parseVoice(text, lang) {
  if (!hasAiKey()) return { mode: "demo", ...keywordParse(text, lang) };
  try {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(FieldsSchema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `Language: ${lang}\nFarmer said: ${text}` }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return { mode: "demo", reason: response.stop_reason, ...keywordParse(text, lang) };
    }
    const { heard, ...fields } = response.parsed_output;
    return { mode: "ai", fields: clean(fields), heard };
  } catch (error) {
    let reason = "error";
    if (error instanceof Anthropic.AuthenticationError) reason = "invalid API key";
    else if (error instanceof Anthropic.RateLimitError) reason = "rate limited";
    else if (error instanceof Anthropic.APIConnectionError) reason = "no connection to AI service";
    else if (error instanceof Anthropic.APIError) reason = `AI service error ${error.status}`;
    console.error("voice:", reason, error?.message);
    return { mode: "demo", reason, ...keywordParse(text, lang) };
  }
}

// Drop nulls and clamp numbers to sensible ranges.
function clean(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v === null || v === undefined) continue;
    out[k] = typeof v === "number" ? Math.max(0, Math.round(v * 10) / 10) : v;
  }
  return out;
}

// ---------- Demo mode: simple keyword parser (no AI) ----------

const NUM_WORDS = {
  "आधा": 0.5, "एक": 1, "डेढ़": 1.5, "डेढ": 1.5, "दो": 2, "ढाई": 2.5, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "छः": 6,
  "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12, "पंद्रह": 15, "बीस": 20, "पच्चीस": 25, "तीस": 30,
  "चालीस": 40, "पचास": 50, "साठ": 60, "सत्तर": 70, "अस्सी": 80, "सौ": 100, "डेढ़सौ": 150, "दोसौ": 200, "तीनसौ": 300,
  half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, fifty: 50, hundred: 100,
};

// Number written just before a unit word: "5 एकड़", "पांच एकड़", "दो सौ लीटर"
function numberBefore(text, unitPattern) {
  const t = text.replace(/(\S+)\s+सौ/g, (m, a) => (NUM_WORDS[a] ? `${NUM_WORDS[a] * 100}` : m));
  const re = new RegExp(`(\\d+(?:\\.\\d+)?|[\\p{L}\\p{M}]+)\\s*(?:${unitPattern})`, "iu");
  const m = t.match(re);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isNaN(n)) return n;
  return NUM_WORDS[m[1].toLowerCase()] ?? null;
}

// Number after a word: "यूरिया दो बोरी", "urea 2 bags"
function numberAfter(text, wordPattern, unitPattern) {
  const re = new RegExp(`(?:${wordPattern})\\s*(\\d+(?:\\.\\d+)?|[\\p{L}\\p{M}]+)\\s*(?:${unitPattern})`, "iu");
  const m = text.match(re);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isNaN(n)) return n;
  return NUM_WORDS[m[1].toLowerCase()] ?? null;
}

export function keywordParse(text, lang = "hi") {
  const s = ` ${text.toLowerCase()} `;
  const f = {};

  const d = DISTRICTS.find((x) => s.includes(x.hi) || s.includes(x.en.toLowerCase()));
  if (d) f.districtId = d.id;

  const cropWords = { wheat: ["गेहूं", "गेहूँ", "गेंहू", "wheat"], chana: ["चना", "chana", "gram"], soybean: ["सोयाबीन", "soybean", "soyabean"], maize: ["मक्का", "maize", "corn"] };
  for (const [id, words] of Object.entries(cropWords)) if (words.some((w) => s.includes(w))) { f.cropId = id; break; }

  const acres = numberBefore(s, "एकड़|एकड|acres?");
  if (acres !== null) f.acres = acres;

  const perAcre = /प्रति\s*एकड़|एक\s*एकड़\s*में|per\s*acre/iu.test(s);
  const fert = (name, bagKg) => {
    const bagWords = "बोरी|बोरा|कट्टा|कट्टे|bags?";
    const bags = numberBefore(s, `(?:${bagWords})\\s*(?:${name})`) ?? numberAfter(s, name, bagWords);
    const kg = numberBefore(s, `(?:किलो|kg)\\s*(?:${name})`) ?? numberAfter(s, name, "किलो|kg");
    const total = bags !== null ? bags * bagKg : kg;
    if (total === null) return null;
    return perAcre || !f.acres ? total : Math.round((total / f.acres) * 10) / 10;
  };
  const urea = fert("यूरिया|urea", UREA_BAG_KG);
  if (urea !== null) f.ureaKgPerAcre = urea;
  const dap = fert("डीएपी|dap|डी\\s*ए\\s*पी", DAP_BAG_KG);
  if (dap !== null) f.dapKgPerAcre = dap;

  if (/सोलर|solar/iu.test(s)) f.pump = "solar";
  else if (/डीज़ल|डीजल|diesel/iu.test(s)) f.pump = "diesel";
  else if (/बिजली|मोटर|electric/iu.test(s)) f.pump = "electric";
  else if (/बारिश\s*पर|सिंचाई\s*नहीं|rain-?fed/iu.test(s)) f.pump = "rainfed";

  const litres = numberBefore(s, "लीटर|litres?|liters?");
  if (litres !== null) f.dieselLitres = litres;
  const units = numberBefore(s, "यूनिट|units?|kwh");
  if (units !== null) f.electricKwh = units;

  if (/ड्रिप|टपक|drip/iu.test(s)) f.irrigation = "drip";
  else if (/स्प्रिंकलर|फव्वारा|sprinkler/iu.test(s)) f.irrigation = "sprinkler";
  else if (/खुली|फ्लड|flood|नाली/iu.test(s)) f.irrigation = "flood";

  if (/(पराली|नरवाई|stubble|residue)[^.।]*(नहीं|नही|not|don't|dont)/iu.test(s)) f.burnsResidue = false;
  else if (/(पराली|नरवाई|stubble|residue)[^.।]*(जला|burn)/iu.test(s)) f.burnsResidue = true;

  const n = Object.keys(f).length;
  const heard = lang === "hi" ? `${n} जानकारी भरी गई। कृपया जांच लें।` : `Filled ${n} fields. Please check them.`;
  return { fields: f, heard };
}
