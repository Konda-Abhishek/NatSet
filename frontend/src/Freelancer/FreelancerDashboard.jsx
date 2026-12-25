import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { LAPTOP } from "../components/pixels";
import ProjectList from "../components/ProjectList";
import StatCards from "../components/StatCards";
import { Button, EmptyState, ErrorText, Loading, PageHeader } from "../components/ui";

export default function FreelancerDashboard() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProjects() {
      try {
        const mine = await apiFetch("/projects/mine");
        setProjects(mine.filter((p) => p.projectStatus !== "completed"));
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
        title={`Hello, ${localStorage.getItem("loggedInUser") || "there"}`}
        action={projects?.length > 0 && <Button to="/freelancer/projects" arrow>Find work</Button>}
      >
        Here's what you're working on.
      </PageHeader>
      <StatCards paidLabel="Earned" />
      <h2 className="border-b px-5 py-6 text-2xl font-medium tracking-tight sm:px-10">Current projects</h2>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {!projects && !error && <Loading label="Loading projects" />}
      {projects?.length === 0 && (
        <EmptyState
          art={LAPTOP}
          title="Nothing on your desk"
          action={<Button to="/freelancer/projects" arrow>Find work</Button>}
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
