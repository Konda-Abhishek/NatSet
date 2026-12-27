import { useState } from "react";
import { apiFetch } from "../api";
import { Detail } from "./TaskList";
import { Button, ErrorText } from "./ui";

const VERDICTS = {
  complete: { label: "Covers the task", block: "bg-leaf" },
  missing: { label: "Something may be missing", block: "bg-alert" },
  unclear: { label: "Too little to tell", block: "bg-dim" },
};

// What the AI made of a submission. The client still decides.
export default function WorkCheck({ projectId, task, onChecked, onUseNote }) {
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState("");
  const { check } = task.submission;

  const runCheck = async () => {
    setError("");
    setIsChecking(true);
    try {
      onChecked(
        await apiFetch(`/projects/${projectId}/tasks/${task.id}/check`, { method: "POST" }),
      );
    } catch (error) {
      setError(error.message);
    } finally {
      setIsChecking(false);
    }
  };

  if (!check) {
    return (
      <div className="space-y-3">
        <Button variant="secondary" small disabled={isChecking} onClick={runCheck}>
          {isChecking ? "Checking…" : "Check with AI"}
        </Button>
        <ErrorText>{error}</ErrorText>
      </div>
    );
  }

  const { label, block } = VERDICTS[check.verdict];
  return (
    <div className="space-y-3 border px-4 py-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <span aria-hidden="true" className={`size-2.5 ${block}`} />
        AI check: {label}
      </p>
      <dl className="space-y-2">
        <Detail label="Covered">{check.covered}</Detail>
        <Detail label="To check">{check.missing}</Detail>
      </dl>
      <p className="text-dim">
        Based only on the freelancer&apos;s note. The AI can&apos;t open links, so look at the work yourself.
      </p>
      {check.note && (
        <Button variant="secondary" small onClick={() => onUseNote(check.note)}>
          Use its suggested note
        </Button>
      )}
    </div>
  );
}
