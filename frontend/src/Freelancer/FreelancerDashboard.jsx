import ProjectList from "../components/ProjectList";
import StatCards from "../components/StatCards";
import { Button, EmptyState, PageHeader, Pending } from "../components/ui";
import { useFetched } from "../useFetched";

export default function FreelancerDashboard() {
  const { data, error } = useFetched("/projects/mine");
  const projects = data?.filter((project) => project.projectStatus !== "completed");

  return (
    <>
      <PageHeader
        title="Dashboard"
        action={projects?.length > 0 && <Button to="/freelancer/projects">Find work</Button>}
      />
      <StatCards paidLabel="Earned" />
      <h2 className="section-title px-5 pt-12 pb-3 sm:px-10">Current projects</h2>
      {!projects && <Pending error={error} label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState
          title="No current projects"
          action={<Button to="/freelancer/projects">Find work</Button>}
        >
          Take an open project and it will show up here.
        </EmptyState>
      )}
      {projects?.length > 0 && (
        <ProjectList
          projects={projects}
          linkTo={(project) => `/freelancer/execution/${project._id}`}
        />
      )}
    </>
  );
}
