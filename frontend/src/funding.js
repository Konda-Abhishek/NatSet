// Where the money for a task is. See backend/escrow.js.
export const moneyOf = (project, task) =>
  project.payouts.find((p) => p.taskId === task.id)?.status;

export const needsFunding = (project, task) =>
  project.paysOnline &&
  task.price >= 1 &&
  task.status !== "approved" &&
  !["held", "refunding"].includes(moneyOf(project, task));

export const heldTotal = (project) =>
  project.payouts
    .filter((p) => p.status === "held")
    .reduce((sum, p) => sum + p.amount, 0);
