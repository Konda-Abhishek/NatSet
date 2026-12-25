import { useInView } from "./motionHooks";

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
              className={`inline-block max-w-full ${inView ? "animate-word" : "translate-y-[110%]"}`}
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
