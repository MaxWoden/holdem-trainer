import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { it, expect } from "@jest/globals";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { getTestDatabaseUrl } from "./support/test-database.js";

it("restricts the directory and profile to staff and paginates filtered users", async () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = randomUUID();
  await import("@nestjs/core");
  const { createApp } = await import("../src/create-app.js");
  const { JwtService } = await import("@nestjs/jwt");
  const app = await createApp({ logger: false });
  const db = app.get(PrismaService);
  const prefix = randomUUID();
  try {
    await app.listen(0, "127.0.0.1");
    const url = await app.getUrl();
    const users = await db.user.createManyAndReturn({ data: Array.from({ length: 13 }, (_, i) => ({
      name: prefix + i, role: i === 0 ? "ADMIN" as const : i === 1 ? "MANAGER" as const : "PLAYER" as const,
    })) });
    for (const role of ["ADMIN", "MANAGER", "PLAYER"] as const) {
      const user = users.find(entry => entry.role === role)!;
      const headers = { Authorization: "Bearer " + app.get(JwtService).sign({ sub: user.id }) };
      const list = url + "/admin/users?q=" + prefix + "&role=PLAYER";
      const detail = url + "/admin/users/" + user.id;
      if (role === "PLAYER") {
        expect((await fetch(list, { headers })).status).toBe(403);
        expect((await fetch(detail, { headers })).status).toBe(403);
      } else {
        const first = await (await fetch(list, { headers })).json();
        expect(first.total).toBe(11);
        expect(first.users).toHaveLength(10);
        expect((await (await fetch(list + "&page=2", { headers })).json()).users).toHaveLength(1);
        expect(await (await fetch(detail, { headers })).json()).toMatchObject({ id: user.id, role });
      }
    }
    const player = users.find(user => user.role === "PLAYER")!;
    const manager = users.find(user => user.role === "MANAGER")!;
    const admin = users.find(user => user.role === "ADMIN")!;
    const headersFor = (id: string) => ({
      Authorization: "Bearer " + app.get(JwtService).sign({ sub: id }),
      "Content-Type": "application/json",
    });
    const body = { id: randomUUID(), delta: 25, expected: 0, reason: "Тест" };
    const endpoint = url + "/admin/users/" + player.id + "/adjustments";
    const post = (id: string, operation: typeof body) => fetch(endpoint, {
      method: "POST", headers: headersFor(id), body: JSON.stringify(operation),
    });
    expect((await post(player.id, body)).status).toBe(403);
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(await (await post(manager.id, body)).json()).toMatchObject({ before: 0, after: 25 });
    }
    expect((await post(manager.id, { ...body, id: randomUUID() })).status).toBe(409);
    expect(await db.balanceAdjustment.count({ where: { playerId: player.id } })).toBe(1);
    expect((await fetch(url + "/admin/tables", { headers: headersFor(player.id) })).status).toBe(403);
    expect((await fetch(url + "/admin/tables", { headers: headersFor(manager.id) })).status).toBe(200);
    const promote = (actor: string) => fetch(url + "/admin/users/" + player.id + "/promote", {
      method: "POST", headers: headersFor(actor),
    });
    expect((await promote(manager.id)).status).toBe(403);
    expect((await promote(player.id)).status).toBe(403);
    expect((await promote(admin.id)).status).toBe(201);
    expect((await fetch(url + "/admin/tables", { headers: headersFor(player.id) })).status).toBe(200);
    const managerHeaders = headersFor(manager.id);
    const postAs = (target: string, action: string, headers: ReturnType<typeof headersFor>, operation?: typeof body) =>
      fetch(url + "/admin/users/" + target + "/" + action, {
        method: "POST", headers, body: operation && JSON.stringify(operation),
      });
    const creditManager = { ...body, id: randomUUID() };
    expect((await postAs(manager.id, "adjustments", headersFor(player.id), creditManager)).status).toBe(403);
    expect((await postAs(manager.id, "adjustments", headersFor(admin.id), creditManager)).status).toBe(201);
    expect(await (await postAs(manager.id, "adjustments", headersFor(admin.id), creditManager)).json())
      .toMatchObject({ playerId: manager.id, before: 0, after: 25 });
    expect((await postAs(admin.id, "adjustments", headersFor(admin.id), { ...body, id: randomUUID() })).status).toBe(403);

    expect((await postAs(manager.id, "demote", headersFor(player.id))).status).toBe(403);
    expect((await postAs(admin.id, "demote", headersFor(admin.id))).status).toBe(409);
    const demotion = await postAs(manager.id, "demote", headersFor(admin.id));
    expect(demotion.status).toBe(201);
    expect(await demotion.json()).toEqual({ role: "PLAYER" });
    expect((await fetch(url + "/admin/tables", { headers: managerHeaders })).status).toBe(403);
    expect((await postAs(player.id, "adjustments", managerHeaders, { ...body, id: randomUUID() })).status).toBe(403);
    expect(await db.wallet.findUnique({ where: { userId: manager.id } })).toMatchObject({ balanceCents: 25 });

    expect((await fetch(url + "/admin/users")).status).toBe(401);
  } finally {
    await db.balanceAdjustment.deleteMany({ where: { player: { name: { startsWith: prefix } } } });
    await db.wallet.deleteMany({ where: { user: { name: { startsWith: prefix } } } });
    await db.user.deleteMany({ where: { name: { startsWith: prefix } } });
    await app.close();
    await db.$disconnect();
  }
});
