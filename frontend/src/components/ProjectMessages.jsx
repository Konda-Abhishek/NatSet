import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../api";
import SideSection from "./SideSection";
import { Button, ErrorText } from "./ui";

const REFRESH_MS = 10000;

// These fill the message box, so they can be changed before sending.
const QUICK_REPLIES = {
  client: ["Any update?", "Could you share what you have so far?", "Looks great, thank you!"],
  freelancer: ["I've submitted this for review.", "I'm running a day late, sorry.", "I have a question about this task."],
};

function ProjectMessages({ projectId, otherName }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const userId = localStorage.getItem("userId");
  const role = localStorage.getItem("role");
  const inputRef = useRef(null);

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
    <SideSection title="Messages" hint={`With ${otherName}`}>
      <div className="flex max-h-96 flex-col gap-4 overflow-y-auto">
        {messages.length === 0 && <p className="text-dim">No messages yet.</p>}
        {messages.map((message) => {
          const isMine = message.senderId === userId;
          return (
            <div
              key={message._id}
              className={`max-w-[85%] ${isMine ? "self-end" : "self-start"}`}
            >
              <p
                className={`px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere] ${isMine ? "bg-paper text-ink" : "bg-panel"}`}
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
      <div className="mt-6 flex flex-wrap gap-2">
        {QUICK_REPLIES[role].map((reply) => (
          <button
            key={reply}
            type="button"
            onClick={() => {
              setText(reply);
              inputRef.current.focus();
            }}
            className="border px-3 py-1.5 text-sm text-dim transition-colors hover:border-dim/60 hover:text-paper"
          >
            {reply}
          </button>
        ))}
      </div>
      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message"
          aria-label="Write a message"
          className="field min-w-0 flex-1"
        />
        <Button type="submit" small disabled={!text.trim()}>Send</Button>
      </form>
      <ErrorText className="mt-3">{error}</ErrorText>
    </SideSection>
  );
}

export default ProjectMessages;
