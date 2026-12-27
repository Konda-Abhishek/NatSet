const money = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: import.meta.env.VITE_CURRENCY || "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatMoney = (amount) => money.format(amount || 0);

// Due dates are plain days (YYYY-MM-DD), so they are read as UTC.
export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        dateStyle: "medium",
        timeZone: value.length === 10 ? "UTC" : undefined,
      })
    : "Not set";

export const PROJECT_STATUS = {
  open: { label: "Open", block: "bg-dim" },
  assigned: { label: "In progress", block: "bg-violet" },
  completed: { label: "Completed", block: "bg-leaf" },
};

export const TASK_STATUS = {
  not_started: { label: "Not started", block: "bg-[#4a4a54]" },
  in_progress: { label: "In progress", block: "bg-violet" },
  submitted: { label: "Submitted", block: "bg-lilac" },
  rejected: { label: "Changes needed", block: "bg-alert" },
  approved: { label: "Approved", block: "bg-leaf" },
};

export const sumPrices = (tasks) =>
  tasks.reduce((sum, task) => sum + (Number(task.price) || 0), 0);

export const ratingText = (user) =>
  user.rating ? `Rated ${user.rating} of 5 (${user.ratingCount})` : "No ratings yet";
