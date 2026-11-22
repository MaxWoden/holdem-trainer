import "reflect-metadata";
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "@jest/globals";
import type { INestApplication } from "@nestjs/common";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { playResponseSchema, type PlayRequest } from "../src/games/rules/game-round.js";
import { deleteTestPlayer, getTestDatabaseUrl } from "./support/test-database.js";

const email = `games-${randomUUID()}@example.com`;
const password = randomBytes(24).toString("hex");
let app: INestApplication | undefined;
let prisma: PrismaService | undefined;
let baseUrl: string;
let accessToken: string;
let userId: string;

const headers = { "Content-Type": "application/json" };

beforeAll(async () => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  process.env.JWT_SECRET = randomBytes(32).toString("hex");

  await import("@nestjs/core");
  const { createApp } = await import("../src/create-app.js");
  app = await createApp({ logger: false, abortOnError: false });
  const database = app.get<PrismaService>(PrismaService);
  prisma = database;
  await app.listen(0, "127.0.0.1");
  baseUrl = await app.getUrl();

  const registration = await post("/auth/register", { name: "Games E2E Player", email, password });
  expect(registration.status).toBe(201);
  ({ id: userId } = await registration.json() as { id: string });

  const login = await post("/auth/login", { email, password });
  expect(login.status).toBe(200);
  ({ accessToken } = await login.json() as { accessToken: string });

  await database.wallet.update({
    where: { userId },
    data: { balanceCents: 5000 },
  });
});

afterAll(async () => {
  try {
    if (prisma && userId) await deleteTestPlayer(prisma, email);
  } finally {
    try {
      await app?.close();
    } finally {
      await prisma?.$disconnect();
    }
  }
});

function post(path: string, body: unknown, extraHeaders?: Record<string, string>) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { ...headers, ...extraHeaders },
    body: JSON.stringify(body),
  });
}

function play(input: unknown, key = randomUUID()) {
  return post("/bets/play", input, {
    Authorization: `Bearer ${accessToken}`,
    "Idempotency-Key": key,
  });
}

const cases: { label: string; input: PlayRequest; stake: number }[] = [
  { label: "coin flip", input: { game: "coin-flip", amountCents: 10, side: "heads" }, stake: 10 },
  { label: "dice", input: { game: "dice", amountCents: 15, bet: "sum", target: 7 }, stake: 15 },
  { label: "roulette", input: { game: "roulette", bets: [{ type: "number", value: 0, amount: 10 }, { type: "black", amount: 5 }, { type: "red", amount: 5 }] }, stake: 20 },
  { label: "slots fruits", input: { game: "slots", variantId: "fruits", amountCents: 10 }, stake: 10 },
  { label: "slots zeus", input: { game: "slots", variantId: "zeus", amountCents: 25 }, stake: 25 },
  { label: "slots dogs", input: { game: "slots", variantId: "dogs", amountCents: 5 }, stake: 5 },
];

it.each(cases)("settles $label once when two requests use the same key", async ({ input, stake }) => {
  if (!prisma) throw new Error("Prisma is unavailable");
  const startingWallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
  const key = randomUUID();
  const replies = await Promise.all([play(input, key), play(input, key)]);
  expect(replies.map(reply => reply.status)).toEqual([200, 200]);

  const [first, replay] = await Promise.all(replies.map(reply => reply.json()));
  const result = playResponseSchema.parse(first);
  expect(replay).toEqual(first);
  expect(result.amountCents).toBe(stake);
  expect(result.outcome.game).toBe(input.game);
  expect(result.balanceCents).toBe(startingWallet.balanceCents - stake + result.payoutCents);

  const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
  expect(wallet.balanceCents).toBe(result.balanceCents);
  const savedBet = await prisma.bet.findUniqueOrThrow({
    where: { id: result.betId },
    include: { walletEntry: true },
  });
  expect(savedBet.gameResult).toEqual(result.outcome);
  expect(savedBet.walletEntry).toMatchObject({
    walletId: wallet.id,
    amountCents: stake,
    payoutCents: result.payoutCents,
    balanceAfterCents: result.balanceCents,
  });

  switch (result.outcome.game) {
    case "coin-flip":
      expect(result.payoutCents).toBe(result.outcome.result === "heads" ? stake * 2 : 0);
      expect((await play({ ...input, side: "tails" }, key)).status).toBe(409);
      break;
    case "dice":
      expect(result.outcome.dice).toHaveLength(2);
      expect(result.payoutCents).toBe(result.outcome.dice[0] + result.outcome.dice[1] === 7 ? stake * 5 : 0);
      break;
    case "roulette":
      if (result.outcome.number === 0) expect(result.payoutCents).toBe(360);
      else expect(result.payoutCents).toBe(10);
      break;
    case "slots": {
      const rows = result.outcome.variantId === "fruits" ? 3 : 5;
      const columns = result.outcome.variantId === "zeus" ? 5 : 3;
      expect(result.outcome.grid).toHaveLength(rows);
      expect(result.outcome.grid.every(row => row.length === columns)).toBe(true);
      break;
    }
  }
});

it("lists only today's payouts and emits one event per committed win", async () => {
  if (!prisma) throw new Error("Prisma is unavailable");

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(new Date());
  const start = new Date(today + "T00:00:00+03:00").getTime();
  const fixture = {
    userId,
    amountCents: 20,
    gameRequestHash: "fixture",
    gameResult: { game: "roulette", number: 1 },
  };
  const [yesterday, todayWin, todayLoss, tomorrow] = Array.from({ length: 4 }, () => randomUUID());
  await prisma.bet.createMany({
    data: [
      { ...fixture, id: yesterday, payoutCents: 10, createdAt: new Date(start - 1) },
      { ...fixture, id: todayWin, payoutCents: 10, createdAt: new Date(start) },
      { ...fixture, id: todayLoss, payoutCents: 0, createdAt: new Date(start + 1) },
      { ...fixture, id: tomorrow, payoutCents: 10, createdAt: new Date(start + 86_400_000) },
    ],
  });

  const initial = await fetch(baseUrl + "/wins");
  expect(initial.status).toBe(200);
  const entries = await initial.json();
  expect(entries).toContainEqual({
    betId: todayWin,
    userName: "Games E2E Player",
    gameTitle: "Европейская рулетка",
    payoutCents: 10,
  });
  for (const betId of [yesterday, todayLoss, tomorrow]) {
    expect(entries).not.toContainEqual(expect.objectContaining({ betId }));
  }

  const abort = new AbortController();
  const stream = await fetch(baseUrl + "/wins/stream", {
    signal: AbortSignal.any([abort.signal, AbortSignal.timeout(4000)]),
  });
  const reader = stream.body?.getReader();
  try {
    expect(stream.headers.get("content-type")).toContain("text/event-stream");
    if (!reader) throw new Error("SSE response has no body");
    const activeReader = reader;
    const decoder = new TextDecoder();
    let received = "";
    async function nextWin() {
      while (!received.includes("\n\n")) {
        const chunk = await activeReader.read();
        if (chunk.done) throw new Error("SSE stream closed early");
        received += decoder.decode(chunk.value, { stream: true });
      }
      const boundary = received.indexOf("\n\n");
      const frame = received.slice(0, boundary);
      received = received.slice(boundary + 2);
      expect(frame).toContain("event: win");
      return frame;
    }

    const roulette = cases[2].input;
    const key = randomUUID();
    const first = playResponseSchema.parse(await (await play(roulette, key)).json());
    expect(await nextWin()).toContain(JSON.stringify({ betId: first.betId }));

    const replay = await play(roulette, key);
    expect((await replay.json()).betId).toBe(first.betId);
    const second = playResponseSchema.parse(await (await play(roulette)).json());
    expect(await nextWin()).toContain(JSON.stringify({ betId: second.betId }));

    const updated = await (await fetch(baseUrl + "/wins")).json();
    expect(updated).toContainEqual(expect.objectContaining({
      betId: second.betId,
      payoutCents: second.payoutCents,
    }));
  } finally {
    abort.abort();
    await reader?.cancel().catch(() => undefined);
  }
}, 10_000);

it("rejects invalid and unaffordable bets without writing a round", async () => {
  if (!prisma) throw new Error("Prisma is unavailable");
  const before = await prisma.bet.count({ where: { userId } });
  const anonymous = await post("/bets/play", cases[0].input, { "Idempotency-Key": randomUUID() });
  expect(anonymous.status).toBe(401);
  await anonymous.body?.cancel();

  const invalid = await play({ game: "roulette", bets: [{ type: "number", value: 37, amount: 10 }] });
  expect(invalid.status).toBe(400);
  await invalid.body?.cancel();

  await prisma.wallet.update({ where: { userId }, data: { balanceCents: 0 } });
  const insufficient = await play({ game: "slots", variantId: "fruits", amountCents: 10 });
  expect(insufficient.status).toBe(400);
  expect(await insufficient.json()).toMatchObject({ messages: ["Недостаточный баланс"] });
  expect(await prisma.bet.count({ where: { userId } })).toBe(before);
});
