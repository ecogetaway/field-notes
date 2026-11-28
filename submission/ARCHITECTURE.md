# Kisan Saarthi MP: Architecture

> DRAFT, prepared with Claude on 23 Nov 2026. Check the Hack2skill rules on AI-written text and rewrite in your own words if needed.

## One-line summary

Code calculates the farm's emissions and the value of each action from published factors, and chooses the steps; Claude explains those steps in Hindi or English, timed to the live weather forecast.

## Diagram

```mermaid
flowchart LR
    F[Farmer on phone<br/>Hindi / English] -->|speaks or types| UI[Web app<br/>React, mobile-first]
    UI -->|POST /api/voice| VOICE[Claude: sentence to form fields]
    VOICE --> UI
    UI -->|POST /api/advise| API[Node.js API<br/>input validation]
    API --> CALC[Carbon calculator<br/>IPCC + CEA factors]
    CALC --> ACT[Action pricing<br/>re-run with changed inputs]
    API --> WX[Open-Meteo<br/>7-day forecast]
    SUN[NASA POWER<br/>long-term sunshine] --> ACT
    ACT --> PICK[Code chooses 3 steps<br/>always incl. water saving]
    PICK --> AI[Claude Sonnet 5.5<br/>structured output]
    WX --> AI
    CALC --> AI
    AI -->|Hindi text for the code's steps| CHECK[Match text to the chosen steps]
    CHECK --> UI
    CALC -->|all numbers| UI
    UI -->|Listen| TTS[Browser speech<br/>hi-IN / en-IN]
```

## The parts

| Part | What it does | Why it is built this way |
|---|---|---|
| Web app (`src/App.jsx`) | One screen: farm form, results, advice, weather. Hindi first, English toggle. Large tap targets, labelled fields, screen-reader friendly. | Farmers use phones; many prefer Hindi; some prefer listening. |
| Voice fill (`src/VoiceFill.jsx`, `server/voice.js`) | The farmer speaks in Hindi; the browser turns speech into text (hi-IN); Claude extracts the form fields (bags to kg per acre, Hindi number words, district and crop names). A typed box works where speech is not supported. | Typing numbers into a form is the hardest part for many farmers; speaking one sentence is natural. Fields are highlighted so the farmer can check them. |
| API (`server/index.js`) | Validates every input with a schema and recalculates everything on the server. | Never trust numbers sent from the browser. |
| Carbon calculator (`src/lib/carbon.js`) | Season emissions from fertiliser nitrogen (direct and indirect N₂O), urea CO₂, irrigation diesel or electricity, and residue burning (CH₄ and N₂O). | Transparent, testable maths; each factor cites its source (`src/lib/factors.js`). |
| Action pricing | Re-runs the calculator with one change at a time (20% less urea, no burning, solar pump, sprinkler) to get kg CO₂e and rupees saved, plus litres of water saved for sprinkler or drip. Actions are tagged with the Frontier 02 themes they serve (decentralised renewable energy, water conservation). | The savings come from the same maths as the footprint, not from guesses. |
| Mandi prices (`server/market.js`) | Official MSP (CCEA 2026 announcements) next to sample mandi prices and a 7-day trend, labelled as sample data. | Shows the planned market feature now; live Agmarknet (data.gov.in) data replaces the sample next. No AWS or Lambda. |
| Weather (`server/weather.js`) | Open-Meteo 7-day forecast for the district, cached 30 minutes. Free, no key. | Timing matters: urea applied just before heavy rain is washed away. |
| AI advisor (`server/advisor.js`) | The code chooses the steps (top 3 by carbon saved, always including water conservation when it applies). Claude gets the numbers, those steps and the forecast, and returns structured JSON: a summary, steps and timing for each chosen action, a weather note, and a short spoken script. | AI does what code cannot: explain in natural Hindi, adapted to crop, season and weather. It is told never to invent numbers. Because the code picks the steps, the headline is the same every time. |
| Demo mode | If the AI fails, is slow (over 22 s) or has no key, a fixed template explains the same steps, clearly labelled "demo mode". | The app never breaks in front of a farmer or a judge. |

## Why AI is needed (and where it is not)

- **Not for the maths.** Emissions and savings must be exact and checkable, so code does them. (In our experience, numbers written by AI can be wrong, so we never let it produce them.)
- **Not for choosing the steps.** The code picks them (top 3 by carbon saved, always including water conservation when it applies), so the headline is the same every time and can be checked.
- **For language and timing.** Explaining the chosen steps for *this* farm this week the way a Krishi Vigyan Kendra officer would, in simple Hindi, with timing from the forecast and the scheme to use.

## Tech

React 19 + Vite, Node.js + Express 5, Zod validation, Anthropic SDK (Claude Sonnet 5.5, structured outputs, server-side fallback on refusal, prompt caching), Open-Meteo, NASA POWER solar climatology, browser Web Speech API. Tests: Node test runner.

## Planned next (not in this prototype)

- WhatsApp or IVR access for basic phones
- Soil Health Card upload to set fertiliser doses automatically
- More crops and all MP districts; Malwi and Bundeli phrasing
- FPO view that adds up members' savings
