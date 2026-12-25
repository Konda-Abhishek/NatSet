import { gradientColor } from "./pixels";

// Scattered but always the same, so the picture never changes between visits.
const scatter = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

// Purple blocks, light to dark from left to right: solid from row `solidFrom`
// down, breaking up into loose, flickering blocks towards the top.
export default function PixelBand({ columns, rows, solidFrom, className = "", ...props }) {
  return (
    <svg
      viewBox={`0 0 ${columns} ${rows}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {Array.from({ length: columns }, (_, x) => (
        <g
          key={x}
          className="animate-rise"
          style={{ animationDelay: `${(x / columns) * 700}ms` }}
        >
          {Array.from({ length: rows }, (_, y) => {
            if (y < solidFrom && scatter(x, y) >= (y + 0.6) / (solidFrom + 1)) return null;
            const isLoose = y < solidFrom - 1;
            return (
              <rect
                key={y}
                x={x}
                y={y}
                width="1.02"
                height="1.02"
                className={isLoose ? "animate-flicker" : undefined}
                style={isLoose ? { animationDelay: `${1.5 + scatter(y, x) * 6}s` } : undefined}
                fill={gradientColor(
                  Math.min(1, Math.max(0, x / columns + (scatter(y, x) - 0.5) * 0.14)),
                )}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
