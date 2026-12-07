const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "/api/v1").replace(/\/$/, "");

type ApiOptions = RequestInit & { auth?: boolean; institute?: boolean };

function readCookie(name: string) {
  if (typeof document === "undefined") return null;
  const prefix = name + "=";
  const entry = document.cookie.split("; ").find((item) => item.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { auth: _auth = true, institute = true, headers: suppliedHeaders, ...init } = options;
  const headers = new Headers(suppliedHeaders);
  const method = (init.method || "GET").toUpperCase();

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (typeof window !== "undefined") {
    if (institute) {
      const instituteId = window.localStorage.getItem("admissionflow_institute");
      if (instituteId) headers.set("X-Institute-ID", instituteId);
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
      const csrfToken = readCookie("csrf_token");
      if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new Error("Cannot reach the API. Check that the backend is running and the API proxy is configured.");
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail = typeof payload === "object" && payload !== null && "detail" in payload
      ? String((payload as { detail: unknown }).detail)
      : typeof payload === "string" && payload
        ? payload
        : `Request failed (${response.status})`;
    throw new Error(detail);
  }

  return payload as T;
}

export function apiBaseUrl() {
  return API_BASE_URL;
}
