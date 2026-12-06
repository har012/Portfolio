import { useState } from "react";
import data from "../data/exhibits.json";
export default function Sentinel() {
  const [selected, setSelected] = useState(1),
    [revealed, setRevealed] = useState(false);
  const batch = data.batches[selected],
    labels = ["0–⅙", "⅙–⅓", "⅓–½", "½–⅔", "⅔–⅚", "⅚–1"];
  return (
    <div className="exhibit">
      <div className="figure-info">
        <span>FIG. 04 / MODEL SCORES</span>
        <span>Illustrative batch · 30 records</span>
      </div>
      <label className="batch">
        Operating conditions{" "}
        <select
          value={selected}
          onChange={(e) => {
            setSelected(Number(e.target.value));
            setRevealed(false);
          }}
        >
          {data.batches.map((b, i) => (
            <option value={i} key={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <svg
        viewBox="0 0 460 180"
        className="histogram"
        role="img"
        aria-label="Reference and selected batch counts on a common scale, zero to twelve records per bin."
      >
        <g fill="none" stroke="var(--home-line, #bdbeb3)">
          {[0, 6, 12].map((n) => (
            <path key={n} d={"M32 " + (138 - n * 9) + " H446"} />
          ))}
        </g>
        {[0, 6, 12].map((n) => (
          <text key={n} x="7" y={142 - n * 9}>
            {n}
          </text>
        ))}
        {batch.reference.map((v, i) => (
          <g key={i}>
            <rect
              x={46 + i * 66}
              y={138 - 9 * v}
              width="18"
              height={9 * v}
              fill="#adb2a6"
            />
            <rect
              x={65 + i * 66}
              y={138 - 9 * batch.selected[i]}
              width="18"
              height={9 * batch.selected[i]}
              fill="var(--berry)"
            />
            <text x={64 + i * 66} y="158" textAnchor="middle">
              {labels[i]}
            </text>
          </g>
        ))}
        <text x="230" y="176" textAnchor="middle">
          Predicted failure probability
        </text>
      </svg>
      <div className="legend">
        <span>Reference</span>
        <span>Selected batch</span>
      </div>
      <p className="prediction">
        Model prediction <strong>{batch.predicted} high-risk records</strong>
      </p>
      <button
        type="button"
        className="action"
        aria-expanded={revealed}
        onClick={() => setRevealed((v) => !v)}
      >
        {revealed ? "Hide outcomes" : "Reveal outcomes"}{" "}
        <span aria-hidden="true">{revealed ? "−" : "+"}</span>
      </button>
      <div aria-live="polite">
        {revealed && (
          <p className="outcome">
            <b aria-hidden="true">◆</b> Illustrative outcomes arrived.{" "}
            <strong>{batch.observed} observed failures</strong> in this batch.
          </p>
        )}
      </div>
      <details className="values">
        <summary>Read chart values</summary>
        <p>
          Counts by increasing risk bin, on the same six intervals. Reference:{" "}
          {batch.reference.join(", ")}. Selected: {batch.selected.join(", ")}.
        </p>
      </details>
    </div>
  );
}
