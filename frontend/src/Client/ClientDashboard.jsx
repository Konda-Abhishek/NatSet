import { Link } from "react-router-dom";
import ProjectList from "../components/ProjectList";
import StatCards from "../components/StatCards";
import { Button, EmptyState, PageHeader, Pending } from "../components/ui";
import { useFetched } from "../useFetched";

const RECENT = 4;

function ClientDashboard() {
  const { data: projects, error } = useFetched("/projects");

  return (
    <>
      <PageHeader title="Dashboard" action={<Button to="/client/new">New project</Button>} />
      <StatCards paidLabel="Paid out" showOpen />
      <div className="flex items-baseline justify-between gap-4 px-5 pt-12 pb-3 sm:px-10">
        <h2 className="section-title">Recent projects</h2>
        {projects?.length > RECENT && (
          <Link to="/client/projects" className="text-dim link">
            See all {projects.length}
          </Link>
        )}
      </div>
      {!projects && <Pending error={error} label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState title="No projects yet">
          Describe a goal and a budget, and NatSet will turn it into a plan.
        </EmptyState>
      )}
      {projects?.length > 0 && (
        <ProjectList
          projects={projects.slice(0, RECENT)}
          linkTo={(project) => `/client/projects/${project._id}`}
        />
      )}
    </>
  );
}

export default ClientDashboard;
