import { useEffect, useState } from "react";
import { prefersStill } from "./motionHooks";
import { LOGO, PIXEL_COLORS } from "./pixels";
import { StatusBadge } from "./ui";

const HAIR = [
  "...rrrrrrr..",
  ".rrrrrrrrrr.",
  "rrrrrrrrrrrr",
  "rrrrrrrrrrrr",
  "rrryyrryyyrr",
  "rryyyyyyyyyr",
  "r..........r",
];
const FACE = [
  "..yyyyyyyy..",
  ".yyyyyyyyyy.",
  ".yyyyyyyyyy.",
  ".yyyyyyyyyy.",
  ".yyyykkyyyy.",
  "..yyyyyyyy..",
  "....oooo....",
];
const EYES = ["k....k", "k....k"];
const HOODIE = [
  "......eeeeeeee......",
  "...eeeeerrrreeeee...",
  "..eeeeeeeeeeeeeeee..",
  ".eeeeeeeeeeeeeeeeee.",
  ".eeeeeeeeeeeeeeeeee.",
  "eeeeeeeeeeeeeeeeeeee",
  "eeeeeeeeeeeeeeeeeeee",
  "eeeeeeeeeeeeeeeeeeee",
  "eeeeeeeeeeeeeeeeeeee",
  "eeeeeeeeeeeeeeeeeeee",
];
const LAPTOP_BACK = [
  ".pppppppppppppp.",
  ...Array(8).fill("pppppppppppppppp"),
];
const PLANT = [
  "...g....",
  ".g.gg.g.",
  ".gg.ggg.",
  "..gggg..",
  "gg.gg.gg",
  ".gggggg.",
  "...gg...",
  ".oooooo.",
  ".oooooo.",
  "..oooo..",
  "..oooo..",
];
const MUG = ["ooooo..", "ooooooo", "ooooo.o", "ooooooo", "ooooo.."];

function Sprite({ art, x, y }) {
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

const STEP_MS = 1300;
const TAGS = [
  ["Design the pages", "left-0 top-6"],
  ["Write the menu", "right-0 top-0 [animation-delay:-1.4s]"],
  ["Build the site", "right-2 top-28 [animation-delay:-2.6s]"],
];

// Every tag moves on a step in turn, rests when all are approved, then restarts.
const PATH = ["not_started", "in_progress", "submitted", "approved"];
const LAST_STEP = TAGS.length + PATH.length;

export default function DeskScene() {
  const [step, setStep] = useState(() => (prefersStill() ? LAST_STEP : 1));

  useEffect(() => {
    if (prefersStill()) return;
    const timer = setInterval(
      () => setStep((prev) => (prev > LAST_STEP ? 0 : prev + 1)),
      STEP_MS,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div aria-hidden="true" className="relative w-full animate-page pt-24 [animation-delay:400ms]">
      {TAGS.map(([title, place], i) => (
        <div
          key={title}
          className={`absolute z-10 animate-float rounded-md border bg-panel px-3.5 py-2.5 text-sm ${place}`}
        >
          <p className="mb-1 font-medium">{title}</p>
          <StatusBadge status={PATH[Math.min(PATH.length - 1, Math.max(0, step - i))]} />
        </div>
      ))}
      <svg viewBox="0 0 44 31" shapeRendering="crispEdges" className="block w-full">
        <g className="animate-nod">
          <Sprite art={FACE} x={16} y={5} />
          <Sprite art={HAIR} x={16} y={1} />
          <g className="animate-eyes">
            <Sprite art={EYES} x={19} y={7} />
          </g>
        </g>
        <Sprite art={HOODIE} x={12} y={12} />
        <Sprite art={LAPTOP_BACK} x={14} y={16} />
        <Sprite art={LOGO} x={18.5} y={17.5} />
        <Sprite art={PLANT} x={2} y={14} />
        <Sprite art={MUG} x={34} y={20} />
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={35 + (i % 2)}
            y={18 - i * 1.5}
            width="1"
            height="1"
            className="animate-steam fill-dim"
            style={{ animationDelay: `${i * 350}ms` }}
          />
        ))}
        <rect y="25" width="44" height="1.5" className="fill-paper" />
        <rect x="3" y="26.5" width="1.5" height="4.5" className="fill-dim" />
        <rect x="39.5" y="26.5" width="1.5" height="4.5" className="fill-dim" />
      </svg>
    </div>
  );
}
