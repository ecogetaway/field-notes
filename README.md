# Kisan Saarthi MP

A farm carbon and cost advisor for smallholder farmers in Madhya Pradesh, in Hindi and English.

Built for **Build 2036**, the official hackathon of the 11th TiE Global Summit 2026, **Frontier 02: Climate & Clean Energy**. The idea comes from our brainstorming sessions and our work experience in agriculture, sustainability and Indian-language technology. It is built around one user, the farmer, and uses published emission factors for every number.

## What it does

1. The farmer **speaks in Hindi** (or English), or types, for example "विदिशा, पांच एकड़ गेहूं, दस बोरी यूरिया, डीज़ल पंप, पराली जलाते हैं". Claude fills in the form (district, crop, acres, urea and DAP per acre, pump, irrigation, residue burning), converting bags to kg per acre. The farmer checks the highlighted fields.
2. **Code** calculates the season's greenhouse gas emissions by source, using published factors (IPCC 2006 and 2019, IPCC AR6, CEA). See [`src/lib/factors.js`](src/lib/factors.js).
3. **Code** prices each possible action (soil test and split urea, stop residue burning, solar pump, sprinkler or drip) by re-running the calculator with changed inputs.
4. The **code** picks the steps (the top 3 by carbon saved, always including water conservation when it applies), and **Claude** (Anthropic API) explains them in simple Hindi or English, timed to the live 7-day forecast (Open-Meteo). It is told to use only the numbers it is given.
5. The farmer sees the **official MSP** next to **sample mandi prices** for their district (clearly labelled as sample data in this prototype; live Agmarknet prices are the next step).
6. The farmer can **listen** to the advice (browser text-to-speech, Hindi or English).

Without an API key the app still runs in a clearly labelled **demo mode**, with advice from a fixed template.

## Run it

Needs Node.js 22 or later.

```bash
npm install
```

```bash
cp .env.example .env
```

Put your Anthropic API key in `.env` (optional; without it you get demo mode).

```bash
npm run build && npm start
```

Open http://localhost:8787.

For development with hot reload, run `npm run dev` and open http://localhost:5173.

```bash
npm test
```

The 38 tests check the carbon maths against hand calculations, the Hindi voice parsing, how the mic joins a sentence spoken with pauses, the steps the code chooses, that the chart and the headline use the same farm details, and the exact figures and labels on the results screen.

## How the numbers stay honest

- All carbon and rupee figures come from [`src/lib/carbon.js`](src/lib/carbon.js), never from the AI.
- Every factor in [`src/lib/factors.js`](src/lib/factors.js) names its source. Our own estimates are marked `assumption: true` and shown to the farmer as assumptions.
- The server recalculates everything; it does not trust numbers sent from the browser.
- The code chooses the steps, so the headline is the same every time; the AI's text is matched to those steps, and any step it misses gets template text.

## Project layout

```
server/index.js      API: validates input, runs the calculator, gets weather and advice
server/advisor.js    Claude call (structured output) and demo-mode template
server/weather.js    Open-Meteo 7-day forecast, cached 30 minutes
server/voice.js      Spoken sentence -> form fields (Claude; keyword parser in demo mode)
src/VoiceFill.jsx    Mic button (browser speech recognition, hi-IN) and typed fallback
server/market.js     Official MSP + sample mandi prices (labelled; live Agmarknet planned)
src/lib/factors.js   Emission factors and prices, with sources
src/lib/carbon.js    Carbon calculator and action pricing
src/lib/mp.js        MP districts and crop defaults
src/App.jsx          Farmer screen (Hindi/English, mobile-first, accessible)
test/                Tests: calculator, voice parsing, steps, results screen
submission/          Build 2036 submission documents
```

## Licence

MIT

## Credits and licences

| Component | Used for | Licence |
|---|---|---|
| [NASA POWER](https://power.larc.nasa.gov/) | Long-term monthly sunshine for solar pump coverage (`src/lib/solar-climatology.js`) | NASA open data (attribution requested) |
| [Open-Meteo](https://open-meteo.com/) | 7-day weather, sunshine and solar radiation | Data: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (attribution shown in the app); free API for non-commercial use |
| [Anthropic API](https://www.anthropic.com/) and [@anthropic-ai/sdk](https://github.com/anthropics/anthropic-sdk-typescript) | AI advice and voice-to-form | API: Anthropic commercial terms; SDK: MIT |
| [React](https://react.dev/) | User interface | MIT |
| [Vite](https://vite.dev/) | Front-end build | MIT |
| [Express](https://expressjs.com/) | API server | MIT |
| [Zod](https://zod.dev/) | Input validation | MIT |
| IPCC 2006 Guidelines, 2019 Refinement and AR6; CEA CO2 Baseline Database; Govt. of India MSP notices | Emission factors and prices | Public reference data, cited in `src/lib/factors.js` and `server/market.js` |

Mandi prices in this prototype are sample data and are labelled as such in the app.
