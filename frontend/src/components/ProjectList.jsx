import { Link } from "react-router-dom";
import { formatDate, formatMoney, sumPrices } from "../format";
import { ProgressBlocks, StatusBadge } from "./ui";

// Rows of projects; `linkTo` turns a project into the page it opens.
export default function ProjectList({ projects, linkTo }) {
  return (
    <ul className="divide-y">
      {projects.map((project) => (
        <li key={project._id}>
          <Link
            to={linkTo(project)}
            className="group grid gap-x-12 gap-y-4 px-5 py-7 transition-colors hover:bg-panel sm:px-10 md:grid-cols-[1fr_17rem]"
          >
            <div className="min-w-0">
              <h3 className="text-xl font-bold decoration-2 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{project.title}</h3>
              <p className="mt-1 line-clamp-2 max-w-[65ch] text-dim [overflow-wrap:anywhere]">{project.prompt}</p>
            </div>
            <div>
              <p className="flex items-baseline justify-between gap-4">
                <StatusBadge status={project.projectStatus} kind="project" />
                <span className="text-xl font-bold tabular-nums">
                  {formatMoney(project.value ?? sumPrices(project.tasks))}
                </span>
              </p>
              <ProgressBlocks tasks={project.tasks} className="mt-2.5 h-3 gap-1" />
              <p className="mt-2 flex justify-between gap-4 text-sm text-dim">
                <span>{project.tasks.length} {project.tasks.length === 1 ? "task" : "tasks"}</span>
                {project.dueDate && <span>Due {formatDate(project.dueDate)}</span>}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
