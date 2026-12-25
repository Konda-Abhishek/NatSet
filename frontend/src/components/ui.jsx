import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PROJECT_STATUS, TASK_STATUS } from "../format";
import { ARROW, PIXEL_COLORS } from "./pixels";

export function Pixels({ art, className = "" }) {
  return (
    <svg
      viewBox={`0 0 ${art[0].length} ${art.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {art.flatMap((row, y) =>
        [...row].map(
          (color, x) =>
            color !== "." && (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width="1.02"
                height="1.02"
                fill={PIXEL_COLORS[color]}
              />
            ),
        ),
      )}
    </svg>
  );
}

const BUTTON_STYLES = {
  primary: "bg-linear-to-r from-violet to-grape text-white hover:brightness-115",
  secondary: "border border-line text-paper hover:border-dim/60 hover:bg-panel",
  danger: "bg-alert text-white hover:brightness-90",
};

// A link when given `to` (this site) or `href` (another site).
export function Button({
  to,
  href,
  variant = "primary",
  small = false,
  arrow = false,
  className = "",
  children,
  ...props
}) {
  const style = `group inline-flex items-center justify-center gap-3 rounded-md font-medium whitespace-nowrap transition duration-200 disabled:pointer-events-none disabled:opacity-40 ${
    small ? "px-3.5 py-2 text-sm" : "px-5 py-3 text-base"
  } ${BUTTON_STYLES[variant]} ${className}`;
  const content = (
    <>
      {children}
      {arrow && (
        <Pixels
          art={ARROW}
          className="h-2.5 transition-transform duration-200 group-hover:translate-x-1"
        />
      )}
    </>
  );
  if (to) return <Link to={to} className={style} {...props}>{content}</Link>;
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={style} {...props}>
        {content}
      </a>
    );
  return <button type="button" className={style} {...props}>{content}</button>;
}

// Asks once more, in place, before doing something that cannot be undone.
export function ConfirmButton({ label, question, confirmLabel, onConfirm }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button variant="secondary" small onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  return (
    <div className="flex animate-page flex-wrap items-center gap-3">
      <p className="text-sm text-dim">{question}</p>
      <Button variant="danger" small onClick={onConfirm}>{confirmLabel}</Button>
      <Button variant="secondary" small autoFocus onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </div>
  );
}

export function StatusBadge({ status, kind = "task" }) {
  const { label, block } = (kind === "task" ? TASK_STATUS : PROJECT_STATUS)[status];
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-paper">
      <span className={`size-2.5 ${block}`} />
      {label}
    </span>
  );
}

// One block per task, coloured by how far along it is.
export function ProgressBlocks({ tasks, className = "h-3 gap-1" }) {
  const approved = tasks.filter((task) => task.status === "approved").length;
  return (
    <div
      role="img"
      aria-label={`${approved} of ${tasks.length} tasks approved`}
      className={`flex ${className}`}
    >
      {tasks.map((task) => (
        <span
          key={task.id}
          title={`${task.title}: ${TASK_STATUS[task.status].label}`}
          className={`h-full flex-1 transition-colors duration-500 ${TASK_STATUS[task.status].block}`}
        />
      ))}
    </div>
  );
}

export function PageHeader({ title, children, action }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 border-b px-5 py-10 sm:px-10 sm:py-14">
      <div className="min-w-0 max-w-3xl">
        <h1 className="page-title">{title}</h1>
        {children && <div className="mt-4 text-lg text-dim">{children}</div>}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ art, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-5 py-20 text-center sm:py-28">
      <Pixels art={art} className="h-20" />
      <h2 className="mt-8 text-2xl font-medium tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-dim">{children}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Loading" }) {
  return (
    <div role="status" className="flex items-center gap-4 px-5 py-14 text-dim sm:px-10">
      <span className="flex gap-1">
        {["bg-lilac", "bg-orchid", "bg-violet", "bg-grape"].map((color, i) => (
          <span
            key={color}
            className={`size-3 animate-blink ${color}`}
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      {label}
    </div>
  );
}

export function ErrorText({ children, className = "" }) {
  if (!children) return null;
  return (
    <p role="alert" className={`border-l-4 border-alert bg-alert/10 px-4 py-3 text-sm ${className}`}>
      {children}
    </p>
  );
}

export function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-shown={shown}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
