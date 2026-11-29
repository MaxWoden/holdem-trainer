import "reflect-metadata";
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { deleteTestPlayer, getTestDatabaseUrl } from "./support/test-database.js";

let app: INestApplication | undefined;
let prisma: PrismaService;
let baseUrl: string;
let registered = false;

const email = `e2e-${randomUUID()}@example.com`;
const password = randomBytes(24).toString("hex");

beforeAll(async () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = randomBytes(32).toString("hex");

  // Load Nest before Jest evaluates the CommonJS Throttler dependency.
  await import("@nestjs/core");
  const { createApp } = await import("../src/create-app.js");
  app = await createApp({ logger: false, abortOnError: false });
  prisma = app.get(PrismaService);
  await app.listen(0, "127.0.0.1");
  baseUrl = await app.getUrl();
});

afterAll(async () => {
  try {
    if (prisma && registered) {
      await deleteTestPlayer(prisma, email);
    }
  } finally {
    try {
      await app?.close();
    } finally {
      await prisma?.$disconnect();
    }
  }
});

it("registers a player, signs in, and debits a repeated bet once", async () => {
  const headers = { "Content-Type": "application/json" };
  const registration = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers,
    body: JSON.stringify({ name: "E2E Player", email, password }),
  });

  registered = registration.status === 201;
  const createdUser = await registration.json() as { id: string };
  expect(registration.status).toBe(201);
  expect(createdUser).toMatchObject({ id: expect.any(String), email, name: "E2E Player" });
  expect(createdUser).not.toHaveProperty("passwordHash");

  const login = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password }),
  });

  const result = await login.json() as { accessToken?: string };
  expect(login.status).toBe(200);
  expect(result.accessToken).toEqual(expect.any(String));
  expect(result.accessToken).not.toBe("");

  const accessToken = result.accessToken;
  expect((await prisma.wallet.findUniqueOrThrow({where:{userId: createdUser.id}})).balanceCents).toBe(1000);
  const initialBalanceCents = 1000;
  const amountCents = 300;
  const expectedBalanceCents = 700;
  const userId = createdUser.id;
  const wallet = await prisma.wallet.update({
    where: { userId },
    data: { balanceCents: initialBalanceCents },
  });

  const authorization = { Authorization: `Bearer ${accessToken}` };
  const betRequest = {
    method: "POST",
    headers: {
      ...headers,
      ...authorization,
      "Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify({ amountCents }),
  };

  expect((await fetch(`${baseUrl}/bets/bet`, betRequest)).status).toBe(403);
  await prisma.user.update({ where: { id: createdUser.id }, data: { role: "MANAGER" } });
  const firstBetResponse = await fetch(`${baseUrl}/bets/bet`, betRequest);
  expect(firstBetResponse.status).toBe(200);
  const firstBet = await firstBetResponse.json() as { bet: { id: string } };
  expect(firstBet.bet).toMatchObject({
    id: expect.any(String),
    userId,
    amountCents,
  });

  const repeatedBetResponse = await fetch(`${baseUrl}/bets/bet`, betRequest);
  expect(repeatedBetResponse.status).toBe(200);
  expect(await repeatedBetResponse.json()).toEqual(firstBet);

  const balanceResponse = await fetch(`${baseUrl}/wallets`, {
    headers: authorization,
  });
  expect(balanceResponse.status).toBe(200);
  expect(await balanceResponse.json()).toMatchObject({
    id: wallet.id,
    balanceCents: expectedBalanceCents,
  });

  const bets = await prisma.bet.findMany({ where: { userId } });
  expect(bets.map((bet) => bet.id)).toEqual([firstBet.bet.id]);

  const entries = await prisma.walletEntry.findMany({
    where: { walletId: wallet.id },
  });
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({
    betId: firstBet.bet.id,
    amountCents,
    balanceAfterCents: expectedBalanceCents,
  });
});
