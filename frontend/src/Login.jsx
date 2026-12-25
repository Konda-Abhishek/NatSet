import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "./api";
import AuthLayout from "./components/AuthLayout";
import { readDraft } from "./draft";

function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loginInfo, setLoginInfo] = useState({
    email: state?.email || "",
    password: "",
  });

  const handleChange = (e) =>
    setLoginInfo({ ...loginInfo, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginInfo.email || !loginInfo.password) {
      return setError("Enter your email and password.");
    }

    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginInfo),
      });
      const data = await response.json();
      if (!data.success) return setError(data.message);
      localStorage.setItem("token", data.jwtToken);
      localStorage.setItem("loggedInUser", data.name);
      localStorage.setItem("role", data.role);
      localStorage.setItem("userId", data._id);
      navigate(data.role === "client" && readDraft() ? "/client/new" : `/${data.role}/home`);
    } catch {
      setError("Couldn't reach NatSet. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      error={error}
      onSubmit={handleLogin}
      submitLabel={busy ? "Logging in" : "Log in"}
      busy={busy}
      footer={
        <>
          No account yet?{" "}
          <Link to="/signup" className="text-ink link">Sign up</Link>
        </>
      }
    >
      <label className="block">
        <span className="label">Email</span>
        <input type="email" name="email" autoComplete="email" onChange={handleChange} value={loginInfo.email} className="field" />
      </label>
      <label className="block">
        <span className="label">Password</span>
        <input type="password" name="password" autoComplete="current-password" onChange={handleChange} value={loginInfo.password} className="field" />
      </label>
    </AuthLayout>
  );
}

export default Login;
