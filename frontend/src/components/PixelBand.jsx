import { gradientColor, scatter } from "./pixels";

const WAVE_SECONDS = 5;

// Purple blocks, light to dark from left to right: solid from row `solidFrom`
// down, breaking up into loose blocks towards the top. The loose blocks drop
// into place, then a wave runs along the columns every few seconds.
export default function PixelBand({ columns, rows, solidFrom, className = "" }) {
  return (
    <svg
      viewBox={`0 0 ${columns} ${rows}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {Array.from({ length: columns }, (_, x) => (
        <g
          key={x}
          className="animate-wave"
          style={{ animationDelay: `${1.4 + (x / columns) * WAVE_SECONDS * 0.4}s` }}
        >
          {/* One row more than shows, so the wave never leaves a gap below. */}
          {Array.from({ length: rows + 1 }, (_, y) => {
            const isLoose = y < solidFrom;
            if (isLoose && scatter(x, y) >= (y + 0.6) / (solidFrom + 1)) return null;
            return (
              <rect
                key={y}
                x={x}
                y={y}
                width="1.02"
                height="1.02"
                className={isLoose ? "animate-drop" : undefined}
                style={isLoose ? { animationDelay: `${scatter(y, x) * 500 + (solidFrom - y) * 70}ms` } : undefined}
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
