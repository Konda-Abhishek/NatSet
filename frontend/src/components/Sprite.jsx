import { PIXEL_COLORS } from "./pixels";

// Pixel art placed inside a larger drawing.
export default function Sprite({ art, x, y }) {
  return art.flatMap((row, dy) =>
    [...row].map(
      (color, dx) =>
        color !== "." && (
          <rect
            key={`${dx}-${dy}`}
            x={x + dx}
            y={y + dy}
            width="1.02"
            height="1.02"
            fill={PIXEL_COLORS[color]}
          />
        ),
    ),
  );
}
