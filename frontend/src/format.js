const money = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: import.meta.env.VITE_CURRENCY || "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatMoney = (amount) => money.format(amount || 0);

export const CURRENCY_SYMBOL = money
  .formatToParts(0)
  .find((part) => part.type === "currency").value;

// Due dates are plain days (YYYY-MM-DD), so they are read as UTC.
export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        dateStyle: "medium",
        timeZone: value.length === 10 ? "UTC" : undefined,
      })
    : "Not set";

export const PROJECT_STATUS = {
  open: { label: "Open", block: "bg-lilac" },
  assigned: { label: "In progress", block: "bg-violet" },
  completed: { label: "Completed", block: "bg-leaf" },
};

export const TASK_STATUS = {
  not_started: { label: "Not started", block: "bg-line" },
  in_progress: { label: "In progress", block: "bg-violet" },
  submitted: { label: "Submitted", block: "bg-amber" },
  rejected: { label: "Changes needed", block: "bg-alert" },
  approved: { label: "Approved", block: "bg-leaf" },
};

export const sumPrices = (tasks) =>
  tasks.reduce((sum, task) => sum + (Number(task.price) || 0), 0);

export const projectTotals = ({ tasks, payouts }) => ({
  approved: tasks.filter((task) => task.status === "approved").length,
  paid: payouts
    .filter((payout) => payout.status === "paid")
    .reduce((sum, payout) => sum + payout.amount, 0),
  value: sumPrices(tasks),
});
