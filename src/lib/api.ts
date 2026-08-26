// Thin fetch wrapper. Always sends cookies so the HttpOnly session
// cookie (set by the server) is included automatically.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  let body: any = null;
  try {
    body = await res.json();
  } catch {
    // no body
  }

  if (!res.ok) {
    const err = new Error(body?.error || `Request failed (${res.status})`) as any;
    if (body && typeof body === "object") {
      for (const key of Object.keys(body)) {
        if (key !== "error") err[key] = body[key];
      }
    }
    throw err;
  }
  return body as T;
}

export const api = {
  get: <T,>(path: string) => request<T>(path),
  post: <T,>(path: string, data?: unknown) => request<T>(path, { method: "POST", body: data ? JSON.stringify(data) : undefined }),
  del: <T,>(path: string) => request<T>(path, { method: "DELETE" }),
};
