const NIGHT = "#1b1230";
const FAR = "#2a1a4f";
const LILAC = "#d6bcff";
const ORCHID = "#ad7dff";
const VIOLET = "#8447f0";
const GRAPE = "#6526cf";
const PLUM = "#48189c";
const PAPER = "#fafaf4";
const INK = "#101013";
const LIGHT = "#ffdf9e";
const CRUST = "#c9803a";
const LEAF = "#6fcf8b";
const STONE = "#4a4a54";
const GLOW = "#6b5a4a";

// Each shape is [x, y, width, height, colour], in blocks, painted in order.
const STARS = [[7, 9], [14, 4], [42, 8], [35, 12], [52, 19], [7, 21], [36, 4], [53, 6], [14, 13]];

const MOON = [
  [23, 5, 5, 9, PAPER], [21, 7, 9, 5, PAPER], [22, 6, 7, 7, PAPER],
  [23, 7, 2, 2, LILAC], [26, 10, 2, 2, LILAC], [27, 7, 1, 1, LILAC],
];

const SKYLINE = [
  [0, 32, 9, 24, FAR], [2, 29, 4, 3, FAR], [8, 38, 6, 18, FAR],
  [47, 35, 6, 21, FAR], [52, 27, 8, 29, FAR], [55, 24, 2, 3, FAR],
];
// Windows across the street, going on and off in their own time.
const FAR_LIGHTS = [
  [2, 35, LIGHT], [5, 39, ORCHID], [2, 43, ORCHID], [54, 31, ORCHID], [57, 35, LIGHT], [54, 40, LIGHT],
];

const upstairsWindow = (x) => [
  [x, 25, 7, 7, PLUM], [x + 1, 26, 5, 5, LIGHT], [x + 3, 26, 1, 5, PLUM], [x + 1, 28, 5, 1, PLUM],
  [x - 1, 32, 9, 1, LILAC],
];
const BUILDING = [
  [12, 21, 36, 35, VIOLET], [11, 19, 38, 2, GRAPE], [10, 18, 40, 1, LILAC],
  [40, 13, 4, 5, GRAPE], [39, 12, 6, 1, LILAC],
  ...upstairsWindow(16), ...upstairsWindow(37),
  [27, 26, 6, 6, GRAPE], [28, 27, 4, 4, VIOLET],
];

const LETTERS = {
  B: ["##.", "#.#", "##.", "#.#", "##."],
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  E: ["###", "#..", "##.", "#..", "###"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
};
const SIGN = [..."BAKERY"].map((letter, i) =>
  LETTERS[letter].flatMap((row, y) =>
    [...row].flatMap((dot, x) => (dot === "#" ? [[18 + i * 4 + x, 35 + y, 1, 1, LIGHT]] : [])),
  ),
);

const AWNING = Array.from({ length: 12 }, (_, i) => [
  [12 + i * 3, 41, 3, 3, i % 2 ? PAPER : ORCHID],
  [12 + i * 3, 44, 3, 1, i % 2 ? LILAC : GRAPE],
]).flat();

const SHOP_FRONT = [
  [14, 45, 21, 9, PLUM], [15, 45, 19, 8, LIGHT],
  // Loaves on the shelf, then a cake, a bun and two baguettes.
  [15, 48, 19, 1, CRUST],
  [17, 46, 4, 2, CRUST], [18, 46, 1, 1, PAPER], [23, 46, 4, 2, CRUST], [24, 46, 1, 1, PAPER], [29, 47, 4, 1, CRUST],
  [17, 50, 5, 1, PAPER], [17, 51, 5, 2, ORCHID], [19, 49, 1, 1, GRAPE],
  [24, 51, 4, 2, CRUST], [30, 50, 1, 3, CRUST], [32, 50, 1, 3, CRUST],
  // Door.
  [37, 45, 9, 11, PLUM], [38, 46, 7, 10, GRAPE], [39, 47, 5, 4, LIGHT], [43, 52, 1, 1, PAPER],
];

const STREET = [
  [0, 56, 60, 1, STONE], [0, 57, 60, 3, "#26262c"], [15, 57, 19, 1, GLOW], [39, 57, 5, 1, GLOW],
  [7, 38, 1, 18, STONE], [6, 55, 3, 1, STONE], [6, 35, 3, 3, LIGHT], [5, 34, 5, 1, STONE], [6, 38, 3, 1, STONE],
  [47, 53, 4, 3, ORCHID], [47, 50, 4, 3, LEAF], [48, 49, 2, 1, LEAF], [46, 51, 1, 1, LEAF],
];

const CAT = [
  [12, 11, 1, 1, PAPER], [16, 11, 1, 1, PAPER], [12, 12, 5, 3, PAPER], [14, 14, 1, 1, ORCHID],
  [13, 15, 5, 3, PAPER], [17, 16, 2, 2, PAPER], [19, 17, 2, 1, PAPER],
];
// Kept a block in from each side of the face, or they melt into the sky.
const CAT_EYES = [[13, 13, 1, 1, INK], [15, 13, 1, 1, INK]];
// The tail hangs over the edge and flicks between these two.
const TAIL = [[20, 18, 1, 4, PAPER]];
const TAIL_FLICK = [[20, 18, 1, 2, PAPER], [21, 20, 1, 1, PAPER], [22, 21, 1, 1, PAPER]];

function Shapes({ shapes }) {
  return shapes.map(([x, y, width, height, colour], i) => (
    <rect key={i} x={x} y={y} width={width} height={height} fill={colour} />
  ));
}

const delay = (seconds) => ({ animationDelay: `${-seconds}s` });

// A bakery at night, still open. Cropped, never stretched, to fill its space.
export default function ShopScene({ className = "" }) {
  return (
    <svg
      viewBox="0 0 60 60"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={{ backgroundColor: NIGHT }}
    >
      {STARS.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1" height="1" fill={LILAC} className="animate-twinkle" style={delay(i * 0.7)} />
      ))}
      <rect x="-6" y="3" width="4" height="1" fill={PAPER} className="animate-shooting" />
      <Shapes shapes={MOON} />
      <Shapes shapes={SKYLINE} />
      {FAR_LIGHTS.map(([x, y, colour], i) => (
        <rect key={i} x={x} y={y} width="1" height="2" fill={colour} className="animate-lights" style={delay(i * 2.3)} />
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={41 + (i % 2)} y="11" width="2" height="2" fill={LILAC} className="animate-smoke" style={delay(i * 1.2)} />
      ))}
      <Shapes shapes={BUILDING} />
      <rect x="16" y="34" width="28" height="7" fill={INK} />
      {SIGN.map((letter, i) => (
        <g key={i} className="animate-sign" style={{ animationDelay: `${i * 0.15}s` }}>
          <Shapes shapes={letter} />
        </g>
      ))}
      <Shapes shapes={SHOP_FRONT} />
      {/* Someone walking about inside. */}
      <g className="animate-baker">
        <rect x="16" y="45" width="3" height="1" fill={PAPER} />
        <rect x="16" y="46" width="3" height="2" fill={ORCHID} />
      </g>
      <Shapes shapes={AWNING} />
      <Shapes shapes={STREET} />
      <Shapes shapes={CAT} />
      <g className="animate-eyes"><Shapes shapes={CAT_EYES} /></g>
      <g className="animate-tail"><Shapes shapes={TAIL} /></g>
      <g className="animate-tail" style={delay(0.8)}><Shapes shapes={TAIL_FLICK} /></g>
    </svg>
  );
}
