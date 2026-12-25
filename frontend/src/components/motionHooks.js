import { useEffect, useRef, useState } from "react";

export const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Whether the element is on screen right now.
export function useOnScreen(threshold = 0.4) {
  const ref = useRef(null);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);
  return [ref, onScreen];
}

// Becomes true, once, when the element is scrolled to.
export function useSeen(threshold = 0.4) {
  const [ref, onScreen] = useOnScreen(threshold);
  const [seen, setSeen] = useState(false);
  if (onScreen && !seen) setSeen(true);
  return [ref, seen];
}

// Counts 0, 1, ... up to `last` while `playing`, then starts again.
export function useSteps(last, ms, playing = true) {
  const [still] = useState(prefersStill);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (still || !playing) return;
    const timer = setInterval(() => setStep((prev) => (prev >= last ? 0 : prev + 1)), ms);
    return () => clearInterval(timer);
  }, [still, playing, last, ms]);
  return still ? last : step;
}
