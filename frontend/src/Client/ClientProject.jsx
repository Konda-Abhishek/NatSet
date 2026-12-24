import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { STATUS_LABELS, formatDate, formatMoney } from "../format";
import ProjectMessages from "../components/ProjectMessages";

function ClientProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [freelancer, setFreelancer] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState({});

  useEffect(() => {
    async function fetchProject() {
      try {
        const data = await apiFetch(`/projects/${id}`);
        setProject(data);
        if (data.freelancerId) {
          setFreelancer(await apiFetch(`/auth/users/${data.freelancerId}`));
        }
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

  const reviewTask = async (taskId, status) => {
    setError("");
    try {
      const data = await apiFetch(`/projects/${id}`, {
        method: "PATCH",
        body: { taskId, status, note: notes[taskId] },
      });
      setProject(data);
      setTasks(data.tasks);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this project? This cannot be undone.")) return;
    try {
      await apiFetch(`/projects/${id}`, { method: "DELETE" });
      navigate("/client/projects");
    } catch (error) {
      setError(error.message);
    }
  };

  const handleRelease = async () => {
    if (
      !window.confirm(
        "Remove this freelancer? Paid tasks stay paid and the rest reopen for someone else.",
      )
    )
      return;
    try {
      await apiFetch(`/projects/${id}/release`, { method: "PATCH" });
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

  const freelancerData = freelancer || {
    name: "Unassigned",
    role: "No freelancer yet",
  };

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

  const getToggleStyle = (status) => {
    if (status === "approved") return "bg-green-500 border-green-500";
    if (status === "in_progress") return "bg-transparent border-purple-500";
    return "bg-transparent border-white/30";
  };

  return (
    <div className="flex-1 p-10 text-white h-screen overflow-y-auto">
      <h1 className="text-4xl font-bold mb-2">{project.title}</h1>
      <p className="text-gray-400 mb-8">{project.prompt}</p>

      <div className="bg-[#111827] border border-white/10 rounded-xl p-5 mb-8 grid grid-cols-2 2xl:grid-cols-5 gap-6">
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
          <p className="text-gray-400 text-sm mb-2">Assigned Freelancer</p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              {freelancerData.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)}
            </div>
            <div>
              <p className="font-semibold text-sm">{freelancerData.name}</p>
              <p className="text-gray-400 text-xs">{freelancerData.role}</p>
              {freelancer && (
                <p className="text-gray-400 text-xs mt-0.5">
                  {freelancer.rating ? (
                    <>
                      <span className="text-yellow-400">★</span>{" "}
                      {freelancer.rating} ({freelancer.ratingCount})
                    </>
                  ) : (
                    "No ratings yet"
                  )}
                </p>
              )}
            </div>
          </div>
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

        
        <div className="border-l border-white/10 pl-6 flex items-center gap-3">
          <div className="text-purple-400 text-2xl">📅</div>
          <div>
            <p className="text-gray-400 text-xs">Start Date</p>
            <p className="text-sm font-semibold mb-2">{formatDate(project.createdAt)}</p>
            <p className="text-gray-400 text-xs">Due Date</p>
            <p className="text-sm font-semibold">{formatDate(project.dueDate)}</p>
          </div>
        </div>

        
        <div className="border-l border-white/10 pl-6 flex items-center">
          <div>
            <p className="text-gray-400 text-xs mb-2">Project Status</p>
            <span
              className={`text-sm font-semibold px-3 py-1 rounded-full ${
                project.projectStatus === "completed"
                  ? "bg-green-500/20 text-green-400"
                  : project.projectStatus === "assigned"
                    ? "bg-purple-500/20 text-purple-400"
                    : "bg-white/5 text-gray-400"
              }`}
            >
              {STATUS_LABELS[project.projectStatus]}
            </span>
          </div>
        </div>
      </div>

    
      {project.projectStatus === "completed" && (
        <div className="mb-6 flex items-center gap-2">
          <span className="text-gray-400 text-sm">Rate {freelancerData.name}:</span>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => handleRate(star)}
              aria-label={`${star} out of 5`}
              className={`text-2xl ${star <= (project.rating || 0) ? "text-yellow-400" : "text-gray-600 hover:text-yellow-400"}`}
            >
              ★
            </button>
          ))}
        </div>
      )}
      {error && <p className="text-red-400 mb-4">{error}</p>}
      <div className="space-y-4">
        {tasks.map((task) => {
          const statusStyle = getStatusStyle(task.status);
          const toggleStyle = getToggleStyle(task.status);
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
                className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-200 ${toggleStyle}`}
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
                {task.status === "in_progress" && (
                  <div className="w-2 h-2 rounded-full bg-purple-400" />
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
                {task.status === "submitted" && (
                  <input
                    value={notes[task.id] || ""}
                    onChange={(e) =>
                      setNotes({ ...notes, [task.id]: e.target.value })
                    }
                    placeholder="What needs to change? (required to reject)"
                    className="mt-3 w-full px-3 py-2 rounded-md bg-gray-900 border border-gray-600 text-white text-sm focus:outline-none focus:border-gray-400"
                  />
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
                  {task.status === "in_progress" && (
                    <div className="w-2 h-2 rounded-full bg-purple-400" />
                  )}
                  {task.status === "not_started" && (
                    <div className="w-2 h-2 rounded-full bg-gray-500" />
                  )}
                  {statusStyle.label}
                </span>
                {task.status === "submitted" && (
                  <div className="flex gap-2 mt-1">
                    <button
                      onClick={() => reviewTask(task.id, "rejected")}
                      disabled={!notes[task.id]?.trim()}
                      className="px-4 py-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded-lg text-xs font-medium transition-all"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => reviewTask(task.id, "approved")}
                      className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-xs font-medium transition-all"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {project.freelancerId && (
        <ProjectMessages projectId={id} otherName={freelancerData.name} />
      )}

      {project.projectStatus === "open" && completedTasks === 0 && (
        <button
          onClick={handleDelete}
          className="mt-8 px-4 py-2 bg-white/10 hover:bg-red-600 rounded-lg text-sm font-medium transition-all"
        >
          Delete project
        </button>
      )}
      {project.projectStatus === "assigned" && (
        <button
          onClick={handleRelease}
          className="mt-8 px-4 py-2 bg-white/10 hover:bg-red-600 rounded-lg text-sm font-medium transition-all"
        >
          Remove freelancer and reopen
        </button>
      )}
    </div>
  );
}

export default ClientProject;
