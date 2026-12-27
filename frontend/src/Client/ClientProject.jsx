import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { openCheckout } from "../checkout";
import CalendarButton from "../components/CalendarButton";
import { heldTotal, moneyOf, needsFunding } from "../funding";
import { formatDate, formatMoney, sumPrices } from "../format";
import ProjectMessages from "../components/ProjectMessages";
import ReceiptLink from "../components/ReceiptLink";
import { StatGrid } from "../components/StatCards";
import TaskList from "../components/TaskList";
import Timeline from "../components/Timeline";
import WorkCheck from "../components/WorkCheck";
import {
  Button,
  ConfirmButton,
  ErrorText,
  Loading,
  PageHeader,
  ProgressBlocks,
  StatusBadge,
} from "../components/ui";

// The same project as a fresh plan, to edit and post again.
const toPlan = ({ title, prompt, tasks }) => ({
  title,
  prompt: prompt || "",
  dueDate: "",
  tasks: tasks.map((task, i) => ({
    id: i + 1,
    title: task.title,
    summary: task.summary || "",
    scope: task.scope || "",
    inputs: task.inputs || "",
    deliverable: task.deliverable || "",
    price: task.price || 0,
  })),
});

function ClientProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [freelancer, setFreelancer] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState({});
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    async function fetchProject() {
      try {
        const data = await apiFetch(`/projects/${id}`);
        setProject(data);
        if (data.freelancerId) {
          setFreelancer(await apiFetch(`/auth/users/${data.freelancerId}`));
        }
      } catch (error) {
        console.error("Failed to fetch project:", error);
        setError(error.message);
      }
    }
    fetchProject();
  }, [id]);

  const reviewTask = async (taskId, status) => {
    setError("");
    try {
      setProject(
        await apiFetch(`/projects/${id}`, {
          method: "PATCH",
          body: { taskId, status, note: notes[taskId] },
        }),
      );
    } catch (error) {
      setError(error.message);
    }
  };

  // Refunds money or extends a review; both answer with the project.
  const act = async (taskId, action) => {
    setError("");
    try {
      setProject(await apiFetch(`/projects/${id}/tasks/${taskId}/${action}`, { method: "POST" }));
    } catch (error) {
      setError(error.message);
    }
  };

  // Sets the money aside, and approves right away when the work is already in.
  const payForTask = async (taskId, approve) => {
    const path = `/projects/${id}/tasks/${taskId}/payment`;
    setError("");
    setIsPaying(true);
    try {
      let result = await apiFetch(path, { method: "POST" });
      if (result.order) {
        const payment = await openCheckout(result.order);
        if (!payment) return;
        result = await apiFetch(`${path}/confirm`, { method: "POST", body: payment });
      }
      setProject(result.project);
      if (approve) await reviewTask(taskId, "approved");
    } catch (error) {
      setError(error.message);
    } finally {
      setIsPaying(false);
    }
  };

  const leaveWith = async (path, method) => {
    try {
      await apiFetch(path, { method });
      navigate("/client/projects");
    } catch (error) {
      setError(error.message);
    }
  };

  const handleRate = async (rating) => {
    setError("");
    try {
      await apiFetch(`/projects/${id}/rating`, {
        method: "PATCH",
        body: { rating },
      });
      setProject({ ...project, rating });
      setFreelancer(await apiFetch(`/auth/users/${project.freelancerId}`));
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
  const paid = project.payouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);
  const freelancerName = freelancer?.name || "Freelancer";

  const held = heldTotal(project);

  const renderFunding = (task) => {
    if (needsFunding(project, task))
      return (
        <div className="space-y-3">
          <Button small disabled={isPaying} onClick={() => payForTask(task.id)}>
            Set aside {formatMoney(task.price)}
          </Button>
          <p className="text-sm text-dim">
            Work can start once the money is held. It&apos;s released when you approve. Test mode, no real money moves.
          </p>
        </div>
      );
    if (moneyOf(project, task) === "refunding")
      return (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">The refund didn&apos;t finish.</p>
          <Button variant="secondary" small onClick={() => act(task.id, "refund")}>Try again</Button>
        </div>
      );
    if (moneyOf(project, task) === "held" && task.status === "not_started")
      return (
        <ConfirmButton
          label="Get refund"
          question="The freelancer can't start this task without the money."
          confirmLabel="Refund"
          onConfirm={() => act(task.id, "refund")}
        />
      );
    return null;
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
          ["Paid", formatMoney(paid), `of ${formatMoney(sumPrices(tasks))}${held ? `, ${formatMoney(held)} held` : ""}`],
          [
            "Freelancer",
            freelancer?.name || (project.freelancerId ? "–" : "None yet"),
            freelancer &&
              (freelancer.rating
                ? `Rated ${freelancer.rating} of 5 (${freelancer.ratingCount})`
                : "No ratings yet"),
          ],
          [
            "Due",
            formatDate(project.dueDate),
            project.dueDate ? <CalendarButton project={project} /> : `Posted ${formatDate(project.createdAt)}`,
          ],
        ]}
      />

      {projectStatus === "completed" && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b px-5 py-6 sm:px-10">
          <p className="font-medium">Rate {freelancerName}</p>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => handleRate(star)}
                aria-label={`${star} out of 5`}
                aria-pressed={star === project.rating}
                className={`size-9 font-medium transition-colors ${star <= (project.rating || 0) ? "bg-lilac text-ink" : "bg-panel text-dim hover:bg-lilac hover:text-ink"}`}
              >
                {star}
              </button>
            ))}
          </div>
        </div>
      )}

      <ErrorText className="m-5 sm:m-10">{error}</ErrorText>

      <TaskList
        tasks={tasks}
        isHeld={(task) => moneyOf(project, task) === "held"}
        renderAction={(task) =>
          task.status === "approved" ? (
            <ReceiptLink project={project} task={task} />
          ) : task.status !== "submitted" ? (
            renderFunding(task)
          ) : (
            <div className="space-y-4">
              {project.checksWork && (
                <WorkCheck
                  projectId={id}
                  task={task}
                  onChecked={setProject}
                  onUseNote={(note) => setNotes({ ...notes, [task.id]: note })}
                />
              )}
              <label className="block">
                <span className="label">What needs to change? (only to send it back)</span>
                <textarea
                  rows={3}
                  value={notes[task.id] || ""}
                  onChange={(e) => setNotes({ ...notes, [task.id]: e.target.value })}
                  className="field"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {needsFunding(project, task) ? (
                  <Button small disabled={isPaying} onClick={() => payForTask(task.id, true)}>
                    Pay {formatMoney(task.price)} and approve
                  </Button>
                ) : (
                  <Button small onClick={() => reviewTask(task.id, "approved")}>
                    {moneyOf(project, task) === "held" ? `Approve and release ${formatMoney(task.price)}` : "Approve"}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  small
                  disabled={isPaying || !notes[task.id]?.trim()}
                  onClick={() => reviewTask(task.id, "rejected")}
                >
                  Send back
                </Button>
              </div>
              {task.submission.reviewBy && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-dim">
                  <p>Accepted automatically on {formatDate(task.submission.reviewBy)} if you don&apos;t reply.</p>
                  {!task.submission.extended && (
                    <button type="button" onClick={() => act(task.id, "extend")} className="underline underline-offset-4 hover:text-lilac">
                      Take {project.reviewExtraDays} more days
                    </button>
                  )}
                </div>
              )}
              {needsFunding(project, task) && (
                <p className="text-sm text-dim">Payments are in test mode. No real money moves.</p>
              )}
            </div>
          )
        }
      />

      {project.freelancerId && (
        <ProjectMessages projectId={id} otherName={freelancerName} />
      )}
      <Timeline project={project} />

      <div className="flex flex-wrap items-center gap-3 px-5 py-8 sm:px-10">
        <Button variant="secondary" small to="/client/new" state={{ repeat: toPlan(project) }}>
          Repeat project
        </Button>
        {projectStatus === "open" && approved === 0 && (
          <ConfirmButton
            label="Delete project"
            question={held ? "Delete this project and refund the money? This cannot be undone." : "Delete this project? This cannot be undone."}
            confirmLabel="Delete"
            onConfirm={() => leaveWith(`/projects/${id}`, "DELETE")}
          />
        )}
        {projectStatus === "assigned" && (
          <ConfirmButton
            label="Remove freelancer and reopen"
            question="Paid tasks stay paid and the rest reopen for someone else. Held money stays with its task."
            confirmLabel="Remove freelancer"
            onConfirm={() => leaveWith(`/projects/${id}/release`, "PATCH")}
          />
        )}
      </div>
    </>
  );
}

export default ClientProject;
