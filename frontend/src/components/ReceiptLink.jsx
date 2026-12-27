import { Link } from "react-router-dom";

export default function ReceiptLink({ project, task }) {
  const isPaid = project.payouts.some((p) => p.taskId === task.id && p.status === "paid" && p.amount > 0);
  if (task.status !== "approved" || !isPaid) return null;
  return (
    <Link
      to={`/receipt/${project._id}/${task.id}`}
      className="text-sm text-dim underline underline-offset-4 hover:text-lilac"
    >
      View receipt
    </Link>
  );
}
