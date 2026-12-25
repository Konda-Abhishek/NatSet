import { useEffect, useState } from "react";
import { prefersStill, useSeen } from "./motionHooks";

const WORD_GAP_MS = 60;

// Words brighten from grey to white, one after another, when scrolled to.
export function LitText({ text }) {
  const [ref, seen] = useSeen();
  return (
    <span ref={ref}>
      {text.split(" ").map((word, i) => (
        <span
          key={i}
          className={seen ? "animate-lit" : "text-dim"}
          style={{ animationDelay: `${i * WORD_GAP_MS}ms` }}
        >
          {i > 0 && " "}
          {word}
        </span>
      ))}
    </span>
  );
}

const HOLD_MS = 2800;
const LETTER_MS = 40;

// Turns one word into the next, a letter at a time from the left.
export function SwapText({ words }) {
  const [still] = useState(prefersStill);
  const [{ index, letters }, setSwap] = useState({ index: 0, letters: 0 });
  const word = words[index];
  const next = words[(index + 1) % words.length];
  const length = Math.max(word.length, next.length);

  useEffect(() => {
    if (still) return;
    const timer = setTimeout(
      () =>
        setSwap(
          letters + 1 >= length
            ? { index: (index + 1) % words.length, letters: 0 }
            : { index, letters: letters + 1 },
        ),
      letters === 0 ? HOLD_MS : LETTER_MS,
    );
    return () => clearTimeout(timer);
  }, [still, words, index, letters, length]);

  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden="true">{next.slice(0, letters) + word.slice(letters)}</span>
    </>
  );
}
