import React, { useEffect, useState } from "react";
import { useParams , useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { formatDate, formatMoney } from "../format";

function FreelancerView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProject() {
      try {
        setProject(await apiFetch(`/projects/${id}`));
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

  if (!project) {
    return <div className="text-white p-10">{error || "Loading..."}</div>;
  }

  return (
    <div className="flex-1 p-10 text-white h-screen overflow-y-auto">
      <h1 className="text-4xl font-bold mb-2">{project.title}</h1>
      <p className="text-gray-400 mb-2">{project.prompt}</p>
      <p className="text-gray-500 text-sm mb-8">
        Due date: {formatDate(project.dueDate)}
      </p>
      <button
        className="bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-xl font-semibold transition"
        onClick={handleTakeProject}
      >
        Take Project
      </button>
      {error && <p className="text-red-400 mt-3">{error}</p>}

      <div className="space-y-5 mt-8">
        {project.tasks.map((task) => (
          <div
            key={task.id}
            className="bg-[#111827] border border-white/10 rounded-xl p-6"
          >
            <div className="flex justify-between gap-4">
              <h2 className="text-xl font-semibold mb-3">{task.title}</h2>
              <p className="text-green-400 font-semibold">
                {task.status === "approved" ? "Done" : formatMoney(task.price)}
              </p>
            </div>

            <p className="text-gray-300 mb-4">{task.summary}</p>

            {task.scope && (
              <p className="text-gray-400 mb-2">
                <span className="text-white/70 font-medium">Scope:</span>{" "}
                {task.scope}
              </p>
            )}

            {task.inputs && (
              <p className="text-gray-400 mb-2">
                <span className="text-white/70 font-medium">Inputs:</span>{" "}
                {task.inputs}
              </p>
            )}

            {task.deliverable && (
              <p className="text-purple-400 mt-3">
                Deliverable: {task.deliverable}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default FreelancerView;
