import React, { useState, useEffect } from "react";
import { apiFetch } from "../api";
import { formatMoney } from "../format";

function StatCards({ paidLabel, showOpen = false }) {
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

  if (!stats) return null;

  const cards = [
    ...(showOpen ? [["Waiting for a freelancer", stats.open]] : []),
    ["In progress", stats.active],
    ["Tasks awaiting review", stats.awaitingReview],
    ["Completed", stats.completed],
    [paidLabel, formatMoney(stats.paid)],
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
      {cards.map(([label, value]) => (
        <div
          key={label}
          className="bg-[#111827] border border-white/10 rounded-xl p-5"
        >
          <p className="text-gray-400 text-sm">{label}</p>
          <p className="text-3xl font-bold mt-2 text-white">{value}</p>
        </div>
      ))}
    </div>
  );
}

export default StatCards;
