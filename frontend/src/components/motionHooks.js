import { useEffect, useRef, useState } from "react";

export const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Becomes true, once, when the element is scrolled into view.
export function useInView(threshold = 0.12) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);
  return [ref, inView];
}
