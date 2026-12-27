import { useState, useEffect } from "react";
import { apiFetch } from "../api";
import { formatMoney } from "../format";
import PaidChart from "./PaidChart";

function StatCards({ paidLabel, showOpen = false, showRating = false }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        setStats(await apiFetch("/projects/stats"));
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      }
    }
    fetchStats();
  }, []);

  const cards = [
    ...(showOpen ? [["Waiting for a freelancer", stats?.open]] : []),
    ["In progress", stats?.active],
    ["Tasks awaiting review", stats?.awaitingReview],
    ["Completed", stats?.completed],
    [paidLabel, stats?.paid, formatMoney],
    ...(showRating
      ? [["Your rating", stats && (stats.rating ? `${stats.rating} of 5` : "None yet")]]
      : []),
  ];

  return (
    <>
      <StatGrid
        cells={cards.map(([label, value, format]) => [
          label,
          value === undefined ? "–" : format ? format(value) : value,
        ])}
      />
      {stats && <PaidChart label={paidLabel} months={stats.months} />}
    </>
  );
}

export function StatGrid({ cells }) {
  return (
    <dl className="grid grid-cols-2 gap-px border-b bg-line lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
      {cells.map(([label, value, extra]) => (
        <div
          key={label}
          className="flex min-w-0 flex-col gap-4 bg-ink px-5 py-6 last:odd:col-span-2 sm:px-6 sm:max-lg:odd:pl-10 lg:first:pl-10 lg:last:odd:col-span-1"
        >
          <dt className="text-sm text-dim">{label}</dt>
          <dd>
            <span className="block text-2xl font-medium tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-3xl">
              {value}
            </span>
            {extra && <div className="mt-2 text-sm text-dim">{extra}</div>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default StatCards;
