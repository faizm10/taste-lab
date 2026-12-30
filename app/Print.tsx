import { bits, briefs, palette, dimensions } from "../lib/gallery";
const subjects = [
  "poppy",
  "chrome knot",
  "mountain",
  "dancer",
  "shell",
  "museum",
  "cherries",
  "silk",
  "wave",
];
export function describe(id: number, value: number) {
  const [name, , , , plate] = briefs[id];
  return [
    name,
    ...bits(value).map((v, i) => dimensions[i][v]),
    ...(value & 64 ? [] : [subjects[plate]]),
  ].join(", ");
}
export function Sculpture({ id, paper }: { id: number; paper: string }) {
  const n = id >= 30 ? 8 + (id % 2) : id % 8;
  return (
    <svg viewBox="-200 -200 400 400" width="100%" fill="currentColor">
      {Array.from({ length: n === 0 ? 42 : 26 }, (_, i) => {
        const t = i / 25;
        switch (n) {
          case 8:
            return (
              <circle
                key={i}
                cx={110 * Math.cos(i * 2.4)}
                cy={110 * Math.sin(i * 2.4)}
                r={84 - i * 3}
                stroke={paper}
                strokeWidth="3"
              />
            );
          case 9:
            return (
              <path
                key={i}
                d={`M-170 ${i * 9 - 180} Q-40 ${i * 9 + 80} 0 ${i * 9 - 120} T170 ${i * 9 - 80}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
              />
            );
          case 0: {
            const a = (i / 41) * Math.PI * 1.48 - 1.92;
            const cx = (105 * Math.cos(a)).toFixed(3),
              cy = (95 * Math.sin(a)).toFixed(3);
            return (
              <ellipse
                key={i}
                cx={cx}
                cy={cy}
                rx="103"
                ry="48"
                stroke={paper}
                strokeWidth="2.2"
                transform={`rotate(${(a * 180) / Math.PI + 25} ${cx} ${cy})`}
              />
            );
          }
          case 1:
            return (
              <rect
                key={i}
                width="186"
                height="186"
                x="-93"
                y="-93"
                stroke={paper}
                strokeWidth="2"
                transform={`rotate(${i * 8}) translate(${t * 104} 0)`}
              />
            );
          case 2:
            return (
              <path
                key={i}
                d={`M-200 ${85 + i * 6} L${t * 280 - 140} ${-190 + i * 7} L200 ${85 + i * 6}`}
                stroke={paper}
                strokeWidth="3"
              />
            );
          case 3:
            return (
              <ellipse
                key={i}
                rx="184"
                ry="54"
                transform={`rotate(${i * 7})`}
                stroke="currentColor"
                fill="none"
                strokeWidth="6"
              />
            );
          case 4:
            return (
              <circle
                key={i}
                r={190 - i * 7}
                cx={Math.sin(t * 7) * t * 72}
                fill={i % 2 ? paper : "currentColor"}
              />
            );
          case 5:
            return (
              <rect
                key={i}
                x={-190 + i * 15}
                y={-120 + Math.sin(t * 6) * 58}
                width={13 - i * 0.34}
                height="240"
                transform="rotate(-20)"
              />
            );
          case 6:
            return (
              <rect
                key={i}
                x="-130"
                y="-130"
                width="260"
                height="260"
                transform={`rotate(${i * 4}) scale(${1 - t * 0.95})`}
                fill={i % 2 ? paper : "currentColor"}
              />
            );
          default:
            return (
              <ellipse
                key={i}
                rx={32 + 85 * t}
                ry="117"
                cx={t * 160 - 80}
                stroke={paper}
                strokeWidth="3"
                transform={`rotate(${120 * t})`}
              />
            );
        }
      })}
    </svg>
  );
}
export function Photo({ plate }: { plate: number }) {
  return (
    <span
      className="photo"
      style={{ maskImage: `var(--plate${plate}, url(/plate${plate}.webp))` }}
    />
  );
}
export function Print({ id, value }: { id: number; value: number }) {
  const [name, sub, city, date, plate] = briefs[id];
  const [, , , serif, center, dense, geo] = bits(value);
  const [paper, ink] = palette(id, value);
  return (
    <span
      aria-hidden
      className={`print ${serif ? "serif" : ""} ${center ? "center" : ""} ${dense ? "dense" : ""} ${geo ? "geo" : ""} layout${(id + Math.floor(id / 6)) % 3} brief${id}`}
      style={{ backgroundColor: paper, color: ink }}
    >
      <span className="art">
        {geo ? <Sculpture id={id} paper={paper} /> : <Photo plate={plate} />}
      </span>
      <span
        className="title"
        style={{
          fontSize: `${(dense ? 26 : 22) * Math.min(1, 4.85 / name.length)}cqw`,
        }}
      >
        {name}
        {!serif && <sup>®</sup>}
      </span>
      <span className="sub">{sub}</span>
      <span className="city">{city}</span>
      <span className="date">{date}</span>
    </span>
  );
}
