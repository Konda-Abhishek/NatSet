import { useState, useEffect } from "react";
import { apiFetch } from "../api";
import { Button, ErrorText } from "./ui";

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
    <section className="grid border-b md:grid-cols-[16rem_1fr]">
      <div className="px-5 pt-8 sm:px-10 md:border-r md:pb-8">
        <h2 className="text-2xl font-medium tracking-tight">Messages</h2>
        <p className="mt-2 text-sm text-dim [overflow-wrap:anywhere]">With {otherName}</p>
      </div>
      <div className="min-w-0 px-5 py-8 sm:px-10">
        <div className="flex max-h-96 flex-col gap-4 overflow-y-auto">
          {messages.length === 0 && <p className="text-dim">No messages yet.</p>}
          {messages.map((message) => {
            const isMine = message.senderId === userId;
            return (
              <div
                key={message._id}
                className={`max-w-[85%] animate-page ${isMine ? "self-end" : "self-start"}`}
              >
                <p
                  className={`rounded-md px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere] ${isMine ? "bg-paper text-ink" : "bg-panel"}`}
                >
                  {message.text}
                </p>
                <p className={`mt-1 text-xs text-dim ${isMine ? "text-right" : ""}`}>
                  {isMine ? "You" : otherName},{" "}
                  {new Date(message.createdAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            );
          })}
        </div>
        <form onSubmit={handleSend} className="mt-6 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message"
            aria-label="Write a message"
            className="field min-w-0 flex-1"
          />
          <Button type="submit" small disabled={!text.trim()}>Send</Button>
        </form>
        <ErrorText className="mt-3">{error}</ErrorText>
      </div>
    </section>
  );
}

export default ProjectMessages;
