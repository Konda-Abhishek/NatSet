import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { heldTotal, moneyOf, needsFunding } from "../funding";
import { formatDate, formatMoney, sumPrices, ratingText } from "../format";
import ProjectMessages from "../components/ProjectMessages";
import CalendarButton from "../components/CalendarButton";
import ReceiptLink from "../components/ReceiptLink";
import { StatGrid } from "../components/StatCards";
import ProjectReviews from "../components/ProjectReviews";
import TaskList from "../components/TaskList";
import Timeline from "../components/Timeline";
import {
  Button,
  ConfirmButton,
  ErrorText,
  Loading,
  PageHeader,
  ProgressBlocks,
  StatusBadge,
} from "../components/ui";

function FreelancerExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [client, setClient] = useState(null);
  const [error, setError] = useState("");
  const [work, setWork] = useState({});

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

  if (!project) {
    return error ? (
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
    ) : (
      <Loading label="Loading project" />
    );
  }

  const { tasks, projectStatus } = project;
  const approved = tasks.filter((t) => t.status === "approved").length;
  const earned = project.payouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const held = heldTotal(project);

  const renderAction = (task) => {
    if (task.status === "approved") return <ReceiptLink project={project} task={task} />;
    if (task.status === "not_started" || task.status === "rejected") {
      if (needsFunding(project, task) || moneyOf(project, task) === "refunding")
        return (
          <p className="text-sm text-dim">
            You can start once the client sets aside {formatMoney(task.price)} for this task.
          </p>
        );
      return (
        <Button small onClick={() => handleTaskAction(task.id, "in_progress")}>
          {task.status === "rejected" ? "Resume task" : "Start task"}
        </Button>
      );
    }
    if (task.status === "submitted" && task.submission.reviewBy)
      return (
        <p className="text-sm text-dim">
          Accepted automatically on {formatDate(task.submission.reviewBy)} if the client doesn&apos;t reply.
        </p>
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
        {project.checksWork && (
          <p className="text-sm text-dim">
            An AI compares your note with the task to help the client review it, so say what you finished.
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title={project.title}
        action={<StatusBadge status={projectStatus} kind="project" />}
      >
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">{project.prompt}</p>
      </PageHeader>
      <ProgressBlocks tasks={tasks} className="h-3 gap-px" />
      <StatGrid
        cells={[
          ["Approved", `${approved} of ${tasks.length}`, "tasks"],
          ["Earned", formatMoney(earned), `of ${formatMoney(sumPrices(tasks))}${held ? `, ${formatMoney(held)} held` : ""}`],
          ["Client", client?.name || "–", client && ratingText(client)],
          ["Due", formatDate(project.dueDate), <CalendarButton key="calendar" project={project} />],
        ]}
      />
      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>
      {projectStatus === "completed" && (
        <ProjectReviews projectId={id} otherName={client?.name || "the client"} />
      )}
      <TaskList tasks={tasks} isHeld={(task) => moneyOf(project, task) === "held"} renderAction={renderAction} />
      <ProjectMessages projectId={id} otherName={client?.name || "Client"} />
      <Timeline project={project} />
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
