import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { formatMoney } from "../format";

const FIELD =
  "w-full px-3 py-2 rounded-md bg-gray-900 border border-gray-700 text-white text-sm focus:outline-none focus:border-gray-500";

export default function OllamaNewTask() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [budget, setBudget] = useState("");
  const [taskCount, setTaskCount] = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const say = (role, content) =>
    setMessages((prev) => [...prev, { role, content }]);

  const sendMessage = async () => {
    const goal = input.trim();
    if (!goal || loading || !budget) return;

    say("user", goal);
    setInput("");
    setLoading(true);
    try {
      const { data } = await apiFetch("/chat", {
        method: "POST",
        body: { goal, budget, taskCount: taskCount || undefined },
      });
      setPlan({ ...data, dueDate: "" });
      say(
        "assistant",
        `Here is a plan with ${data.tasks.length} tasks. Edit anything you like, then save it.`,
      );
    } catch (error) {
      say("assistant", `⚠️ ${error.message}`);
      setInput(goal);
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
      navigate(`/client/projects/${id}`);
    } catch (error) {
      setError(error.message);
    }
  };

  const handleDiscard = () => {
    setPlan(null);
    setError("");
    say("assistant", "Discarded. What would you like to do instead?");
  };

  const total = plan?.tasks.reduce((sum, t) => sum + Number(t.price), 0) || 0;

  return (
    <div className="flex flex-col h-screen mx-auto bg-[#0B0B1A]">
      <header className="flex items-center gap-3 px-6 py-4 border-b border-gray-800">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-700">
            <div className="font-semibold">Describe a goal and a budget to get a task plan</div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i}>
              <div
                className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    msg.role === "user"
                      ? "bg-orange-900 text-orange-300"
                      : "bg-green-900 text-green-300"
                  }`}
                >
                  {msg.role === "user" ? "U" : "AI"}
                </div>
                <div
                  className={`max-w-[80%] px-4 py-3 rounded-lg whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-gray-800 text-gray-200"
                      : "bg-gray-900 text-gray-300"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 bg-green-900 text-green-300">
              AI
            </div>
            <div className="px-4 py-3 rounded-lg bg-gray-900">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce delay-100" />
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-bounce delay-200" />
              </span>
            </div>
          </div>
        )}

        {plan && (
          <div className="ml-11 space-y-3">
            <input
              value={plan.title}
              onChange={(e) => setPlan({ ...plan, title: e.target.value })}
              aria-label="Project title"
              className={`${FIELD} font-bold`}
            />
            {plan.tasks.map((task, i) => (
              <div
                key={task.id}
                className="bg-gray-800 border border-gray-700 rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-green-400 font-bold text-sm">
                    {i + 1}.
                  </span>
                  <input
                    value={task.title}
                    onChange={(e) => updateTask(task.id, "title", e.target.value)}
                    aria-label={`Task ${i + 1} title`}
                    className={FIELD}
                  />
                  <input
                    type="number"
                    min="0"
                    value={task.price}
                    onChange={(e) => updateTask(task.id, "price", e.target.value)}
                    aria-label={`Task ${i + 1} price`}
                    className={`${FIELD} max-w-24`}
                  />
                  {plan.tasks.length > 1 && (
                    <button
                      onClick={() => removeTask(task.id)}
                      aria-label={`Remove task ${i + 1}`}
                      className="px-2 text-gray-400 hover:text-red-400"
                    >
                      ✕
                    </button>
                  )}
                </div>
                {["summary", "scope", "inputs", "deliverable"].map((field) => (
                  <label key={field} className="block text-xs text-white/50">
                    <span className="capitalize">{field}</span>
                    <textarea
                      rows={2}
                      value={task[field]}
                      onChange={(e) => updateTask(task.id, field, e.target.value)}
                      className={`${FIELD} mt-1`}
                    />
                  </label>
                ))}
              </div>
            ))}
            <label className="block text-sm text-gray-400">
              Due date (optional)
              <input
                type="date"
                value={plan.dueDate}
                onChange={(e) => setPlan({ ...plan, dueDate: e.target.value })}
                className={`${FIELD} mt-1 [color-scheme:dark]`}
              />
            </label>
            <p className="text-sm text-gray-400">
              Total: <span className="text-green-400">{formatMoney(total)}</span>{" "}
              of your {formatMoney(budget)} budget
            </p>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white text-sm rounded-lg font-medium"
              >
                Save
              </button>
              <button
                onClick={handleDiscard}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded-lg font-medium"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 p-4 border-t border-gray-800">
        <input
          type="text"
          className="flex-[3] min-w-0 px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-gray-700"
          placeholder="What do you want to accomplish?"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          disabled={loading || !!plan}
        />
        <input
          type="number"
          min="1"
          className="flex-1 min-w-0 px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-gray-700 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
          placeholder="Budget"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          disabled={loading || !!plan}
        />
        <input
          type="number"
          min="1"
          className="flex-1 min-w-0 px-4 py-3 bg-gray-900 border border-gray-800 rounded-lg text-white placeholder-gray-600 focus:outline-none focus:border-gray-700 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
          placeholder="Tasks"
          title="How many tasks (optional)"
          value={taskCount}
          onChange={(e) => setTaskCount(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          disabled={loading || !!plan}
        />
        <button
          className="w-12 h-12 bg-green-500 text-black rounded-lg font-bold hover:bg-green-400 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
          onClick={sendMessage}
          disabled={!input.trim() || !budget || loading || !!plan}
        >
          ↑
        </button>
      </div>
    </div>
  );
}
