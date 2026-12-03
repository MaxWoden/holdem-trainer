import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { authenticatedRequest, currentUser, endSession } from "@/frontend/src/session";

const fetchMock = vi.fn<typeof fetch>();
const response = (status: number) => new Response(null, { status });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it("returns the signed-in profile in one request", async () => {
  const player = { id: "p1", name: "Игрок", role: "PLAYER", email: null };
  fetchMock.mockResolvedValueOnce(Response.json(player));
  await expect(currentUser()).resolves.toEqual(player);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("reports an expired session when renewal is rejected", async () => {
  const expired = vi.fn();
  window.addEventListener("fishka:session-expired", expired, { once: true });
  try {
    fetchMock.mockResolvedValue(response(401));
    await expect(currentUser()).resolves.toBeNull();
    expect(expired).toHaveBeenCalledOnce();
  } finally { window.removeEventListener("fishka:session-expired", expired); }
});

it("surfaces API errors without trying to renew a valid session", async () => {
  fetchMock.mockResolvedValueOnce(response(503));
  await expect(currentUser()).rejects.toThrow("Не удалось загрузить профиль");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("shares one renewal across concurrent requests and preserves the retried move", async () => {
  fetchMock.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(401))
    .mockResolvedValueOnce(response(204)).mockResolvedValue(response(200));
  const results = await Promise.all([
    authenticatedRequest("/duels/round/decision", "POST", { decision: "CHECK" }),
    authenticatedRequest("/wallets"),
  ]);
  expect(results.map(r => r.status)).toEqual([200, 200]);
  const calls = fetchMock.mock.calls;
  expect(calls.map(([url]) => url)).toEqual([
    "/api/duels/round/decision", "/api/wallets", "/api/session/refresh",
    "/api/duels/round/decision", "/api/wallets",
  ]);
  expect(calls[3][1]).toEqual(calls[0][1]);
  expect(calls[3][1]).toMatchObject({ method: "POST", body: JSON.stringify({ decision: "CHECK" }) });
});

it("does not start a token renewal while logout is in flight", async () => {
  let finish!: (value: Response) => void;
  fetchMock.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(response(401));
  const logout = endSession();
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  try {
    expect((await authenticatedRequest("/wallets")).status).toBe(401);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/session/logout", "/api/wallets"]);
  } finally { finish(response(204)); await logout; }
});

it("allows retrying logout after a server error", async () => {
  fetchMock.mockResolvedValueOnce(response(500)).mockResolvedValueOnce(response(204));
  await expect(endSession()).rejects.toThrow("Не удалось выйти");
  await expect(endSession()).resolves.toBeUndefined();
});
