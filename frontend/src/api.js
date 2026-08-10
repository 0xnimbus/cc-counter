const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new Error(body?.error || `Request failed (${res.status})`);
  }

  return body;
}

export function getCurrentUser() {
  return request("/api/auth/me");
}

export function login({ username, password }) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function register({ name, username, password }) {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, username, password }),
  });
}

export function signOut() {
  return request("/api/auth/logout", { method: "POST" });
}

export function submitSession({ kpis, startedAt, endedAt }) {
  return request("/api/sessions", {
    method: "POST",
    body: JSON.stringify({ kpis, startedAt, endedAt }),
  });
}
