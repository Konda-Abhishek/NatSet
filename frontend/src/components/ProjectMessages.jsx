import React, { useState, useEffect } from "react";
import { apiFetch } from "../api";

const REFRESH_MS = 10000;

function ProjectMessages({ projectId, otherName }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    async function fetchMessages() {
      try {
        setMessages(await apiFetch(`/projects/${projectId}/messages`));
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      }
    }
    fetchMessages();
    const timer = setInterval(fetchMessages, REFRESH_MS);
    return () => clearInterval(timer);
  }, [projectId]);

  const handleSend = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const message = await apiFetch(`/projects/${projectId}/messages`, {
        method: "POST",
        body: { text },
      });
      setMessages((prev) => [...prev, message]);
      setText("");
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="bg-[#111827] border border-white/10 rounded-xl p-5 mt-8">
      <h2 className="text-lg font-semibold mb-4">Messages</h2>
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {messages.length === 0 && (
          <p className="text-gray-500 text-sm">No messages yet.</p>
        )}
        {messages.map((message) => (
          <div key={message._id}>
            <p className="text-xs text-gray-500">
              {message.senderId === userId ? "You" : otherName} ·{" "}
              {new Date(message.createdAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
            <p className="text-sm text-gray-300 whitespace-pre-wrap break-words">
              {message.text}
            </p>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="flex gap-2 mt-4">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message"
          className="flex-1 min-w-0 px-3 py-2 rounded-md bg-gray-900 border border-gray-600 text-white text-sm focus:outline-none focus:border-gray-400"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded-lg text-xs font-medium transition-all"
        >
          Send
        </button>
      </form>
      {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
    </div>
  );
}

export default ProjectMessages;
