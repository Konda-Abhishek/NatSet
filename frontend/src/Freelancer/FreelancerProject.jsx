import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { FOLDER, LAPTOP } from "../components/pixels";
import ProjectList from "../components/ProjectList";
import { Button, EmptyState, ErrorText, Loading, PageHeader } from "../components/ui";

const NO_FILTERS = { q: "", min: "", max: "", sort: "newest", saved: false };
const TYPING_PAUSE_MS = 300;

function FreelancerProject({ mine = false }) {
  const [projects, setProjects] = useState(null);
  const [totals, setTotals] = useState({ projects: 0, tasks: 0, pages: 1 });
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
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
  const isFiltered = Boolean(filters.q || filters.min || filters.max || filters.saved);

  const count = (amount, name) => `${amount} ${name}${amount === 1 ? "" : "s"}`;

  return (
    <>
      <PageHeader title={mine ? "My projects" : "Find work"}>
        {projects
          ? `${count(totals.projects, "project")}, ${count(totals.tasks, "task")}`
          : mine
            ? "Projects you have taken."
            : "Open projects you can take."}
      </PageHeader>

      {!mine && (
        <div className="grid grid-cols-2 gap-3 border-b px-5 py-6 sm:px-10 md:grid-cols-[1fr_8rem_8rem_11rem_auto]">
          <input name="q" value={filters.q} onChange={changeFilter} placeholder="Search projects" aria-label="Search projects" className="field col-span-2 md:col-span-1" />
          <input name="min" type="number" min="0" value={filters.min} onChange={changeFilter} placeholder="Min value" aria-label="Minimum value" className="field" />
          <input name="max" type="number" min="0" value={filters.max} onChange={changeFilter} placeholder="Max value" aria-label="Maximum value" className="field" />
          <select name="sort" value={filters.sort} onChange={changeFilter} aria-label="Sort projects" className="field col-span-2 md:col-span-1">
            <option value="newest">Newest</option>
            <option value="highest">Highest value</option>
            <option value="due">Due soonest</option>
          </select>
          <label className="field col-span-2 flex cursor-pointer items-center gap-2.5 md:col-span-1">
            <input
              type="checkbox"
              checked={filters.saved}
              onChange={(e) => { setFilters({ ...filters, saved: e.target.checked }); setPage(1); }}
              className="size-4 accent-violet"
            />
            Saved only
          </label>
        </div>
      )}
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {!projects && !error && <Loading label="Loading projects" />}

      {projects?.length === 0 &&
        (mine ? (
          <EmptyState
            art={LAPTOP}
            title="Nothing taken yet"
            action={<Button to="/freelancer/projects" arrow>Find work</Button>}
          >
            Projects you take will show up here.
          </EmptyState>
        ) : (
          <EmptyState
            art={FOLDER}
            title={isFiltered ? "No matching projects" : "No open projects"}
            action={
              isFiltered && (
                <Button variant="secondary" onClick={() => { setFilters(NO_FILTERS); setPage(1); }}>
                  Clear filters
                </Button>
              )
            }
          >
            {isFiltered
              ? filters.saved
                ? "Projects you save show up here until someone takes them."
                : "Try a different search or value range."
              : "New projects show up here as soon as clients post them."}
          </EmptyState>
        ))}

      {projects?.length > 0 && (
        <ProjectList
          projects={projects}
          linkTo={(project) =>
            `/freelancer/${mine ? "execution" : "projects"}/${project._id}`
          }
        />
      )}

      {totals.pages > 1 && (
        <div className="flex items-center justify-between gap-4 px-5 py-8 sm:px-10">
          <Button variant="secondary" small onClick={() => setPage(page - 1)} disabled={page <= 1}>
            Previous
          </Button>
          <span className="text-sm text-dim tabular-nums">
            Page {page} of {totals.pages}
          </span>
          <Button variant="secondary" small onClick={() => setPage(page + 1)} disabled={page >= totals.pages}>
            Next
          </Button>
        </div>
      )}
    </>
  );
}

export default FreelancerProject;
