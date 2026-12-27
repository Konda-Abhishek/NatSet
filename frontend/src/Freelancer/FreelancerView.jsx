import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { StatGrid } from "../components/StatCards";
import TaskList from "../components/TaskList";
import UserReviews from "../components/UserReviews";
import { Button, ErrorText, Loading, PageHeader } from "../components/ui";
import { moneyOf } from "../funding";
import { formatDate, formatMoney, sumPrices, ratingText } from "../format";

function FreelancerView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProject() {
      try {
        const data = await apiFetch(`/projects/${id}`);
        setProject(data);
        setClient(await apiFetch(`/auth/users/${data.clientId}`));
      } catch (error) {
        console.error("Failed to fetch project:", error);
        setError(error.message);
      }
    }

    fetchProject();
  }, [id]);

  const handleTakeProject = async () => {
    try {
      await apiFetch(`/projects/${id}/assign`, { method: "PATCH" });
      navigate(`/freelancer/execution/${id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  const toggleSaved = async () => {
    setError("");
    try {
      const { saved } = await apiFetch(`/projects/${id}/save`, {
        method: project.saved ? "DELETE" : "PUT",
      });
      setProject({ ...project, saved });
    } catch (error) {
      setError(error.message);
    }
  };

  if (!project) {
    return error ? (
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
    ) : (
      <Loading label="Loading project" />
    );
  }

  // Tasks approved before the project reopened are already paid for.
  const remaining = project.tasks.filter((task) => task.status !== "approved");

  return (
    <>
      <PageHeader
        title={project.title}
        action={
          <div className="flex flex-wrap gap-3">
            <Button arrow onClick={handleTakeProject}>Take project</Button>
            {project.saved !== undefined && (
              <Button variant="secondary" onClick={toggleSaved}>
                {project.saved ? "Remove from saved" : "Save for later"}
              </Button>
            )}
          </div>
        }
      >
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">{project.prompt}</p>
      </PageHeader>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      <StatGrid
        cells={[
          ["Value", formatMoney(sumPrices(remaining))],
          ["Tasks to do", remaining.length],
          ["Client", client?.name || "–", client && ratingText(client)],
          ["Due", formatDate(project.dueDate)],
        ]}
      />
      <TaskList
        tasks={project.tasks}
        isHeld={(task) => moneyOf(project, task) === "held"}
        showStatus={remaining.length < project.tasks.length}
      />
      {client?.reviews.length > 0 && (
        <UserReviews user={client} title={`About ${client.name}`} />
      )}
    </>
  );
}

export default FreelancerView;
