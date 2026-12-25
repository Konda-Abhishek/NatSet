import ProjectList from "../components/ProjectList";
import { Button, EmptyState, PageHeader, Pending } from "../components/ui";
import { useFetched } from "../useFetched";

function ClientProjects() {
  const { data: projects, error } = useFetched("/projects");

  return (
    <>
      <PageHeader
        title="Projects"
        action={projects?.length > 0 && <Button to="/client/new">New project</Button>}
      />
      {!projects && <Pending error={error} label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState
          title="No projects yet"
          action={<Button to="/client/new">Create one</Button>}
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
