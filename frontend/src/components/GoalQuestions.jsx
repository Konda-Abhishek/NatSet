import { useState } from "react";
import { apiFetch } from "../api";
import { Button, ErrorText } from "./ui";

export const GOAL_LIMIT = 2000;

// Lets the AI ask what is missing from a goal, then adds the answers to it.
export default function GoalQuestions({ goal, onChange }) {
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ask = async () => {
    setError("");
    setBusy(true);
    try {
      const data = await apiFetch("/chat/questions", {
        method: "POST",
        body: { goal: goal.trim() },
      });
      setQuestions(data.questions);
      setAnswers({});
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const addAnswers = () => {
    const lines = questions.flatMap((question, i) =>
      answers[i]?.trim() ? `${question} ${answers[i].trim()}` : [],
    );
    const next = [goal.trim(), ...lines].join("\n");
    if (next.length > GOAL_LIMIT) {
      return setError("That makes the goal too long. Please shorten your answers.");
    }
    onChange(next);
    setQuestions(null);
    setError("");
  };

  return (
    <div className="space-y-4 sm:col-span-2">
      {!questions?.length && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="secondary" small disabled={busy || !goal.trim()} onClick={ask}>
            {busy ? "Reading your goal…" : "Ask me what's missing"}
          </Button>
          <p role="status" className="text-sm text-dim">
            {questions ? "Your goal is clear enough. Go ahead and create the plan." : "Optional. The AI asks up to 3 questions."}
          </p>
        </div>
      )}
      {questions?.length > 0 && (
        <div className="space-y-4 border px-4 py-4">
          {questions.map((question, i) => (
            <label key={question} className="block">
              <span className="label">{question}</span>
              <input
                value={answers[i] || ""}
                onChange={(e) => setAnswers({ ...answers, [i]: e.target.value })}
                // Enter would otherwise send the whole form.
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                className="field"
              />
            </label>
          ))}
          <div className="flex gap-2">
            <Button small disabled={!Object.values(answers).some((a) => a.trim())} onClick={addAnswers}>
              Add to my goal
            </Button>
            <Button variant="secondary" small onClick={() => setQuestions(null)}>Skip</Button>
          </div>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
