import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { startSession } from "../session";
import { handleError } from "../Utils";

const LINK = "font-medium underline underline-offset-4";

// Tells demo visitors what they are looking at and lets them change sides.
export default function DemoBar() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const role = localStorage.getItem("role");
  const other = role === "client" ? "freelancer" : "client";

  const switchSides = async () => {
    setBusy(true);
    try {
      startSession(await apiFetch("/auth/demo/switch", { method: "POST" }));
      navigate(`/${other}/home`);
    } catch (error) {
      handleError(error.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-lilac px-5 py-2 text-sm text-ink">
      <p>Demo: you&apos;re the {role}. Only you can see it, and it&apos;s deleted after a day.</p>
      <p className="flex gap-5">
        <button type="button" disabled={busy} onClick={switchSides} className={LINK}>
          Switch to {other}
        </button>
        <Link to="/signup" className={LINK}>Sign up</Link>
      </p>
    </div>
  );
}
