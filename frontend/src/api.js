// A built site is served by the backend itself, so it needs no address.
export const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3001" : "");

// Calls the backend with the login token; throws with its message on failure.
export async function apiFetch(path, { method = "GET", body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: body && JSON.stringify(body),
  });
  if (response.status === 401) {
    // The login expired: clear it and go back to the sign-in page.
    window.location.assign("/logout");
  }
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }
  return data;
}
