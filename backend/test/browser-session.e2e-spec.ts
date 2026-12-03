import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { expect, it } from "@jest/globals";
import { getTestDatabaseUrl } from "./support/test-database.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

it("registers, signs in, restores the browser session and revokes it on logout", async () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = randomUUID();
  await import("@nestjs/core");
  const { createApp } = await import("../src/create-app.js");
  const app = await createApp({ logger: false, abortOnError: false });
  const email = randomUUID() + "@example.test";
  const prisma = app.get(PrismaService);
  try {
    await app.listen(0, "127.0.0.1");
    const origin = await app.getUrl();
    const login = { email, password: randomUUID() };
    const headers = { "Content-Type": "application/json", "X-Fishka-Client": "1" };
    const post = (path: string, cookie = "", data?: object) => fetch(origin + path, {
      method: "POST", headers: { ...headers, cookie }, body: JSON.stringify(data ?? {}),
    });
    const registration = await post("/auth/register", "", { ...login, name: "Browser test" });
    expect(registration.status).toBe(201);
    expect(await registration.json()).not.toHaveProperty("passwordHash");
    const response = await post("/session/login", "", login);
    expect(response.status).toBe(204);
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies.every(value => value.includes("HttpOnly"))).toBe(true);
    const cookieHeader = (res: Response) => res.headers.getSetCookie().map(value => value.split(";")[0]).join("; ");
    const original = cookieHeader(response);
    const me = await fetch(origin + "/auth/me", { headers: { ...headers, cookie: original } });
    expect(await me.json()).toMatchObject({ email, role: "PLAYER" });
    expect((await fetch(origin + "/session/logout", { method: "POST", headers: { cookie: original } })).status).toBe(403);
    const renewed = await post("/session/refresh", original);
    expect(renewed.status).toBe(204);
    expect((await post("/session/refresh", original)).status).toBe(401);
    const logout = await post("/session/logout", cookieHeader(renewed));
    expect(logout.status).toBe(204);
    expect(logout.headers.getSetCookie()).toHaveLength(2);
    expect((await post("/session/refresh", cookieHeader(renewed))).status).toBe(401);
  } finally {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.refreshSession.deleteMany({ where: { userId: user.id } });
      await prisma.wallet.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
    await app.close();
    await prisma.$disconnect();
  }
});
