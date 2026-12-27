import { formatMoney } from "../format";

const monthName = (month, style) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString(undefined, {
    month: style,
    ...(style === "long" && { year: "numeric" }),
    timeZone: "UTC",
  });

// Money per month. Every bar carries its own amount, so there is no axis.
export default function PaidChart({ label, months }) {
  const most = Math.max(...months.map((m) => m.amount));
  if (most === 0) return null;
  return (
    <section className="border-b px-5 py-8 sm:px-10">
      <h2 className="text-sm text-dim">{label} per month</h2>
      <ol className="mt-5 grid grid-cols-6 border-b">
        {months.map(({ month, amount }) => (
          <li key={month} title={`${monthName(month, "long")}: ${formatMoney(amount)}`} className="group flex h-36 min-w-0 flex-col items-center justify-end gap-2">
            <span className="sr-only">{monthName(month, "long")}: </span>
            <span className={`text-[0.6875rem] tabular-nums sm:text-sm ${amount ? "" : "text-dim"}`}>{formatMoney(amount)}</span>
            <span
              aria-hidden="true"
              className="w-6 bg-violet transition-colors group-hover:bg-orchid"
              style={{ height: `${(amount / most) * 75}%` }}
            />
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="mt-2 grid grid-cols-6 text-center text-sm text-dim">
        {months.map(({ month }) => <span key={month}>{monthName(month, "short")}</span>)}
      </div>
    </section>
  );
}
