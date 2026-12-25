import { useEffect, useState } from "react";
import { TASK_STATUS, formatMoney } from "../format";
import { prefersStill } from "./motionHooks";
import { LOGO, PIXEL_COLORS } from "./pixels";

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
// Two cards on each side of the freelancer, clear of their head.
const PLACES = [
  "left-0 top-3",
  "right-0 top-0 [animation-delay:-1.4s]",
  "right-0 top-28 [animation-delay:-2.6s]",
  "left-0 top-31 [animation-delay:-3.5s]",
];

// Every task moves on a step in turn, rests when all are approved, then restarts.
const PATH = ["not_started", "in_progress", "submitted", "approved"];
const LAST_STEP = PLACES.length + PATH.length;
const METER_BLOCKS = 8;
const FILLED = { not_started: 0, in_progress: 3, submitted: 6, approved: METER_BLOCKS };

function TaskCard({ task, status, place }) {
  return (
    <div
      className={`absolute z-10 w-40 animate-float overflow-hidden rounded-md border bg-panel text-sm ${place}`}
    >
      <div className="px-3 pt-2.5 pb-3">
        <p className="font-medium whitespace-nowrap">{task.title}</p>
        <p className="mt-1 flex justify-between text-dim">
          {TASK_STATUS[status].label}
          <span className="text-paper tabular-nums">{formatMoney(task.price)}</span>
        </p>
      </div>
      <div className="flex gap-px">
        {Array.from({ length: METER_BLOCKS }, (_, i) => (
          <span
            key={i}
            className={`h-3 flex-1 transition-colors duration-150 ${i < FILLED[status] ? TASK_STATUS[status].block : "bg-line"}`}
            style={{ transitionDelay: `${i * 60}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function DeskScene({ tasks }) {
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
    <div aria-hidden="true" className="relative w-full animate-page pt-28 [animation-delay:400ms]">
      {PLACES.map((place, i) => (
        <TaskCard
          key={place}
          task={tasks[i]}
          status={PATH[Math.min(PATH.length - 1, Math.max(0, step - i))]}
          place={place}
        />
      ))}
      <svg viewBox="0 0 44 31" shapeRendering="crispEdges" className="mx-auto block w-[88%]">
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
