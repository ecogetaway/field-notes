import { test } from "node:test";
import assert from "node:assert/strict";
import { keywordParse } from "../server/voice.js";

test("Hindi sentence with digits, total bags", () => {
  const { fields } = keywordParse("मैं विदिशा से हूं, 5 एकड़ में गेहूं है, 10 बोरी यूरिया और 5 बोरी डीएपी डालता हूं, डीज़ल पंप से 200 लीटर, पराली जलाते हैं");
  assert.equal(fields.districtId, "vidisha");
  assert.equal(fields.cropId, "wheat");
  assert.equal(fields.acres, 5);
  assert.equal(fields.ureaKgPerAcre, 90);   // 10 bags x 45 kg / 5 acres
  assert.equal(fields.dapKgPerAcre, 50);    // 5 x 50 / 5
  assert.equal(fields.pump, "diesel");
  assert.equal(fields.dieselLitres, 200);
  assert.equal(fields.burnsResidue, true);
});

test("Hindi number words, per acre, word order variations", () => {
  const { fields } = keywordParse("उज्जैन, तीन एकड़ सोयाबीन, एक एकड़ में यूरिया दो बोरी, बिजली की मोटर, स्प्रिंकलर से सिंचाई, पराली नहीं जलाते");
  assert.equal(fields.districtId, "ujjain");
  assert.equal(fields.cropId, "soybean");
  assert.equal(fields.acres, 3);
  assert.equal(fields.ureaKgPerAcre, 90);   // per acre: 2 x 45
  assert.equal(fields.pump, "electric");
  assert.equal(fields.irrigation, "sprinkler");
  assert.equal(fields.burnsResidue, false);
});

test("'do sau litre' becomes 200", () => {
  const { fields } = keywordParse("डीज़ल पंप में दो सौ लीटर लगता है");
  assert.equal(fields.dieselLitres, 200);
});

test("English sentence", () => {
  const { fields } = keywordParse("Indore, 4 acres of chana, solar pump, drip irrigation", "en");
  assert.deepEqual(fields, { districtId: "indore", cropId: "chana", acres: 4, pump: "solar", irrigation: "drip" });
});

test("nothing recognised gives empty fields", () => {
  const { fields } = keywordParse("नमस्ते");
  assert.deepEqual(fields, {});
});

import { joinResults, SILENCE_MS } from "../src/lib/voice-text.js";

test("mic: results are rebuilt each time, so pauses do not repeat or drop words (review: field test 28 Nov)", () => {
  const r = (t, isFinal) => Object.assign([{ transcript: t }], { isFinal });
  // Continuous mode returns ALL results so far on every event.
  const ev1 = [r("विदिशा में", true)];
  const ev2 = [r("विदिशा में", true), r("पांच एकड़ गेहूं", false)];
  const ev3 = [r("विदिशा में", true), r("पांच एकड़ गेहूं है", true), r("दो बोरी यूरिया", false)];
  assert.equal(joinResults(ev1).all, "विदिशा में");
  assert.equal(joinResults(ev2).all, "विदिशा में पांच एकड़ गेहूं");
  assert.equal(joinResults(ev3).all, "विदिशा में पांच एकड़ गेहूं है दो बोरी यूरिया");
  assert.equal(joinResults(ev3).final, "विदिशा में पांच एकड़ गेहूं है");
  assert.ok(SILENCE_MS >= 2500, "waits through a natural pause");
});
