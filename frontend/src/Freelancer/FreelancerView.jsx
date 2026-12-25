import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { StatGrid } from "../components/StatCards";
import TaskList from "../components/TaskList";
import { Button, ErrorText, PageHeader, Pending } from "../components/ui";
import { formatDate, formatMoney, sumPrices } from "../format";
import { useFetched } from "../useFetched";

function FreelancerView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: project, error, setError } = useFetched(`/projects/${id}`);

  const handleTakeProject = async () => {
    try {
      await apiFetch(`/projects/${id}/assign`, { method: "PATCH" });
      navigate(`/freelancer/execution/${id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  if (!project) return <Pending error={error} label="Loading project" />;

  // Tasks approved before the project reopened are already paid for.
  const remaining = project.tasks.filter((task) => task.status !== "approved");

  return (
    <>
      <PageHeader
        title={project.title}
        action={<Button onClick={handleTakeProject}>Take project</Button>}
      >
        {project.prompt}
      </PageHeader>
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      <StatGrid
        cells={[
          ["Value", formatMoney(sumPrices(remaining))],
          ["Tasks to do", remaining.length],
          ["Due", formatDate(project.dueDate)],
        ]}
      />
      <TaskList
        tasks={project.tasks}
        showStatus={remaining.length < project.tasks.length}
      />
    </>
  );
}

export default FreelancerView;
