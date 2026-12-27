import { API_URL } from "./api";

const KEYS = ["token", "loggedInUser", "role", "userId", "demo"];

export const endSession = () => KEYS.forEach((key) => localStorage.removeItem(key));

// Remembers who is signed in, from the backend's login answer.
export function startSession(data) {
  endSession();
  localStorage.setItem("token", data.jwtToken);
  localStorage.setItem("loggedInUser", data.name);
  localStorage.setItem("role", data.role);
  localStorage.setItem("userId", data._id);
  if (data.demo) localStorage.setItem("demo", "yes");
}

export const isDemo = () => localStorage.getItem("demo") === "yes";

// Opens a private set of sample projects and returns the page to go to.
export async function startDemo(role) {
  const response = await fetch(`${API_URL}/auth/demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  startSession(data);
  return `/${data.role}/home`;
}
