import { useState } from "react";
export default function SmallExhibit({ id }: { id: string }) {
  const [step, setStep] = useState(0);
  if (id === "react-2048")
    return (
      <div className="mini">
        <p className="eyebrow">A single move</p>
        <div
          className="tiles"
          aria-live="polite"
          aria-label={step ? "4, 4, empty, empty" : "2, 2, 2, 2"}
        >
          {(step ? [4, 4, null, null] : [2, 2, 2, 2]).map((n, i) => (
            <span key={i} aria-hidden="true">
              {n ?? "·"}
            </span>
          ))}
        </div>
        <button className="action" onClick={() => setStep((s) => 1 - s)}>
          {step ? "Reset tiles" : "Slide left"}{" "}
          <span aria-hidden="true">{step ? "↻" : "←"}</span>
        </button>
        <p>Each tile can merge once per move.</p>
      </div>
    );
  if (id === "chess-star")
    return (
      <div className="mini">
        <p className="eyebrow">Illustrative match · Board 01</p>
        <h4>{["Pairing", "Clock", "PGN replay"][step]}</h4>
        <p aria-live="polite">
          {
            [
              "Round one pairs White and Black at board one.",
              "The server keeps time for both players as turns change.",
              "The recorded opening can be reconstructed: 1. e4 e5 2. Nf3 Nc6.",
            ][step]
          }
        </p>
        <button className="action" onClick={() => setStep((s) => (s + 1) % 3)}>
          {["Inspect clock", "Open replay", "Return to pairing"][step]}{" "}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  if (id === "lumalink")
    return (
      <div className="mini">
        <p className="eyebrow">Two simulations</p>
        <dl>
          <dt>12,345 bytes</dt>
          <dd>Recovered in 30 of 30 trials.</dd>
          <dt>2 MB</dt>
          <dd>Symbol budget exhausted before recovery.</dd>
        </dl>
      </div>
    );
  return (
    <div className="mini">
      <p className="eyebrow">Fictional review example</p>
      <dl>
        <dt>Source sentence</dt>
        <dd>“The sample report was still pending at discharge.”</dd>
        <dt>Extracted field</dt>
        <dd>Sample report · status pending</dd>
        <dt>Review flag</dt>
        <dd>Confirm the outstanding result before finalizing the draft.</dd>
      </dl>
    </div>
  );
}
