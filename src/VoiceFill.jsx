import { useRef, useState } from "react";
import { joinResults, SILENCE_MS, MAX_LISTEN_MS } from "./lib/voice-text.js";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

// Speak (or type) farm details; the server turns the sentence into form fields.
export default function VoiceFill({ lang, t, onFields }) {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { heard, mode, count } | { error }
  const recRef = useRef(null);

  async function send(sentence) {
    const s = sentence.trim();
    if (!s) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: s, lang }),
      });
      if (res.status === 429) { setResult({ error: t.tooMany }); return; }
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      const count = Object.keys(data.fields || {}).length;
      onFields(data.fields || {});
      setResult({ heard: count ? data.heard : t.voice.nothing, mode: data.mode, count });
    } catch {
      setResult({ error: t.error });
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    if (listening) { recRef.current?.stop(); return; }
    const rec = new Recognition();
    rec.lang = lang === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = true;
    let heard = { final: "", all: "" };
    let silence;
    const maxTimer = setTimeout(() => rec.stop(), MAX_LISTEN_MS);
    const armSilence = () => { clearTimeout(silence); silence = setTimeout(() => rec.stop(), SILENCE_MS); };
    rec.onresult = (e) => {
      heard = joinResults(e.results);
      setText(heard.all);
      armSilence();
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // onend handles it
      setListening(false);
      setResult({ error: e.error === "not-allowed" ? t.voice.micBlocked : t.voice.micError });
    };
    rec.onend = () => {
      clearTimeout(silence); clearTimeout(maxTimer);
      setListening(false);
      // Use everything heard, including words still marked interim when listening stopped.
      if (heard.all) send(heard.all);
    };
    recRef.current = rec;
    setText("");
    setResult(null);
    rec.start();
    setListening(true);
  }

  return (
    <div className="voice">
      <p className="voice-title">{t.voice.title}</p>
      <p className="hint">{t.voice.example}</p>
      {Recognition && (
        <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={toggleMic} aria-pressed={listening} disabled={busy}>
          {listening ? `⏹ ${t.voice.stop}` : `🎤 ${t.voice.speak}`}
        </button>
      )}
      <div className="voice-row">
        <label className="voice-text">
          <span className={Recognition ? "sr-only" : ""}>{Recognition ? t.voice.orType : t.voice.typeOnly}</span>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.voice.placeholder} />
        </label>
        <button type="button" className="fill" onClick={() => send(text)} disabled={busy || !text.trim()}>
          {busy ? t.voice.filling : t.voice.fill}
        </button>
      </div>
      <div aria-live="polite">
        {listening && <p className="hint">{t.voice.listening}</p>}
        {result?.error && <p className="error">{result.error}</p>}
        {result?.heard && (
          <p className={`voice-heard ${result.count ? "" : "none"}`}>
            {result.count ? "✅" : "ⓘ"} {result.heard}
            {result.mode === "demo" && result.count > 0 && <span className="hint"> ({t.voice.demo})</span>}
          </p>
        )}
      </div>
    </div>
  );
}
