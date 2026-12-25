import { formatMoney } from "../format";
import { useFetched } from "../useFetched";

function StatCards({ paidLabel, showOpen = false }) {
  const { data: stats } = useFetched("/projects/stats");
  const count = (value) => value ?? "–";

  return (
    <StatGrid
      cells={[
        ["Tasks awaiting review", count(stats?.awaitingReview)],
        ["In progress", count(stats?.active)],
        ...(showOpen ? [["Waiting for a freelancer", count(stats?.open)]] : []),
        ["Completed", count(stats?.completed)],
        [paidLabel, stats ? formatMoney(stats.paid) : "–"],
      ]}
    />
  );
}

// A line of facts, read left to right.
export function StatGrid({ cells }) {
  return (
    <dl className="mx-5 flex flex-wrap gap-x-12 gap-y-5 border-y border-ink py-5 sm:mx-10">
      {cells.map(([label, value, extra]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-dim">{label}</dt>
          <dd className="mt-0.5 text-lg font-semibold tabular-nums [overflow-wrap:anywhere]">
            {value}
            {extra && <span className="font-normal text-dim"> {extra}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default StatCards;
