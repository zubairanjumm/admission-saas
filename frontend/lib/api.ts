const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

type ApiOptions = RequestInit & { auth?: boolean; institute?: boolean };

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { auth = true, institute = true, headers: suppliedHeaders, ...init } = options;
  const headers = new Headers(suppliedHeaders);

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (typeof window !== "undefined") {
    if (auth) {
      const token = window.localStorage.getItem("admissionflow_token");
      if (token) headers.set("Authorization", `Bearer ${token}`);
    }

    if (institute) {
      const instituteId = window.localStorage.getItem("admissionflow_institute");
      if (instituteId) headers.set("X-Institute-ID", instituteId);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error("Cannot reach the API. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.");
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
