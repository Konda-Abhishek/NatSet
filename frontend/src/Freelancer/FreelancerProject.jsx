import React, { useEffect } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { STATUS_LABELS, formatDate, formatMoney } from "../format";


const FIELD =
  "px-3 py-2 rounded-xl bg-[#0B1020] border border-purple-500/20 text-white text-sm focus:outline-none focus:border-purple-500/50";

const NO_FILTERS = { q: "", min: "", max: "", sort: "newest" };
const TYPING_PAUSE_MS = 300;

function FreelancerProject({ mine = false }) {
  const [projects, setProjects] = useState([]);
  const [totals, setTotals] = useState({ projects: 0, tasks: 0, pages: 1 });
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loggedInUser] = useState(localStorage.getItem("loggedInUser"));
  const Navigate = useNavigate();
  useEffect(() => {
    let stale = false;
    async function fetchProjects() {
      try {
        if (mine) {
          const data = await apiFetch("/projects/mine");
          if (stale) return;
          setProjects(data);
          setTotals({
            projects: data.length,
            tasks: data.reduce((sum, p) => sum + p.tasks.length, 0),
            pages: 1,
          });
        } else {
          const query = new URLSearchParams({ ...filters, page });
          const data = await apiFetch(`/projects/available?${query}`);
          if (stale) return;
          setProjects(data.projects);
          setTotals({
            projects: data.total,
            tasks: data.totalTasks,
            pages: data.pages,
          });
        }
        setError("");
      } catch (error) {
        console.error("Failed to fetch projects:", error);
        if (!stale) setError(error.message);
      }
    }
    // Wait for a pause in typing, and ignore replies to older searches.
    const timer = setTimeout(fetchProjects, TYPING_PAUSE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [mine, filters, page]);

  const changeFilter = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1);
  };
  const isFiltered = Boolean(filters.q || filters.min || filters.max);

  return (
    <div className="min-h-screen bg-[#070B1A] text-white p-8">
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-5xl font-bold">{mine ? "My Projects" : "Current Projects"}</h1>

          <p className="text-zinc-400 mt-2">
            {mine
              ? "Projects you have claimed."
              : "Browse available projects and start earning."}
          </p>
        </div>

        <div className="text-lg">
          Welcome,{" "}
          <span className="font-semibold text-purple-400">{loggedInUser}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <div className="rounded-3xl border border-purple-500/10 bg-[#0B1020]/70 backdrop-blur-md p-6">
          <p className="text-zinc-400">{mine ? "Claimed Projects" : "Available Projects"}</p>
          <h2 className="text-4xl font-bold mt-2">{totals.projects}</h2>
        </div>

        <div className="rounded-3xl border border-purple-500/10 bg-[#0B1020]/70 backdrop-blur-md p-6">
          <p className="text-zinc-400">{mine ? "Total Tasks" : "Potential Tasks"}</p>
          <h2 className="text-4xl font-bold mt-2">
            {totals.tasks}
          </h2>
        </div>
      </div>

      {!mine && (
        <div className="flex flex-wrap gap-3 mb-8">
          <input
            name="q"
            value={filters.q}
            onChange={changeFilter}
            placeholder="Search projects"
            aria-label="Search projects"
            className={`${FIELD} flex-1 min-w-48`}
          />
          <input
            name="min"
            type="number"
            min="0"
            value={filters.min}
            onChange={changeFilter}
            placeholder="Min value"
            aria-label="Minimum value"
            className={`${FIELD} w-32`}
          />
          <input
            name="max"
            type="number"
            min="0"
            value={filters.max}
            onChange={changeFilter}
            placeholder="Max value"
            aria-label="Maximum value"
            className={`${FIELD} w-32`}
          />
          <select
            name="sort"
            value={filters.sort}
            onChange={changeFilter}
            aria-label="Sort projects"
            className={FIELD}
          >
            <option value="newest">Newest</option>
            <option value="highest">Highest value</option>
            <option value="due">Due soonest</option>
          </select>
        </div>
      )}
      {error && <p className="text-red-400 mb-6">{error}</p>}

      {projects.length === 0 ? (
        <div className="rounded-3xl border border-purple-500/10 bg-[#0B1020]/70 backdrop-blur-md p-20 text-center">
          <div className="w-24 h-24 mx-auto rounded-full bg-purple-600/10 flex items-center justify-center mb-8">
            <span className="text-4xl">📁</span>
          </div>

          <h2 className="text-4xl font-bold">
            {mine
              ? "Nothing assigned yet"
              : isFiltered
                ? "No matching projects"
                : "No open projects"}
          </h2>

          <p className="text-zinc-400 mt-4">
            {mine
              ? "Projects you claim will appear here."
              : isFiltered
                ? "Try a different search or value range."
                : "New opportunities will appear here once projects become available."}
          </p>
        </div>
      ) : (
        <div className="grid xl:grid-cols-3 lg:grid-cols-2 gap-8">
          {projects.map((project) => (
            <div
              key={project._id}
              className="
                rounded-3xl
                overflow-hidden
                border
                border-purple-500/10
                bg-[#0B1020]/70
                backdrop-blur-md
                hover:border-purple-500/30
                transition-all
                duration-300
                "
            >
              {/* Project Header */}
              <div className="p-6 border-b border-purple-500/10">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">{project.title}</h2>

                  <span className="px-3 py-1 rounded-full bg-purple-600/20 text-purple-300 text-sm">
                    {STATUS_LABELS[project.projectStatus]}
                  </span>
                </div>

                <p className="mt-4 text-zinc-400 line-clamp-3">
                  {project.prompt}
                </p>

                <div className="flex gap-3 mt-5">
                  <span className="px-3 py-1 rounded-full bg-zinc-800 text-zinc-300 text-sm">
                    {project.tasks.length} Tasks
                  </span>

                  {project.dueDate && (
                    <span className="px-3 py-1 rounded-full bg-zinc-800 text-zinc-300 text-sm">
                      Due {formatDate(project.dueDate)}
                    </span>
                  )}

                  <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-sm">
                    {formatMoney(
                      project.value ??
                        project.tasks.reduce((sum, task) => sum + task.price, 0),
                    )}
                  </span>
                </div>
              </div>

              {/* Tasks */}
              <div className="p-5">
                <div className="space-y-3">
                  {project.tasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      className="
        bg-[#131A2D]
        border border-purple-500/10
        rounded-xl
        p-4
        hover:border-purple-500/30
        hover:bg-[#171F35]
        transition-all
        cursor-pointer
      "
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="font-medium text-purple-300 text-sm">
                          {task.title}
                        </h3>

                        <span className="text-green-400 font-semibold">
                          {formatMoney(task.price)}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-400 mt-2 line-clamp-2">
                        {task.summary}
                      </p>
                    </div>
                  ))}
                </div>

                {project.tasks.length > 3 && (
                  <div className="mt-4 text-center">
                    <span className="text-purple-400 text-sm">
                      +{project.tasks.length - 3} more tasks
                    </span>
                  </div>
                )}

                <button
                  onClick={() =>
                    Navigate(
                      `/freelancer/${mine ? "execution" : "projects"}/${project._id}`,
                    )
                  }
                  className="
    w-full mt-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 transition-all font-medium">
                  View Project
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totals.pages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-10 text-sm">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-zinc-400">
            Page {page} of {totals.pages}
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= totals.pages}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default FreelancerProject;
