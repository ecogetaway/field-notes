# Kisan Saarthi MP: Impact Case

> DRAFT, prepared with Claude on 23 Nov 2026. Check the Hack2skill rules on AI-written text and rewrite in your own words if needed.

## The problem

Madhya Pradesh farmers face rising input costs and a farm-emissions problem that is mostly invisible to them:

- **Stubble burning:** Madhya Pradesh recorded **25,144 wheat stubble burning incidents between 1 and 23 April 2026**, the highest of any state (CREAMS satellite data, reported by [Outlook Business](https://www.outlookbusiness.com/economy-and-policy/mp-records-highest-number-of-stubble-burning-incidents-in-first-3-weeks-of-april)). Vidisha and Ujjain were among the worst-hit districts ([Dainik Jagran MP-CG](https://english.dainikjagranmpcg.com/states/madhya-pradesh/mp-leads-india-in-wheat-stubble-burning-incidents-report/article-17314)).
- **Fertiliser nitrogen:** in our worked example below it is over half the footprint (IPCC default factors, with nitrogen leaching counted because the field is irrigated).
- **Diesel irrigation pumps** cost farmers money every season and emit CO₂.

Farmers get scattered advice, rarely in their language, and almost never with the numbers for their own field.

## How it fits Frontier 02 (Climate & Clean Energy)

| The brief asks for | Kisan Saarthi MP |
|---|---|
| Decarbonization | Measures each farm's emissions by source and prices every action in kg CO₂e saved |
| Decentralized renewable energy | Solar pumps (PM-KUSUM) replace diesel on the farm itself |
| Water conservation | Sprinkler or drip (PMKSY), with litres of water saved per season |
| Climate-resilient systems | Advice timed to the 7-day forecast; ending stubble burning protects soil and air |
| CleanTech | AI advisor in Hindi with voice input, built for smallholders |

## Who it helps

- **Primary:** smallholder wheat, soybean, chana and maize farmers in Madhya Pradesh, starting with Malwa (Indore, Ujjain, Dewas) and the Vidisha–Raisen belt.
- **Secondary:** Krishi Vigyan Kendra staff and FPO coordinators, who can use it with farmers during field visits.

## Why we start in Madhya Pradesh

1. **The biggest stubble-fire problem:** MP had the most wheat stubble fires in India from 1 to 23 April 2026 (25,144), with Vidisha and Ujjain among the worst-hit districts.
2. **Local numbers that can be checked:** the prototype uses data for 15 MP districts: NASA sunshine, MP crop calendars, irrigation counts, diesel prices and schemes as farmers in MP use them.
3. **Hindi-speaking farmers:** Hindi-first voice input and advice match how farmers in MP talk and listen.
4. **A pilot we can run:** one KVK and one FPO in the Indore–Ujjain belt, where the TiE Global Summit 2026 is held.

**How it scales:** now 15 MP districts and 4 crops; next all MP districts and more crops; then the Hindi belt (Rajasthan, Uttar Pradesh, Bihar); later other states and languages. Only the local data changes (district sunshine, crop calendar, prices, language). The carbon calculator and the AI advisor stay the same.

## What changes for one farmer (worked example)

A 5-acre wheat farm in Vidisha using 100 kg urea and 50 kg DAP per acre, a diesel pump (200 litres per season), flood irrigation, and burning stubble. All numbers are calculated by the app:

| | kg CO₂e per season |
|---|---|
| N₂O from fertiliser | 1,621 (55%) |
| Irrigation diesel | 536 (18%) |
| Residue burning | 414 (14%) |
| CO₂ from urea | 367 (13%) |
| **Total** | **2,938** (588 per acre) |

| Action | kg CO₂e saved | Rupees saved per season |
|---|---|---|
| Solar pump (PM-KUSUM): decentralised renewable energy | 462 | ₹15,498 diesel (pump cost not included). Seasonal sun (NASA) covers about 86% of the pumping |
| Stop burning stubble | 414 | Not counted (gains are cleaner air and soil nutrients) |
| Soil test + split urea (20% less) | 345 | ₹592 |
| Sprinkler or drip instead of flood: water conservation | 161 | ₹5,400 diesel, plus **21.3 lakh litres of water** saved |

The app's suggested steps for this farm (solar pump, no burning, sprinkler or drip) save **950 kg CO₂e (32%), ₹18,000 (all of it diesel at about ₹90 a litre) and 21.3 lakh litres of water** a season. The two low-cost actions alone (no burning, soil-test urea) cut this farm's footprint by **759 kg CO₂e a season, about 26%**. All four actions together cut **1,295 kg (44%)**, save ₹18,592 on fertiliser and fuel and 21.3 lakh litres of water. With sprinkler or drip, the shorter pumping schedule lets the sun cover all of it. The app counts the actions together in one calculation, so overlapping savings are not double counted.

## Scale (illustrative, not a forecast)

If **10,000 MP wheat farms** like the example took up just the two low-cost actions, that is about **7,600 tonnes CO₂e avoided per season**, plus fewer fires during the April harvest.

Madhya Pradesh has about 1 crore (10 million) operational farm holdings (Agriculture Census 2015-16, [Business Standard](https://www.business-standard.com/article/news-ians/operated-farm-area-declines-shows-agri-census-2015-16-118100101221_1.html)). The tool is designed so that KVKs and FPOs can reach farmers in groups, not one download at a time.

## Who pays

Free for farmers, always. Possible funding, in order:

- **FPOs and KVKs** use it in field visits; later a paid FPO view that adds up members' savings.
- **Government programmes:** the state agriculture department as an extension tool that drives PM-KUSUM, PMKSY and Soil Health Card uptake.
- **CSR and climate funds** pay for district pilots, measured in soil tests taken and fields not burnt.
- **Later, carbon finance:** FPOs pool members' no-burn and fertiliser savings for carbon-credit projects.

Running cost: the AI costs about ₹15 per farmer per season (3 advice).

## Why this is credible

- Every number comes from code using published factors (IPCC 2006 and 2019 Refinement, IPCC AR6, CEA). Our own assumptions are shown on screen as assumptions.
- The code produces every number and chooses the suggested steps; the AI only explains them.
- Advice points to schemes farmers can already use: Soil Health Card, Custom Hiring Centres, PM-KUSUM, PMKSY Per Drop More Crop.
- Hindi first: farmers can speak their details (voice input) and listen to the advice.

## Limits we state openly

- N₂O uses IPCC default factors. Leaching (24% of nitrogen) is counted where IPCC applies it: irrigated fields (except drip) and the monsoon (kharif) season. Rain-fed or drip-irrigated rabi fields get none, so the app shows them a lower fertiliser share.
- Per-acre straw, flood-irrigation water per crop, and the 20% urea and 30% water/pumping cuts are planning estimates, not field measurements.
- The grid electricity factor (0.727 kg CO₂ per kWh) is from CEA's CO₂ Baseline Database v20.0 (FY 2023-24). A newer version with 2024-25 data exists; we will update to it. It does not affect the worked example, which uses a diesel pump.
- Solar pump savings exclude the pump's cost and subsidy. Solar coverage uses NASA POWER long-term sunshine for the crop's irrigation months, about 1 litre of diesel per pump hour, the usual irrigation count, and each irrigation spread over up to 7 days (all labelled assumptions).
- The prototype covers 4 crops and 15 districts.

## Next 12 months (if we are selected)

1. Pilot with one KVK and one FPO in the Indore–Ujjain area during the 2027 rabi season.
2. Add WhatsApp and phone-call (IVR) access for farmers without smartphones, and live Agmarknet mandi prices.
3. Measure real adoption: farmers who got a soil test, and fields not burnt.
4. Extend to all MP districts, then to other Hindi-belt states (Rajasthan, Uttar Pradesh, Bihar).
