# Kisan Saarthi MP: what the demo video shows

> Prepared with Claude on 27 Nov 2026. Video file: `Kisan_Saarthi_MP_demo.mp4` (1 min 56 s, 1080p). The video is shared by link on Google Drive (https://drive.google.com/file/d/1kGmQALUqRBcpifUvd_oAY50kUlp9ODiQ/view?usp=sharing), not stored in the repo.

## In one paragraph

The video shows the live prototype at fieldbuild.netlify.app being used for an example Madhya Pradesh farm: 5 acres of wheat in Vidisha, using urea and DAP, a diesel pump and flood irrigation, and burning stubble after harvest. The farm's details go in as one Hindi sentence. The app fills in the form, calculates the farm's emissions, and shows what the suggested steps would save in CO₂e, rupees and water. The AI advisor then explains each step in simple Hindi. The app appears on the left of the screen, and English headings and captions on the right explain each step for the judges.

## Scene by scene

| Time | Scene | What you see | What it shows the judges |
|---|---|---|---|
| 0:00 | Title card | "Kisan Saarthi MP", the problem: over 25,000 wheat stubble fires in MP in April 2026 | Why this matters in Madhya Pradesh |
| 0:13 | The app opens | Hindi home screen; scrolls to the "बोलकर फॉर्म भरें" (fill the form by speaking) box | Hindi-first design |
| 0:18 | 1. Speak one sentence | A Hindi sentence goes into the voice box (see below). The AI fills in district, crop, acres, urea, DAP, diesel, irrigation and burning, and highlights each filled field in green | Voice input works in Hindi; the farmer can check every field |
| 0:31 | 2. Get advice | One tap on "सलाह पाएं" (get advice) | One step from details to advice |
| 0:33 | 3. What the farmer saves | Green savings card: **950 kg CO₂e less (32%)**, **₹18,000 saved**, **21.3 lakh litres of water saved** per season. Below it: all options together, 1,295 kg (44%) | Clear numbers in kg, rupees and litres; counted together, so no double counting |
| 0:45 | 4. Emissions by source | 2,938 kg CO₂e a season (588 per acre); each source with its number on the same line: fertiliser N₂O 1,621 kg (55%), irrigation pump 536 (18%), stubble burning 414 (14%), CO₂ from urea 367 (13%) | The calculation behind the advice, from IPCC and CEA factors |
| 0:53 | 5. Solar pump, sized by the sun | Solar pump card (पीएम-कुसुम / PM-KUSUM): 462 kg CO₂e and ₹15,498 diesel saved on its own. The yellow box shows the NASA calculation: about 200 pump hours a season at about 1 litre of diesel an hour, 5 irrigations, each spread over up to 7 days, so the sun runs about 86% of the pumping. This week's Open-Meteo sunshine is shown below the box, for timing only | Decentralised renewable energy, sized with real sunshine data, with every assumption on screen |
| 1:08 | 6. Advice in simple Hindi | The "AI सलाह" (AI advice) label, the advice summary, a weather tip, and each step with how-to points, timing and scheme; the "सुनें" (listen) button | The AI explains in the farmer's language and is timed to the weather |
| 1:22 | 7. Listen in Hindi | A tap on "सुनें" (listen); the button turns to "रोकें" (stop) with an orange ring while the AI's advice for this farm is read aloud in Hindi for about 14 seconds | The advice is personal and spoken in the farmer's language, for farmers who prefer listening to reading |
| 1:40 | 8. Prices and weather | Official MSP (न्यूनतम समर्थन मूल्य) beside sample mandi prices (labelled as samples); 7-day forecast from Open-Meteo | Market and weather context; honest labelling of sample data |
| 1:46 | Closing card | Next step: pilot with a Krishi Vigyan Kendra and an FPO in the Indore–Ujjain belt; fieldbuild.netlify.app; Vipers Team | What happens after the hackathon |

## The Hindi on screen, in English

- **The sentence typed into the voice box:** "विदिशा में पांच एकड़ गेहूं है, प्रति एकड़ सौ किलो यूरिया और पचास किलो डीएपी, डीज़ल पंप में दो सौ लीटर डीज़ल लगता है, खेत में पानी भरकर सिंचाई करता हूं और पराली जलाता हूं।"
  In English: "I have five acres of wheat in Vidisha, 100 kg urea and 50 kg DAP per acre, the diesel pump uses 200 litres of diesel, I flood-irrigate the field and I burn the stubble."
- **What the app heard (the green tick line):** the same details back as a short summary, so the farmer can confirm them.
- **The AI's summary (start of the advice card):** this farm's biggest emission source is fertiliser (urea and DAP), a little over half; then diesel-pump irrigation and stubble burning. The most useful change is a solar pump in place of the diesel pump, which cuts this crop's diesel cost a lot.
- **The weather tip:** no rain in the next 7 days, so if you apply urea, do it with a light irrigation, and don't let water stand in the field afterwards.
- **The Hindi read-aloud (Listen scene):** "Farmer brother, most of your farm's emissions come from fertiliser. To replace the diesel pump with a solar pump, ask the agriculture office about PM-KUSUM. Don't burn stubble; hire the machine from a Custom Hiring Centre. A sprinkler will save water."

## How the video was made

- **Real app, real AI.** It was recorded automatically from the live site on 28 Nov 2026, with the Claude AI switched on. Nothing is mocked up. The wait for the AI's answer (about 13 seconds on the live site) is cut short in the video.
- **The sentence was typed, not spoken.** The recording ran in a browser without a microphone, so the Hindi sentence was typed into the same box the microphone fills. On a phone, the farmer taps the mic and speaks.
- **The narration is a computer voice.** It's "Aman", the Indian English voice built into macOS. It isn't a team member speaking.
- **The Hindi read-aloud** is the app's own spoken-advice text for this farm, captured from the live site and read by the Mac's Hindi voice ("Lekha"). In the app, the browser reads the same text with the phone's or computer's Hindi voice, so the voice may sound slightly different on each device.
- **Captions** are part of the picture, so the video can be followed without sound.
- **Scheme names in Hindi** are written in Devanagari with the English short form, for example पीएम-कुसुम (PM-KUSUM), पीएमकेएसवाई (PMKSY), न्यूनतम समर्थन मूल्य (MSP).
- **Hack2skill allows AI tools,** so an AI-made recording and a computer voice are within the rules.

## Why the numbers are the same everywhere

- The **code** calculates every number and also **chooses the suggested steps**: the top 3 by carbon saved, always including water conservation when it applies. The **AI** only explains those steps.
- So for this farm the headline is always **950 kg CO₂e (32%), ₹18,000 and 21.3 lakh litres**, in the video, in the deck and when a judge opens fieldbuild.netlify.app/?demo (which opens this Vidisha farm).
- The grey line under the headline, "all options together" (1,295 kg, 44%, ₹18,592), adds the fourth step (soil test). Each card's own figure, for example solar 462 kg, is that step on its own.
- The rupees are diesel at about ₹90 a litre and fertiliser at government prices. Equipment cost is not included.

## Questions judges might ask

- **Is the advice really AI?** Yes. The card shows the "AI सलाह" label. If the AI is unavailable or slow (over 22 s), the app says "demo mode" and uses fixed template text. The numbers are the same in both.
- **Can the AI make up numbers or pick the steps?** No. The code calculates every figure from published factors and chooses the steps; the AI only writes the explanation for those steps.
- **Why are mandi prices "samples"?** Live Agmarknet prices are planned. The prototype labels its sample prices clearly. MSP is official.
- **Does the solar figure include the pump's cost?** No. It's the diesel saved only, and the screen says so.

## Uploading

The video is on Google Drive, shared with "anyone with the link": https://drive.google.com/file/d/1kGmQALUqRBcpifUvd_oAY50kUlp9ODiQ/view?usp=sharing. The same link is on slide 15 of the deck ("GitHub and demo video") and goes in the Hack2skill form's "Demo video link" box.
