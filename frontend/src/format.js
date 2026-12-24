const money = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: import.meta.env.VITE_CURRENCY || "USD",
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

export const STATUS_LABELS = {
  open: "📋 Open",
  assigned: "🔧 In Progress",
  completed: "✅ Completed",
};
