import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { clearDraft, readDraft } from "../draft";
import { Button, ErrorText, Loading, PageHeader } from "../components/ui";
import { formatMoney, sumPrices } from "../format";

const BLOCKS = ["bg-lilac", "bg-orchid", "bg-violet", "bg-grape", "bg-plum"];

export default function OllamaNewTask() {
  const navigate = useNavigate();
  const [draft] = useState(readDraft);
  const [goal, setGoal] = useState(draft?.goal || "");
  const [budget, setBudget] = useState(draft?.budget || "");
  const [taskCount, setTaskCount] = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const planRef = useRef(null);
  const hasPlan = Boolean(plan);

  useEffect(() => {
    if (hasPlan) planRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [hasPlan]);

  const createPlan = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await apiFetch("/chat", {
        method: "POST",
        body: { goal: goal.trim(), budget, taskCount: taskCount || undefined },
      });
      setPlan({ ...data, dueDate: "" });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateTask = (id, field, value) =>
    setPlan((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, [field]: value } : t)),
    }));

  const removeTask = (id) =>
    setPlan((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));

  const handleSave = async () => {
    setError("");
    try {
      const { id } = await apiFetch("/save", {
        method: "POST",
        body: { data: plan },
      });
      clearDraft();
      navigate(`/client/projects/${id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDiscard = () => {
    setPlan(null);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const locked = loading || hasPlan;

  return (
    <>
      <PageHeader title="New project">
        Nobody else sees the plan until you post it.
      </PageHeader>

      <form onSubmit={createPlan} className="px-5 pb-10 sm:px-10">
        <fieldset disabled={locked} className="grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="label">What do you want to get done?</span>
            <textarea
              name="goal"
              rows={3}
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Launch a website for my bakery with a menu and an order form"
              className="field resize-y sm:text-base"
            />
          </label>
          <label>
            <span className="label">Budget</span>
            <input name="budget" type="number" min="1" step="any" required value={budget} onChange={(e) => setBudget(e.target.value)} className="field tabular-nums" />
          </label>
          <label>
            <span className="label">Number of tasks (optional)</span>
            <input name="taskCount" type="number" min="1" value={taskCount} onChange={(e) => setTaskCount(e.target.value)} className="field tabular-nums" />
          </label>
        </fieldset>
        {!locked && (
          <Button type="submit" disabled={!goal.trim() || !budget} className="mt-7">
            Create plan
          </Button>
        )}
        {!hasPlan && <ErrorText className="mt-6">{error}</ErrorText>}
      </form>

      {loading && <Loading label="Splitting your budget into tasks. This can take a minute." />}

      {plan && (
        <section ref={planRef} className="scroll-mt-28 animate-page sm:scroll-mt-14">
          <div className="px-5 pb-8 pt-4 sm:px-10">
            <label>
              <span className="label">Project title</span>
              <input
                value={plan.title}
                onChange={(e) => setPlan({ ...plan, title: e.target.value })}
                aria-label="Project title"
                className="field text-xl font-bold sm:text-2xl"
              />
            </label>
            {/* Each task's share of the total, so price changes are easy to see. */}
            <div aria-hidden="true" className="mt-6 flex h-10 gap-1">
              {plan.tasks.map((task, i) => (
                <span
                  key={task.id}
                  className={`min-w-1 basis-0 transition-[flex-grow] duration-500 ${BLOCKS[i % BLOCKS.length]}`}
                  style={{ flexGrow: Number(task.price) || 0 }}
                />
              ))}
            </div>
          </div>

          <ol className="divide-y border-y">
            {plan.tasks.map((task, i) => (
              <li key={task.id} className="grid gap-4 px-5 py-8 sm:grid-cols-[1fr_9rem] sm:px-10">
                <label>
                  <span className="label flex items-center gap-2">
                    <span className={`size-2.5 ${BLOCKS[i % BLOCKS.length]}`} />
                    Task {i + 1}
                  </span>
                  <input value={task.title} onChange={(e) => updateTask(task.id, "title", e.target.value)} aria-label={`Task ${i + 1} title`} className="field font-semibold sm:text-base" />
                </label>
                <label>
                  <span className="label">Price</span>
                  <input type="number" min="0" step="any" value={task.price} onChange={(e) => updateTask(task.id, "price", e.target.value)} aria-label={`Task ${i + 1} price`} className="field tabular-nums sm:text-base" />
                </label>
                <label className="sm:col-span-2">
                  <span className="label">Summary</span>
                  <textarea rows={2} value={task.summary} onChange={(e) => updateTask(task.id, "summary", e.target.value)} className="field" />
                </label>
                <details className="group sm:col-span-2">
                  <summary className="w-fit text-sm text-dim link">
                    Scope, inputs and deliverable
                  </summary>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {["scope", "inputs", "deliverable"].map((field) => (
                      <label key={field}>
                        <span className="label capitalize">{field}</span>
                        <textarea rows={4} value={task[field]} onChange={(e) => updateTask(task.id, field, e.target.value)} className="field" />
                      </label>
                    ))}
                  </div>
                </details>
                {plan.tasks.length > 1 && (
                  <button type="button" onClick={() => removeTask(task.id)} aria-label={`Remove task ${i + 1}`} className="w-fit link text-dim hover:text-alert">
                    Remove task
                  </button>
                )}
              </li>
            ))}
          </ol>

          <div className="px-5 py-10 sm:px-10">
            <label className="block max-w-xs">
              <span className="label">Due date (optional)</span>
              <input type="date" value={plan.dueDate} onChange={(e) => setPlan({ ...plan, dueDate: e.target.value })} className="field" />
            </label>
            <ErrorText className="mt-6">{error}</ErrorText>
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t-2 border-ink bg-page px-5 py-4 sm:px-10">
            <p className="text-dim">
              <span className="text-xl font-bold text-ink tabular-nums">{formatMoney(sumPrices(plan.tasks))}</span>{" "}
              of your {formatMoney(budget)} budget
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" small onClick={handleDiscard}>Discard</Button>
              <Button small onClick={handleSave}>Post project</Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
