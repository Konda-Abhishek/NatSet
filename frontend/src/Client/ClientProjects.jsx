import { useState, useEffect } from "react";
import { apiFetch } from "../api";
import { FOLDER } from "../components/pixels";
import ProjectList from "../components/ProjectList";
import { Button, EmptyState, ErrorText, Loading, PageHeader } from "../components/ui";

function ClientProjects() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProjects() {
      try {
        setProjects(await apiFetch("/projects"));
      } catch (error) {
        console.error("Failed to fetch projects:", error);
        setError(error.message);
      }
    }
    fetchProjects();
  }, []);

  return (
    <>
      <PageHeader
        title="Projects"
        action={projects?.length > 0 && <Button to="/client/new" arrow>New project</Button>}
      >
        Everything you've posted.
      </PageHeader>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {!projects && !error && <Loading label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState
          art={FOLDER}
          title="No projects yet"
          action={<Button to="/client/new" arrow>Create one</Button>}
        >
          Describe a goal and a budget, and NatSet will turn it into a plan.
        </EmptyState>
      )}
      {projects?.length > 0 && (
        <ProjectList
          projects={projects}
          linkTo={(project) => `/client/projects/${project._id}`}
        />
      )}
    </>
  );
}

export default ClientProjects;
