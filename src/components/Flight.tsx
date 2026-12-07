import { useEffect, useRef, useState } from "react";
import { ridgeHeight } from "../lib/ridge";
import exhibit from "../data/exhibits.json";
import GroundStation from "./GroundStation";
const coordinates: number[][] = exhibit.track;
const end = (coordinates.length - 1) * 10;
// Register the foreground paper cut to the first two positions of the track.
const [start, next] = coordinates;
const ridgeAt = (x: number) => ridgeHeight((x - start[0]) / 570, 2);
const verticalScale = (next[1] - start[1]) / (ridgeAt(next[0]) - ridgeAt(start[0]));
const contour = Array.from({ length: 58 }, (_, i) => {
  const x = i * 10;
  const y = start[1] + verticalScale * (ridgeAt(x) - ridgeAt(start[0]));
  return x + "," + y.toFixed(1);
}).join(" ");

function position(t: number) {
  const i = Math.min(Math.floor(t / 10), coordinates.length - 2),
    f = t / 10 - i;
  return coordinates[i].map((v, k) => v + (coordinates[i + 1][k] - v) * f);
}
function timestamp(v: number) {
  return (
    Math.floor(v / 60)
      .toString()
      .padStart(2, "0") +
    ":" +
    (v % 60).toString().padStart(2, "0")
  );
}
export default function Flight({ station = false }: { station?: boolean }) {
  const [time, setTime] = useState(35),
    [replay, setReplay] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (replay || !container.current) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined,
      visible = false;
    const sync = () => {
      clearInterval(timer);
      if (visible && !document.hidden && !motion.matches)
        timer = station
          ? setInterval(() => setTime((t) => t >= end ? 0 : Math.min(end, t + .125)), 125)
          : setInterval(() => setTime((t) => (t + 1) % (end + 1)), 750);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(container.current);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, [replay, station]);
  const [x, y] = position(time);
  if (station) {
    const segment = Math.min(Math.floor(time / 10), coordinates.length - 2);
    const dx = coordinates[segment + 1][0] - coordinates[segment][0];
    const dy = coordinates[segment + 1][1] - coordinates[segment][1];
    return <div ref={container}><GroundStation x={x} y={y} time={Math.floor(time)} end={end}
      clock={timestamp(Math.floor(time))} heading={(Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360}
      speed={Math.hypot(dx, dy) / 10} replay={replay} onScrub={setTime}
      onReplay={() => { setTime(Math.floor(time)); setReplay(!replay); }} /></div>;
  }
  const trail = Array.from({ length: Math.min(time, 13) + 1 }, (_, i) =>
    position(time - Math.min(time, 13) + i).join(","),
  ).join(" ");
  return (
    <div className="exhibit" ref={container}>
      <div className="figure-info">
        <span>FIG. 03 / FLIGHT TRACK</span>
        <span className="status">{replay ? "Replay" : "Live position"}</span>
      </div>
      <svg
        className="flight-map"
        viewBox="0 0 570 225"
        role="img"
        aria-label={
          "Illustrative track, selected position " +
          Math.round(x) +
          " east, " +
          Math.round(225 - y) +
          " north."
        }
      >
        <defs>
          <polyline id="flight-ridge" points={contour} />
          <pattern
            id="map-grid"
            width="36"
            height="36"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M36 0 H0 V36"
              fill="none"
              stroke="var(--home-line, #bfbdaf)"
              strokeWidth=".6"
            />
          </pattern>
        </defs>
        <rect width="570" height="225" fill="url(#map-grid)" />
        {Array.from({ length: 17 }, (_, i) => (
          <use
            key={i}
            href="#flight-ridge"
            transform={"translate(0 " + (i - 8) * 7 + ")"}
            fill="none"
            stroke="var(--home-line, #a9ad9e)"
            strokeWidth=".8"
          />
        ))}
        {replay && (
          <polyline
            points={coordinates.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke="var(--graphite)"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        )}
        <polyline
          points={trail}
          fill="none"
          stroke="var(--berry)"
          strokeWidth="2.6"
        />
        <circle cx={x} cy={y} r="11" fill="var(--berry)" fillOpacity=".14" />
        <circle
          cx={x}
          cy={y}
          r="5"
          stroke="#f2efe7"
          strokeWidth="2"
          fill="var(--berry)"
        />
        <text x="538" y="26">
          N ↑
        </text>
      </svg>
      <div className="exhibit-controls">
        <button
          type="button"
          className="action"
          onClick={() => setReplay((v) => !v)}
        >
          {replay ? "Follow live" : "Replay the flight"}{" "}
          <span aria-hidden="true">{replay ? "↗" : "↻"}</span>
        </button>
        <output className="mono">
          {timestamp(time)} · E {Math.round(x)} / N {Math.round(225 - y)}
        </output>
      </div>
      {replay && (
        <label className="slider">
          Replay timestamp{" "}
          <input
            type="range"
            min="0"
            max={end}
            value={time}
            onChange={(e) => setTime(Number(e.target.value))}
            aria-valuetext={timestamp(time)}
          />
        </label>
      )}
      <p className="figure-caption">
        Illustrative flight track · local coordinates in metres
      </p>
    </div>
  );
}
