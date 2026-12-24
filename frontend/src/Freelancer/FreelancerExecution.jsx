import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { formatDate, formatMoney } from "../format";
import ProjectMessages from "../components/ProjectMessages";

function FreelancerExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [work, setWork] = useState({});

  useEffect(() => {
    async function fetchProject() {
      try {
        const data = await apiFetch(`/projects/${id}`);
        setProject(data);
        const initialTasks = data.tasks.map((task) => ({
          ...task,
          price: task.price || 0,
          status: task.status || "not_started",
        }));
        setTasks(initialTasks);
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
      const data = await apiFetch(`/projects/${id}`, {
        method: "PATCH",
        body:
          status === "submitted"
            ? { taskId, status, ...work[taskId] }
            : { taskId, status },
      });
      setProject(data);
      setTasks(data.tasks);
    } catch (error) {
      setError(error.message);
    }
  };

  const updateWork = (taskId, field, value) =>
    setWork({ ...work, [taskId]: { ...work[taskId], [field]: value } });

  const handleLeave = async () => {
    if (
      !window.confirm(
        "Leave this project? Paid tasks stay yours, unfinished work is cleared.",
      )
    )
      return;
    try {
      await apiFetch(`/projects/${id}/release`, { method: "PATCH" });
      navigate("/freelancer/mine");
    } catch (error) {
      setError(error.message);
    }
  };

  if (!project) {
    return <div className="text-white p-10">{error || "Loading project..."}</div>;
  }

  const completedTasks = tasks.filter((t) => t.status === "approved").length;
  const totalTasks = tasks.length;
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalValue = tasks.reduce((sum, t) => sum + t.price, 0);
  const paidPayouts = project.payouts.filter((p) => p.status === "paid");
  const earnedValue = paidPayouts.reduce((sum, p) => sum + p.amount, 0);
  const paidFor = (taskId) =>
    paidPayouts.find((p) => p.taskId === taskId)?.amount || 0;

  const getStatusStyle = (status) => {
    if (status === "submitted")
      return {
        bg: "bg-yellow-500/20",
        text: "text-yellow-400",
        border: "border-yellow-500/30",
        label: "Submitted",
      };
    if (status === "rejected")
      return {
        bg: "bg-red-500/20",
        text: "text-red-400",
        border: "border-red-500/30",
        label: "Rejected",
      };
    if (status === "approved")
      return {
        bg: "bg-green-500/20",
        text: "text-green-400",
        border: "border-green-500/30",
        label: "Approved",
      };
    if (status === "in_progress")
      return {
        bg: "bg-purple-500/20",
        text: "text-purple-400",
        border: "border-purple-500/30",
        label: "In Progress",
      };
    return {
      bg: "bg-white/5",
      text: "text-gray-400",
      border: "border-white/10",
      label: "Not Started",
    };
  };

  return (
    <div className="flex-1 p-10 text-white h-screen overflow-y-auto">
      <h1 className="text-4xl font-bold mb-2">{project.title}</h1>
      <p className="text-gray-400 mb-2">{project.prompt}</p>
      <p className="text-gray-500 text-sm mb-8">
        Due date: {formatDate(project.dueDate)}
      </p>

      {/* Stats Bar */}
      <div className="bg-[#111827] border border-white/10 rounded-xl p-5 mb-8 grid grid-cols-3 gap-6">
        <div>
          <p className="text-gray-400 text-sm mb-1">Progress</p>
          <p className="text-purple-400 text-2xl font-bold mb-2">
            {progressPercent}%
          </p>
          <div className="w-full bg-white/10 rounded-full h-1.5 mb-1">
            <div
              className="bg-purple-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-gray-500 text-xs">
            {completedTasks} of {totalTasks} tasks approved
          </p>
        </div>

        <div className="border-l border-white/10 pl-6">
          <p className="text-gray-400 text-sm mb-1">Earned / Total Value</p>
          <p className="text-2xl font-bold mb-2">
            <span className="text-green-400">{formatMoney(earnedValue)}</span>
            <span className="text-gray-400 text-lg"> / {formatMoney(totalValue)}</span>
          </p>
          <div className="w-full bg-white/10 rounded-full h-1.5 mb-1">
            <div
              className="bg-green-500 h-1.5 rounded-full transition-all duration-500"
              style={{
                width: `${totalValue > 0 ? Math.round((earnedValue / totalValue) * 100) : 0}%`,
              }}
            />
          </div>
          <p className="text-gray-500 text-xs">
            {totalValue > 0 ? Math.round((earnedValue / totalValue) * 100) : 0}%
            of total value earned
          </p>
        </div>

        <div className="border-l border-white/10 pl-6 flex items-center">
          <div>
            <p className="text-gray-400 text-sm mb-1">Status</p>
            <p className="text-white font-semibold">
              {completedTasks === totalTasks ? "✅ All Done" : "🔧 In Progress"}
            </p>
            <p className="text-gray-500 text-xs mt-1">
              {totalTasks - completedTasks} tasks remaining
            </p>
          </div>
        </div>
      </div>

      {/* Task Cards */}
      {error && <p className="text-red-400 mb-4">{error}</p>}
      <div className="space-y-4">
        {tasks.map((task) => {
          const statusStyle = getStatusStyle(task.status);
          const isCompleted = task.status === "approved";

          return (
            <div
              key={task.id}
              className={`bg-[#111827] border rounded-xl p-5 flex items-start gap-4 transition-all duration-300 ${
                isCompleted
                  ? "border-green-500/20 opacity-80"
                  : "border-white/10"
              }`}
            >
              
              <div
                className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                  isCompleted
                    ? "bg-green-500 border-green-500"
                    : "bg-transparent border-white/30"
                }`}
              >
                {isCompleted && (
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>

              
              <div className="flex-1 min-w-0">
                <h2
                  className={`text-lg font-semibold ${isCompleted ? "line-through text-gray-500" : "text-white"}`}
                >
                  {task.title}
                </h2>
                <p className="text-gray-400 mt-1 text-sm leading-relaxed">
                  {task.summary}
                </p>
                {task.scope && (
                  <p className="text-gray-400 text-sm mt-1">
                    <span className="text-white/50">Scope:</span> {task.scope}
                  </p>
                )}
                {task.inputs && (
                  <p className="text-gray-400 text-sm mt-1">
                    <span className="text-white/50">Inputs:</span> {task.inputs}
                  </p>
                )}
                <p className="mt-3 text-sm text-purple-400">
                  Deliverable: {task.deliverable}
                </p>
                {task.submission?.text && (
                  <p className="text-gray-300 text-sm mt-3">
                    <span className="text-white/50">Submission:</span>{" "}
                    {task.submission.text}
                  </p>
                )}
                {task.submission?.link && (
                  <a
                    href={task.submission.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-purple-400 text-sm mt-1 block break-all hover:underline"
                  >
                    {task.submission.link}
                  </a>
                )}
                {task.submission?.note && (
                  <p className="text-red-400 text-sm mt-1">
                    <span className="text-white/50">Client's note:</span>{" "}
                    {task.submission.note}
                  </p>
                )}
                {task.status === "in_progress" && (
                  <div className="mt-3 space-y-2">
                    <input
                      value={work[task.id]?.text || ""}
                      onChange={(e) =>
                        updateWork(task.id, "text", e.target.value)
                      }
                      placeholder="Describe what you're delivering"
                      className="w-full px-3 py-2 rounded-md bg-gray-900 border border-gray-600 text-white text-sm focus:outline-none focus:border-gray-400"
                    />
                    <input
                      value={work[task.id]?.link || ""}
                      onChange={(e) =>
                        updateWork(task.id, "link", e.target.value)
                      }
                      placeholder="Link to your work (https://...)"
                      className="w-full px-3 py-2 rounded-md bg-gray-900 border border-gray-600 text-white text-sm focus:outline-none focus:border-gray-400"
                    />
                  </div>
                )}
              </div>

              
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <p className="text-base font-semibold">
                  <span className="text-green-400">
                    {formatMoney(paidFor(task.id))}
                  </span>
                  <span className="text-gray-400"> / {formatMoney(task.price)}</span>
                </p>
                <span
                  className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                >
                  {isCompleted && (
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                  {!isCompleted && (
                    <div className="w-2 h-2 rounded-full bg-gray-500" />
                  )}
                  {statusStyle.label}
                </span>
                {!isCompleted && task.status !== "submitted" && (
                  <button
                    onClick={() =>
                      handleTaskAction(
                        task.id,
                        task.status === "in_progress"
                          ? "submitted"
                          : "in_progress",
                      )
                    }
                    className="mt-1 px-4 py-1.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-xs font-medium transition-all"
                  >
                    {task.status === "not_started"
                      ? "Start Task"
                      : task.status === "rejected"
                        ? "Resume Task"
                        : "Submit Task"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ProjectMessages projectId={id} otherName="Client" />

      {project.projectStatus === "assigned" && (
        <button
          onClick={handleLeave}
          className="mt-8 px-4 py-2 bg-white/10 hover:bg-red-600 rounded-lg text-sm font-medium transition-all"
        >
          Leave project
        </button>
      )}
    </div>
  );
}

export default FreelancerExecution;
