import { formatMoney } from "../format";
import { StatusBadge } from "./ui";

export function Detail({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid gap-x-6 sm:grid-cols-[7rem_1fr]">
      <dt className="text-dim">{label}</dt>
      <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

// The tasks of a project. `renderAction` adds what this person can do next.
export default function TaskList({ tasks, showStatus = true, isHeld, renderAction }) {
  return (
    <ol className="divide-y border-b">
      {tasks.map((task, i) => {
        const { text, link, note } = task.submission || {};
        const action = renderAction?.(task);
        return (
          <li key={task.id} className="grid gap-x-8 gap-y-4 px-5 py-8 sm:grid-cols-[2.5rem_1fr_auto] sm:px-10">
            <span className="hidden text-xl text-dim tabular-nums sm:block">{i + 1}</span>
            <div className="min-w-0">
              <h3 className="text-xl font-medium tracking-tight [overflow-wrap:anywhere]">{task.title}</h3>
              <p className="mt-1.5 max-w-2xl text-dim [overflow-wrap:anywhere]">{task.summary}</p>
              <dl className="mt-5 max-w-2xl space-y-2 text-sm">
                <Detail label="Scope">{task.scope}</Detail>
                <Detail label="Inputs">{task.inputs}</Detail>
                <Detail label="Deliverable">{task.deliverable}</Detail>
              </dl>
              {(text || link || note) && (
                <dl className="mt-5 max-w-2xl space-y-2 bg-panel px-4 py-3 text-sm">
                  <Detail label="Delivered">{text}</Detail>
                  <Detail label="Link">
                    {link && (
                      <a href={link} target="_blank" rel="noreferrer" className="break-all text-lilac underline underline-offset-4 hover:text-paper">
                        {link}
                      </a>
                    )}
                  </Detail>
                  <Detail label="Client's note">{note}</Detail>
                </dl>
              )}
              {action && <div className="mt-5 max-w-2xl">{action}</div>}
            </div>
            <div className="flex items-center justify-between gap-4 max-sm:order-first sm:flex-col sm:items-end sm:justify-start">
              <span className="text-xl font-medium tabular-nums">{formatMoney(task.price)}</span>
              <div className="flex flex-col items-end gap-1">
                {showStatus && <StatusBadge status={task.status} />}
                {isHeld?.(task) && <span className="text-sm text-dim">Money held</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
