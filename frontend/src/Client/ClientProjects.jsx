import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import { STATUS_LABELS, formatDate } from "../format";

function ClientProjects() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProjects() {
      try {
        setProjects(await apiFetch("/projects"));
      } catch (error) {
        console.error("Failed to fetch projects:", error);
        setError(error.message);
      }
    }
    fetchProjects();
  }, []);

  if (!projects) {
    return <div className="text-white p-10">{error || "Loading projects..."}</div>;
  }

  return (
    <div className="flex-1 p-10 text-white h-screen overflow-y-auto">
      <h1 className="text-4xl font-bold mb-8">Projects</h1>
      {projects.length === 0 && (
        <p className="text-gray-400">
          No projects yet.{" "}
          <Link to="/client/messages" className="text-purple-400 hover:underline">
            Create one
          </Link>
        </p>
      )}
      <div className="space-y-4">
        {projects.map((project) => (
          <Link
            key={project._id}
            to={`/client/projects/${project._id}`}
            className="block bg-[#111827] border border-white/10 hover:border-purple-500/30 rounded-xl p-5 transition-all"
          >
            <div className="flex justify-between gap-4">
              <h2 className="text-lg font-semibold">{project.title}</h2>
              <span className="text-sm text-gray-400 flex-shrink-0">
                {STATUS_LABELS[project.projectStatus]}
              </span>
            </div>
            <p className="text-gray-400 mt-1 text-sm">{project.prompt}</p>
            {project.dueDate && (
              <p className="text-gray-500 mt-2 text-xs">
                Due {formatDate(project.dueDate)}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default ClientProjects;
