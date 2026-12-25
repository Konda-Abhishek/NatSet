import { useState } from "react";
import { Link } from "react-router-dom";
import { PROJECT_STATUS, TASK_STATUS } from "../format";
import { PIXEL_COLORS } from "./pixels";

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
              <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={PIXEL_COLORS[color]} />
            ),
        ),
      )}
    </svg>
  );
}

const BUTTON_STYLES = {
  primary: "bg-violet text-white hover:bg-grape",
  secondary: "border border-ink text-ink hover:bg-ink hover:text-page",
  light: "bg-page text-ink hover:bg-lilac",
  danger: "bg-alert text-white hover:brightness-90",
};

// A link when given `to` (this site) or `href` (another site).
export function Button({
  to,
  href,
  variant = "primary",
  small = false,
  className = "",
  children,
  ...props
}) {
  const style = `inline-flex items-center justify-center font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40 ${
    small ? "px-3.5 py-2 text-sm" : "px-5 py-3 text-base"
  } ${BUTTON_STYLES[variant]} ${className}`;
  if (to) return <Link to={to} className={style} {...props}>{children}</Link>;
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={style} {...props}>
        {children}
      </a>
    );
  return <button type="button" className={style} {...props}>{children}</button>;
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
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap text-ink">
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
    <header className="flex flex-wrap items-end justify-between gap-6 px-5 pt-12 pb-8 sm:px-10 sm:pt-16">
      <div className="min-w-0 max-w-3xl">
        <h1 className="page-title">{title}</h1>
        {children && <div className="mt-4 text-lg text-dim [overflow-wrap:anywhere]">{children}</div>}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="m-5 bg-panel p-8 sm:m-10 sm:p-12">
      <h2 className="section-title">{title}</h2>
      <p className="mt-2 max-w-md text-dim">{children}</p>
      {action && <div className="mt-6">{action}</div>}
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
    <p role="alert" className={`border border-alert bg-alert/8 px-4 py-3 ${className}`}>
      {children}
    </p>
  );
}

// What a page shows until its data is here: why it failed, or that it's coming.
export function Pending({ error, label }) {
  return error ? (
    <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
  ) : (
    <Loading label={label} />
  );
}
