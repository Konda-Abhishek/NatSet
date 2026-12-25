import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { API_URL } from "./api";
import AuthLayout from "./components/AuthLayout";
import { readDraft } from "./draft";
import { formatMoney } from "./format";
import { handleSuccess } from "./Utils";

const ROLES = [
  ["client", "Client", "I have work to get done"],
  ["freelancer", "Freelancer", "I'm looking for work"],
];

function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [draft] = useState(readDraft);
  const [busy, setBusy] = useState(false);
  const [signupInfo, setSignupInfo] = useState({
    name: "",
    email: "",
    password: "",
    role: params.get("role") === "freelancer" ? "freelancer" : "client",
  });

  const handleChange = (e) =>
    setSignupInfo({ ...signupInfo, [e.target.name]: e.target.value });

  const handleSignup = async (e) => {
    e.preventDefault();
    const { name, email, password } = signupInfo;
    if (!name || !email || !password) {
      return setError("Enter a username, email and password.");
    }

    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupInfo),
      });
      const { success, message } = await response.json();
      if (!success) return setError(message);
      handleSuccess("Account created. Log in to continue.");
      navigate("/login", { state: { email } });
    } catch {
      setError("Couldn't reach NatSet. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Sign up"
      intro={
        draft && signupInfo.role === "client" && (
          <p>
            Your project is saved: <strong>{draft.goal}</strong> for{" "}
            <strong>{formatMoney(draft.budget)}</strong>. Next, you'll see it split into tasks.
          </p>
        )
      }
      error={error}
      onSubmit={handleSignup}
      submitLabel={busy ? "Creating account" : "Create account"}
      busy={busy}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-ink link">Log in</Link>
        </>
      }
    >
      <fieldset>
        <legend className="label">I am a</legend>
        <div className="grid grid-cols-2 divide-x divide-ink border border-ink">
          {ROLES.map(([value, label, hint]) => (
            <label
              key={value}
              className="cursor-pointer p-4 transition-colors hover:bg-panel has-checked:bg-ink has-checked:text-page hover:has-checked:bg-ink has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-violet"
            >
              <input type="radio" name="role" value={value} checked={signupInfo.role === value} onChange={handleChange} className="sr-only" />
              <span className="block font-bold">{label}</span>
              <span className="mt-1 block text-sm">{hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="label">Username</span>
        <input type="text" name="name" autoComplete="username" onChange={handleChange} value={signupInfo.name} className="field" />
      </label>
      <label className="block">
        <span className="label">Email</span>
        <input type="email" name="email" autoComplete="email" onChange={handleChange} value={signupInfo.email} className="field" />
      </label>
      <label className="block">
        <span className="label">Password</span>
        <input type="password" name="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" onChange={handleChange} value={signupInfo.password} className="field" />
      </label>
    </AuthLayout>
  );
}

export default Signup;
