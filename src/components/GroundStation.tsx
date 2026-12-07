import { memo, useState, type CSSProperties } from "react";
import exhibit from "../data/exhibits.json";
import "../styles/ground-station.css";

const track = exhibit.track;
const roads = [
  "M-90 85 Q0 95 65 57 T209 24 Q290 8 365 39 T655 2",
  "M-70 225 Q22 185 83 187 Q160 185 199 144 T314 108 Q391 96 461 123 T650 122",
  "M52 -65 Q63 -6 99 29 T170 98 Q204 121 204 170 L195 290",
  "M351 -60 Q327 -6 348 34 Q368 70 338 117 T297 269",
  "M467 -50 Q438 12 474 52 Q500 81 497 117 T569 273",
];
const districts = [
  [-44, -16, -17, 6, 5], [99, 42, -29, 4, 3], [154, -23, -13, 7, 3],
  [-37, 117, -21, 6, 4], [89, 201, -16, 6, 3], [179, 148, -18, 5, 4],
  [285, -28, 17, 4, 4], [347, 47, 9, 5, 3], [351, 157, 13, 6, 4],
  [496, 106, -18, 6, 4], [527, -2, -19, 5, 3],
];
const Campus = memo(function Campus() {
  return <g>
    <rect x="-100" y="-70" width="800" height="375" fill="#191e20" />
    <path d="M207 63l68-34 48 17-6 45-88 29zM7 197l50-12 28 56-75 24zM355 129l90-3 14 24-101 4z" fill="#26332e" />
    <path d="M382 -60L454 -40 481 -16 455 24 400 28 369 3Z" fill="#20333a" stroke="#344b50" />
    <path d="M451 -60H680V83L554 97 493 69 458 21Z" fill="url(#gcs-hatch)" stroke="#684249" strokeWidth=".8" />
    {districts.map(([x,y,angle,cols,rows], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
      {Array.from({length:rows}, (_, r) => <g key={r}>
        <path d={`M-3 ${r*14-3}h${cols*14}`} stroke="#373c3e" strokeWidth="1" />
        {Array.from({length:cols}, (_, c) => <rect key={c} x={c*14} y={r*14} width={7+(r+c)%5} height={5+(r+2*c)%4} rx=".6" fill={(r+c)%3 ? "#303537" : "#393c3d"} stroke="#424648" strokeWidth=".45" />)}
      </g>)}
    </g>)}
    {roads.map(d => <g key={d} fill="none"><path d={d} stroke="#17191b" strokeWidth="6" /><path d={d} stroke="#525557" strokeWidth="3.6" /><path d={d} stroke="#79756e" strokeWidth=".5" /></g>)}
    <g fill="#adb2aa" fontFamily="monospace" fontSize="4.7" letterSpacing=".45">
      <text x="121" y="119" transform="rotate(-23 121 119)">CAMPUS ROAD</text><text x="235" y="75">SPORTS FIELD</text>
      <text x="34" y="45">WEST CAMPUS</text><text x="365" y="190">ACADEMIC BLOCK</text>
      <text x="505" y="15" fill="#c79598">RESTRICTED AREA</text>
    </g>
  </g>;
});

interface Props {
  x: number; y: number; time: number; end: number; heading: number; speed: number;
  clock: string; replay: boolean; onReplay: () => void; onScrub: (time: number) => void;
}

export default function GroundStation({ x, y, time, end, heading, speed, clock, replay, onReplay, onScrub }: Props) {
  const [plan, setPlan] = useState(true);
  const [camera, setCamera] = useState(true);
  const [sonar, setSonar] = useState(false);
  const traveled = [...track.slice(0, Math.floor(time / 10) + 1), [x, y]].map(p => p.join(",")).join(" ");
  const altitude = Math.round(42 + 16 * Math.sin(time * Math.PI / end));
  return <section className="gcs" aria-label="Simulated ground control station">
    <header className="gcs-bar"><strong><i aria-hidden="true">≋</i> AquaAirX</strong><span>Ground control station</span><b>{replay ? "Replay" : "Simulation"}</b></header>
    <div className="gcs-field">
      <div className="gcs-chart" style={{"--craft-x": (x + 18) + "px"} as CSSProperties}>
        <svg className="gcs-map" viewBox="-18 -18 606 261" role="img" aria-label={`Simulated campus flight at ${Math.round(x)} metres east, ${Math.round(225-y)} metres north`}>
          <defs><pattern id="gcs-hatch" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#39292c" /><path d="M-1 1l2-2m-1 5l4-4m-1 5l2-2" stroke="#664045" strokeWidth=".6" /></pattern><g id="gcs-campus"><Campus /></g></defs>
          <use href="#gcs-campus" />
          {plan && <g><polyline points={track.map(p=>p.join(",")).join(" ")} fill="none" stroke="#ded6bc" strokeWidth="1" strokeDasharray="3 3" />
            {track.map(([px,py])=><circle key={px} cx={px} cy={py} r="2" fill="#272629" stroke="#dbd3bd" strokeWidth=".8" />)}</g>}
          <polyline points={traveled} fill="none" stroke="#ff565b" strokeWidth="1.8" strokeLinejoin="round" />
          <g transform={`translate(${x} ${y}) rotate(${heading})`}>
            <circle r="11" fill="#291d20" stroke="#ff747a" strokeWidth=".7" />
            <g stroke="#f3eee5" strokeWidth="1" fill="none">
              <path d="M-5 -5L5 5M5 -5L-5 5" />
              {[-5, 5].flatMap(cx => [-5, 5].map(cy => <circle key={cx+","+cy} cx={cx} cy={cy} r="2.2" />))}
            </g>
            <path d="M0 -5 2.2 -1 1.7 3H-1.7L-2.2 -1Z" fill="#ff7379" />
          </g>
        </svg>
        <div className="gcs-previews">
          {camera && <figure><figcaption>Camera · nadir</figcaption><svg viewBox={`${x-42} ${y-19} 84 38`} aria-label="Simulated downward camera view"><use href="#gcs-campus" /><path d={`M${x-4} ${y}h8 M${x} ${y-4}v8`} stroke="#f3eee0" strokeWidth=".7" /></svg></figure>}
          {sonar && <figure><figcaption>Sonar · simulation</figcaption><svg viewBox="0 0 84 38" aria-label="Synthetic sonar return"><rect width="84" height="38" fill="#201f28" />{[0,1,2,3,4].map(n=><polyline key={n} fill="none" stroke={n===0?"#e2b98a":"#856155"} strokeWidth=".8" points={Array.from({length:43},(_,j)=>[j*2,19+n*2.5+4*Math.sin((j+time)/6)+2*Math.cos((j+time)/2.8)].join(",")).join(" ")} />)}</svg></figure>}
        </div>
      </div>
      <aside className="gcs-instruments" aria-label="Flight instruments">
        <div className="gcs-dial attitude"><span>0°</span></div><small>Attitude</small>
        <div className="gcs-dial compass"><i style={{transform:`rotate(${heading}deg)`}} /><span>{Math.round(heading)}°</span></div><small>Heading</small>
        <div className="gcs-layers">{([["Plan",plan,()=>setPlan(!plan)],["Camera",camera,()=>setCamera(!camera)],["Sonar",sonar,()=>setSonar(!sonar)]] as const).map(([label,active,toggle])=><button type="button" key={label} aria-pressed={active} onClick={toggle}>{label}</button>)}</div>
      </aside>
    </div>
    <footer className="gcs-strip">
      <div><small>Flight time</small><output aria-live="off">{clock}</output></div>
      <div><small>Altitude</small><strong>{altitude} m</strong></div>
      <div><small>Ground speed</small><strong>{speed.toFixed(1)} m/s</strong></div>
      <div><small>Position · E / N</small><strong>{Math.round(x)} / {Math.round(225-y)} m</strong></div>
      <button type="button" onClick={onReplay}>{replay ? "Follow live" : "Replay the flight"} <span aria-hidden="true">↻</span></button>
    </footer>
    {replay && <label className="gcs-scrub">Replay timestamp<input type="range" min={0} max={end} value={time} aria-valuetext={clock} onChange={e=>onScrub(Number(e.target.value))} /></label>}
  </section>;
}
