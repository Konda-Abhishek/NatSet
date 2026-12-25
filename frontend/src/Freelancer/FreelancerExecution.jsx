import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { formatDate, formatMoney, projectTotals } from "../format";
import ProjectMessages from "../components/ProjectMessages";
import { StatGrid } from "../components/StatCards";
import TaskList from "../components/TaskList";
import {
  Button,
  ConfirmButton,
  ErrorText,
  PageHeader,
  Pending,
  ProgressBlocks,
  StatusBadge,
} from "../components/ui";
import { useFetched } from "../useFetched";

function FreelancerExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: project, setData: setProject, error, setError } = useFetched(`/projects/${id}`);
  const [work, setWork] = useState({});

  const handleTaskAction = async (taskId, status) => {
    setError("");
    try {
      setProject(
        await apiFetch(`/projects/${id}`, {
          method: "PATCH",
          body:
            status === "submitted"
              ? { taskId, status, ...work[taskId] }
              : { taskId, status },
        }),
      );
    } catch (error) {
      setError(error.message);
    }
  };

  const updateWork = (taskId, field, value) =>
    setWork({ ...work, [taskId]: { ...work[taskId], [field]: value } });

  const handleLeave = async () => {
    try {
      await apiFetch(`/projects/${id}/release`, { method: "PATCH" });
      navigate("/freelancer/mine");
    } catch (error) {
      setError(error.message);
    }
  };

  if (!project) return <Pending error={error} label="Loading project" />;

  const { tasks, projectStatus } = project;
  const { approved, paid, value } = projectTotals(project);

  const renderAction = (task) => {
    if (task.status === "not_started" || task.status === "rejected")
      return (
        <Button small onClick={() => handleTaskAction(task.id, "in_progress")}>
          {task.status === "rejected" ? "Resume task" : "Start task"}
        </Button>
      );
    if (task.status !== "in_progress") return null;
    return (
      <div className="space-y-4">
        <label className="block">
          <span className="label">What are you delivering?</span>
          <textarea rows={2} value={work[task.id]?.text || ""} onChange={(e) => updateWork(task.id, "text", e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="label">Link to your work</span>
          <input type="url" value={work[task.id]?.link || ""} onChange={(e) => updateWork(task.id, "link", e.target.value)} placeholder="https://" className="field" />
        </label>
        <Button small onClick={() => handleTaskAction(task.id, "submitted")}>
          Submit for review
        </Button>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title={project.title}
        action={<StatusBadge status={projectStatus} kind="project" />}
      >
        {project.prompt}
      </PageHeader>
      <ProgressBlocks tasks={tasks} className="mx-5 h-5 gap-1 sm:mx-10" />
      <StatGrid
        cells={[
          ["Approved", `${approved} of ${tasks.length}`, "tasks"],
          ["Earned", formatMoney(paid), `of ${formatMoney(value)}`],
          ["Due", formatDate(project.dueDate)],
        ]}
      />
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      <TaskList tasks={tasks} renderAction={renderAction} />
      <ProjectMessages projectId={id} otherName="Client" />
      {projectStatus === "assigned" && (
        <div className="px-5 py-8 sm:px-10">
          <ConfirmButton
            label="Leave project"
            question="Paid tasks stay yours, and unfinished work is cleared."
            confirmLabel="Leave"
            onConfirm={handleLeave}
          />
        </div>
      )}
    </>
  );
}

export default FreelancerExecution;
