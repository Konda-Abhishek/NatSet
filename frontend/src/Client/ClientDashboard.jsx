import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import { FOLDER } from "../components/pixels";
import ProjectList from "../components/ProjectList";
import StatCards from "../components/StatCards";
import { Button, EmptyState, ErrorText, Loading, PageHeader } from "../components/ui";

const RECENT = 4;

function ClientDashboard() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProjects() {
      try {
        setProjects(await apiFetch("/projects"));
      } catch (error) {
        setError(error.message);
      }
    }
    fetchProjects();
  }, []);

  return (
    <>
      <PageHeader
        title={`Hello, ${localStorage.getItem("loggedInUser") || "there"}`}
        action={<Button to="/client/new" arrow>New project</Button>}
      >
        Here's where your projects stand.
      </PageHeader>
      <StatCards paidLabel="Paid out" showOpen />
      <div className="flex items-baseline justify-between gap-4 border-b px-5 py-6 sm:px-10">
        <h2 className="text-2xl font-medium tracking-tight">Recent projects</h2>
        {projects?.length > RECENT && (
          <Link to="/client/projects" className="text-dim underline underline-offset-4 hover:text-lilac">
            See all {projects.length}
          </Link>
        )}
      </div>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {!projects && !error && <Loading label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState art={FOLDER} title="No projects yet">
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
