import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "./api";
import AuthLayout from "./components/AuthLayout";
import DemoButton from "./components/DemoButton";
import { startSession } from "./session";
import { handleError } from "./Utils";

function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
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
      return handleError("Please fill all the fields");
    }

    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginInfo),
      });
      const data = await response.json();
      if (!data.success) return handleError(data.message);
      startSession(data);
      navigate(`/${data.role}/home`);
    } catch {
      handleError("Couldn't reach NatSet. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      onSubmit={handleLogin}
      submitLabel={busy ? "Logging in" : "Log in"}
      busy={busy}
      footer={
        <>
          No account yet?{" "}
          <Link to="/signup" className="text-paper underline underline-offset-4 hover:text-lilac">Sign up</Link>
          <DemoButton className="mt-6 w-full" />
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
