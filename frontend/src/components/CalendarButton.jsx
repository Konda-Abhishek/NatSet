import { downloadDueDate } from "../calendar";

export default function CalendarButton({ project }) {
  if (!project.dueDate || project.projectStatus === "completed") return null;
  return (
    <button
      type="button"
      onClick={() => downloadDueDate(project)}
      className="underline underline-offset-4 hover:text-lilac"
    >
      Add to calendar
    </button>
  );
}
