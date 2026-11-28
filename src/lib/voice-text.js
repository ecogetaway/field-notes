// People pause while describing their farm: keep listening until 3 s of silence,
// a tap on Stop, or 45 s at most (field-tested 28 Nov: one-shot mode stopped after two words).
export const SILENCE_MS = 3000;
export const MAX_LISTEN_MS = 45000;

/** Join recognition results into final + interim text, rebuilt from scratch each time. */
export function joinResults(results) {
  let final = "", interim = "";
  for (const r of results) (r.isFinal ? (final += r[0].transcript + " ") : (interim += r[0].transcript + " "));
  return { final: final.trim(), all: (final + interim).replace(/\s+/g, " ").trim() };
}
