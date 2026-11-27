import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { computeFootprint, candidateActions, combinedSavings } from "../src/lib/carbon.js";
import { DISTRICTS, CROPS } from "../src/lib/mp.js";
import { getForecast } from "./weather.js";
import { getAdvice, hasAiKey } from "./advisor.js";
import { samplePrices } from "./market.js";
import { parseVoice } from "./voice.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set("trust proxy", true); // behind Netlify and Railway proxies
app.use(express.json({ limit: "20kb" }));

// Simple per-person limit so a public link cannot run up the AI bill.
// Netlify passes the real visitor IP in x-nf-client-connection-ip.
const LIMIT = Number(process.env.RATE_LIMIT_PER_MIN) || 10;
const hits = new Map(); // key -> { start, count }
function rateLimit(req, res, next) {
  const key = req.get("x-nf-client-connection-ip") || req.ip || "unknown";
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.start > 60_000) hits.set(key, { start: now, count: 1 });
  else if (++h.count > LIMIT) {
    res.set("Retry-After", String(Math.ceil((h.start + 60_000 - now) / 1000)));
    return res.status(429).json({ error: "too many requests" });
  }
  if (hits.size > 10_000) for (const [k, v] of hits) if (now - v.start > 60_000) hits.delete(k);
  next();
}
app.use(["/api/advise", "/api/voice"], rateLimit);

const num = (max) => z.coerce.number().min(0).max(max);
const AdviseRequest = z.object({
  lang: z.enum(["hi", "en"]).default("hi"),
  districtId: z.enum(DISTRICTS.map((d) => d.id)),
  cropId: z.enum(Object.keys(CROPS)),
  farm: z.object({
    acres: num(500),
    ureaKgPerAcre: num(1000),
    dapKgPerAcre: num(1000),
    pump: z.enum(["diesel", "electric", "solar", "rainfed"]),
    dieselLitres: num(100000).default(0),
    electricKwh: num(1000000).default(0),
    irrigation: z.enum(["flood", "sprinkler", "drip"]),
    burnsResidue: z.boolean(),
  }),
});

app.get("/api/health", (_req, res) => res.json({ ok: true, ai: hasAiKey() }));

app.post("/api/advise", async (req, res) => {
  const parsed = AdviseRequest.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid input", issues: parsed.error.issues });
  const { lang, districtId, cropId, farm } = parsed.data;

  const district = DISTRICTS.find((d) => d.id === districtId);
  const crop = CROPS[cropId];
  // Numbers are always computed here on the server, never taken from the client or the AI.
  const weather = await getForecast(district.lat, district.lon);
  const farmWithCrop = { ...farm, cropId, districtId };
  const footprint = computeFootprint(farm);
  const actions = candidateActions(farmWithCrop);
  const market = samplePrices(cropId, district);
  const savingsAll = combinedSavings(farmWithCrop, actions.map((a) => a.id));
  const advice = await getAdvice({ farm, crop, district, footprint, actions, combinedAll: savingsAll, weather, market, lang });
  // Headline: what the recommended actions save together, from one combined re-run.
  const savings = combinedSavings(farmWithCrop, advice.actions.map((a) => a.id));

  res.json({ footprint, actions, savings, savingsAll, weather, market, advice });
});

const VoiceRequest = z.object({ text: z.string().trim().min(1).max(1000), lang: z.enum(["hi", "en"]).default("hi") });
app.post("/api/voice", async (req, res) => {
  const parsed = VoiceRequest.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid input" });
  res.json(await parseVoice(parsed.data.text, parsed.data.lang));
});

// In production, serve the built front end.
const dist = path.join(here, "..", "dist");
app.use(express.static(dist));
app.get("/{*splat}", (_req, res, next) => res.sendFile(path.join(dist, "index.html"), (err) => err && next()));

const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`Kisan Saarthi API on http://localhost:${port} (AI ${hasAiKey() ? "on" : "off: demo mode"})`));
