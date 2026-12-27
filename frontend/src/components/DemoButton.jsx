import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { startDemo } from "../session";
import { handleError } from "../Utils";
import { Button } from "./ui";

// Opens sample projects without an account.
export default function DemoButton({ role = "client", className }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const openDemo = async () => {
    setBusy(true);
    try {
      navigate(await startDemo(role));
    } catch (error) {
      handleError(error.message);
      setBusy(false);
    }
  };

  return (
    <Button variant="secondary" disabled={busy} onClick={openDemo} className={className}>
      {busy ? "Opening the demo…" : "Try the demo"}
    </Button>
  );
}
