import { formatDate, formatMoney } from "../format";
import SideSection from "./SideSection";

const STEPS = {
  posted: { text: () => "Project posted", block: "bg-dim" },
  funded: { text: (s) => `${formatMoney(s.amount)} set aside for “${s.task}”`, block: "bg-orchid" },
  refunded: { text: (s) => `${formatMoney(s.amount)} for “${s.task}” refunded`, block: "bg-dim" },
  claimed: { text: () => "A freelancer took the project", block: "bg-violet" },
  in_progress: { text: (s) => `Work started on “${s.task}”`, block: "bg-violet" },
  submitted: { text: (s) => `“${s.task}” submitted`, block: "bg-lilac" },
  rejected: { text: (s) => `“${s.task}” sent back`, block: "bg-alert" },
  approved: {
    text: (s) => `“${s.task}” approved${s.amount ? ` and ${formatMoney(s.amount)} paid` : ""}`,
    block: "bg-leaf",
  },
  auto_approved: {
    text: (s) => `“${s.task}” accepted automatically and ${formatMoney(s.amount)} paid`,
    block: "bg-leaf",
  },
  extended: { text: (s) => `Client took more time to review “${s.task}”`, block: "bg-dim" },
  left: { text: () => "The freelancer left the project", block: "bg-alert" },
  removed: { text: () => "The client removed the freelancer", block: "bg-alert" },
  completed: { text: () => "Project completed", block: "bg-leaf" },
  freelancer_rated: { text: () => "The freelancer left a review", block: "bg-leaf" },
  rated: { text: () => "The client left a review", block: "bg-leaf" },
};

// Everything that happened on a project, newest first.
export default function Timeline({ project }) {
  const history = project.history || [];
  const steps = [{ event: "posted", at: project.createdAt }, ...history]
    .filter((step) => STEPS[step.event])
    .reverse();
  // Projects from before steps were recorded.
  const isPartial = project.projectStatus !== "open" && !history.some((s) => s.event === "claimed");

  return (
    <SideSection title="Activity">
      <ol className="max-h-96 space-y-4 overflow-y-auto pr-3">
        {steps.map((step, i) => (
          <li key={steps.length - i} className="grid grid-cols-[auto_1fr] gap-x-3 sm:grid-cols-[auto_1fr_auto]">
            <span aria-hidden="true" className={`mt-1.5 size-2.5 ${STEPS[step.event].block}`} />
            <span className="[overflow-wrap:anywhere]">{STEPS[step.event].text(step)}</span>
            <time dateTime={step.at} className="text-sm text-dim max-sm:col-start-2 sm:pt-0.5">{formatDate(step.at)}</time>
          </li>
        ))}
      </ol>
      {isPartial && <p className="mt-4 text-sm text-dim">Earlier steps weren&apos;t recorded.</p>}
    </SideSection>
  );
}
