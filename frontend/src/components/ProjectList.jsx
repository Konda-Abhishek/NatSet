import { Link } from "react-router-dom";
import { formatDate, formatMoney, sumPrices } from "../format";
import { ARROW } from "./pixels";
import { Pixels, ProgressBlocks, StatusBadge } from "./ui";

// Rows of projects; `linkTo` turns a project into the page it opens.
export default function ProjectList({ projects, linkTo }) {
  return (
    <ul className="divide-y border-b">
      {projects.map((project) => (
        <li key={project._id}>
          <Link
            to={linkTo(project)}
            className="group grid gap-x-10 gap-y-5 px-5 py-7 transition-colors duration-200 hover:bg-panel sm:px-10 md:grid-cols-[1fr_15rem_auto] md:items-center"
          >
            <div className="min-w-0">
              <h3 className="text-xl font-medium tracking-tight [overflow-wrap:anywhere]">{project.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-dim [overflow-wrap:anywhere]">{project.prompt}</p>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-3">
                  <StatusBadge status={project.projectStatus} kind="project" />
                  {project.saved && <span className="text-sm text-lilac">Saved</span>}
                </span>
                <span className="font-medium tabular-nums">
                  {formatMoney(project.value ?? sumPrices(project.tasks))}
                </span>
              </div>
              <ProgressBlocks tasks={project.tasks} />
              <p className="flex justify-between gap-4 text-sm text-dim">
                <span>{project.tasks.length} {project.tasks.length === 1 ? "task" : "tasks"}</span>
                {project.dueDate && <span>Due {formatDate(project.dueDate)}</span>}
              </p>
            </div>
            <Pixels
              art={ARROW}
              className="hidden h-3.5 text-dim transition duration-200 group-hover:translate-x-1.5 group-hover:text-lilac md:block"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
