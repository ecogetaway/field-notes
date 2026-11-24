// Madhya Pradesh districts (approximate district HQ coordinates) and crop defaults.

export const DISTRICTS = [
  { id: "indore", en: "Indore", hi: "इंदौर", lat: 22.72, lon: 75.86 },
  { id: "ujjain", en: "Ujjain", hi: "उज्जैन", lat: 23.18, lon: 75.78 },
  { id: "dewas", en: "Dewas", hi: "देवास", lat: 22.97, lon: 76.05 },
  { id: "dhar", en: "Dhar", hi: "धार", lat: 22.6, lon: 75.3 },
  { id: "shajapur", en: "Shajapur", hi: "शाजापुर", lat: 23.43, lon: 76.27 },
  { id: "ratlam", en: "Ratlam", hi: "रतलाम", lat: 23.33, lon: 75.04 },
  { id: "mandsaur", en: "Mandsaur", hi: "मंदसौर", lat: 24.07, lon: 75.07 },
  { id: "bhopal", en: "Bhopal", hi: "भोपाल", lat: 23.26, lon: 77.41 },
  { id: "sehore", en: "Sehore", hi: "सीहोर", lat: 23.2, lon: 77.08 },
  { id: "vidisha", en: "Vidisha", hi: "विदिशा", lat: 23.52, lon: 77.81 },
  { id: "raisen", en: "Raisen", hi: "रायसेन", lat: 23.33, lon: 77.78 },
  { id: "narmadapuram", en: "Narmadapuram", hi: "नर्मदापुरम", lat: 22.75, lon: 77.72 },
  { id: "sagar", en: "Sagar", hi: "सागर", lat: 23.84, lon: 78.74 },
  { id: "jabalpur", en: "Jabalpur", hi: "जबलपुर", lat: 23.18, lon: 79.95 },
  { id: "gwalior", en: "Gwalior", hi: "ग्वालियर", lat: 26.22, lon: 78.18 },
];

// Typical inputs, used only to pre-fill the form. The farmer should change them.
export const CROPS = {
  wheat: { en: "Wheat", hi: "गेहूं", season: "rabi", ureaKgPerAcre: 100, dapKgPerAcre: 50, burnCommon: true },
  chana: { en: "Gram (chana)", hi: "चना", season: "rabi", ureaKgPerAcre: 10, dapKgPerAcre: 40, burnCommon: false },
  soybean: { en: "Soybean", hi: "सोयाबीन", season: "kharif", ureaKgPerAcre: 10, dapKgPerAcre: 50, burnCommon: false },
  maize: { en: "Maize", hi: "मक्का", season: "kharif", ureaKgPerAcre: 90, dapKgPerAcre: 50, burnCommon: false },
};
