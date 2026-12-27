import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiFetch } from "./api";
import { LOGO } from "./components/pixels";
import { Button, ErrorText, Loading, Pixels } from "./components/ui";
import { formatDate, formatMoney } from "./format";

// One paid task as a sheet of paper, ready to print or save as a PDF.
export default function Receipt() {
  const { id, taskId } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const back =
    localStorage.getItem("role") === "client"
      ? `/client/projects/${id}`
      : `/freelancer/execution/${id}`;

  useEffect(() => {
    async function fetchReceipt() {
      try {
        setReceipt(await apiFetch(`/projects/${id}/tasks/${taskId}/receipt`));
      } catch (error) {
        setError(error.message);
      }
    }
    fetchReceipt();
  }, [id, taskId]);

  const rows = receipt && [
    ["Date", formatDate(receipt.paidAt)],
    ["Project", receipt.project],
    ["Task", receipt.task],
    ["Paid by", receipt.client],
    ["Paid to", receipt.freelancer],
    ["Razorpay payment", receipt.paymentId],
  ];

  return (
    <main className="mx-auto max-w-2xl px-5 py-10 print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Button to={back} variant="secondary" small>Back to project</Button>
        {receipt && <Button small onClick={() => window.print()}>Print or save as PDF</Button>}
      </div>
      <ErrorText>{error}</ErrorText>
      {!receipt && !error && <Loading label="Loading receipt" />}
      {receipt && (
        <article className="bg-paper px-6 py-10 text-ink sm:px-12 sm:py-14">
          <header className="flex items-center justify-between gap-4">
            <p className="flex items-center gap-3 text-xl font-medium tracking-tight">
              <Pixels art={LOGO} className="h-5" />
              NatSet
            </p>
            <p className="text-sm tabular-nums">No. {receipt.number}</p>
          </header>
          <h1 className="mt-12 text-lg">Receipt</h1>
          <p className="mt-1 text-5xl font-medium tracking-[-0.03em] tabular-nums">{formatMoney(receipt.amount)}</p>
          <dl className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
            {rows.map(([label, value]) => value && (
              <div key={label} className="grid grid-cols-[8rem_1fr] gap-4 py-3">
                <dt className="opacity-65">{label}</dt>
                <dd className="[overflow-wrap:anywhere]">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm">Test payment. No real money moved, so this is not proof of payment.</p>
        </article>
      )}
    </main>
  );
}
