import { useEffect, useState } from "react";
import { prefersStill, useInView } from "./motionHooks";

export function Reveal({ children, className = "" }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} data-shown={inView} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

// Words rise into place one after another when the text comes into view.
export function RisingText({ text, delay = 0 }) {
  const [ref, inView] = useInView();
  return (
    <span ref={ref}>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          {i > 0 && " "}
          <span className="-mb-[0.16em] inline-block max-w-full overflow-hidden pb-[0.16em] align-bottom">
            <span
              className={`inline-block max-w-full ${inView ? "animate-word" : "opacity-0"}`}
              style={{ animationDelay: `${delay + i * 70}ms` }}
            >
              {word}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

const TYPE_MS = 75;
const ERASE_MS = 40;
const HOLD_MS = 2200;

// Types each word, holds it, erases it and moves on. One word is typed once.
export function Typewriter({ words, delay = 0 }) {
  const [still] = useState(prefersStill);
  const [{ index, length, erasing }, setTyped] = useState({
    index: 0,
    length: 0,
    erasing: false,
  });
  const word = words[index];

  useEffect(() => {
    if (still) return;
    const isFull = length === word.length;
    if (isFull && !erasing && words.length === 1) return;
    const isFirst = index === 0 && length === 0 && !erasing;
    const wait =
      isFull && !erasing ? HOLD_MS : erasing ? ERASE_MS : isFirst ? delay + TYPE_MS : TYPE_MS;
    const timer = setTimeout(() => {
      if (isFull && !erasing) setTyped({ index, length, erasing: true });
      else if (erasing && length === 0)
        setTyped({ index: (index + 1) % words.length, length: 0, erasing: false });
      else setTyped({ index, length: length + (erasing ? -1 : 1), erasing });
    }, wait);
    return () => clearTimeout(timer);
  }, [still, word, words, index, length, erasing, delay]);

  if (still) return words[0];
  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden="true">
        {word.slice(0, length)}
        <span className="ml-[0.08em] inline-block h-[0.72em] w-[0.36em] animate-blink bg-violet" />
      </span>
    </>
  );
}

const COUNT_MS = 900;

export function CountUp({ value, format = String }) {
  const [progress, setProgress] = useState(() => (prefersStill() ? 1 : 0));
  useEffect(() => {
    if (prefersStill()) return;
    let frame;
    let start;
    const tick = (now) => {
      start ??= now;
      const part = Math.min(1, (now - start) / COUNT_MS);
      setProgress(1 - (1 - part) ** 3);
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return format(progress === 1 ? value : Math.round(value * progress));
}

// A strip that scrolls sideways forever. The second copy hides the seam.
export function Marquee({ items }) {
  return (
    <div className="group overflow-hidden">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {[false, true].map((isCopy) => (
          <ul key={String(isCopy)} aria-hidden={isCopy} className="flex shrink-0">
            {items.map((item, i) => (
              <li key={i} className="flex items-center whitespace-nowrap">
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
