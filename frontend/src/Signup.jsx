import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { API_URL } from "./api";
import AuthLayout from "./components/AuthLayout";
import { handleError, handleSuccess } from "./Utils";

const ROLES = [
  ["client", "Client", "I have work to get done"],
  ["freelancer", "Freelancer", "I'm looking for work"],
];

function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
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
      return handleError("Please fill all the fields");
    }

    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupInfo),
      });
      const { success, message } = await response.json();
      if (!success) return handleError(message);
      handleSuccess("Account created. Log in to continue.");
      navigate("/login", { state: { email } });
    } catch {
      handleError("Couldn't reach NatSet. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Sign up"
      onSubmit={handleSignup}
      submitLabel={busy ? "Creating account" : "Create account"}
      busy={busy}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-paper underline underline-offset-4 hover:text-lilac">Log in</Link>
        </>
      }
    >
      <fieldset>
        <legend className="label">I am a</legend>
        <div className="grid grid-cols-2 divide-x overflow-hidden rounded-md border">
          {ROLES.map(([value, label, hint]) => (
            <label
              key={value}
              className="cursor-pointer p-4 transition-colors hover:bg-panel has-checked:bg-paper has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-lilac"
            >
              <input type="radio" name="role" value={value} checked={signupInfo.role === value} onChange={handleChange} className="sr-only" />
              <span className="block font-medium">{label}</span>
              <span className="mt-1 block text-sm opacity-70">{hint}</span>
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
