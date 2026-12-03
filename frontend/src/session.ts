export type User = { id: string; name: string; email: string | null; role: "PLAYER" | "MANAGER" | "ADMIN" };

export function request(path: string, method = "GET", data?: object, init?: RequestInit) {
  return fetch("/api" + path, {
    ...init, method, cache: "no-store", credentials: "same-origin",
    headers: { ...init?.headers, "X-Fishka-Client": "1", ...(data && { "Content-Type": "application/json" }) },
    body: data && JSON.stringify(data),
  });
}

let renewal: Promise<Response> | undefined;
let logoutPending = false;
export async function endSession() {
  logoutPending = true;
  try {
    // Let an active token rotation finish before revoking its new refresh token.
    await renewal?.catch(() => undefined);
    const response = await request("/session/logout", "POST");
    if (!response.ok) throw new Error("Не удалось выйти");
  } finally { logoutPending = false; }
}

export async function authenticatedRequest(path: string, method = "GET", data?: object, init?: RequestInit) {
  const first = await request(path, method, data, init);
  if (first.status !== 401 || logoutPending) return first;
  renewal ??= request("/session/refresh", "POST").finally(() => { renewal = undefined; });
  const refreshed = await renewal;
  if (refreshed.status === 401) window.dispatchEvent(new Event("fishka:session-expired"));
  return refreshed.ok ? request(path, method, data, init) : refreshed;
}

export async function currentUser(): Promise<User | null> {
  const response = await authenticatedRequest("/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Не удалось загрузить профиль");
  return response.json();
}
