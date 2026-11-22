import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "@jest/globals";
import { BadRequestException } from "@nestjs/common";
import { BetsService } from "../src/bets/bets.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { WalletsService } from "../src/wallets/wallets.service.js";
import { WinsService } from "../src/wins/wins.service.js";
import { deleteTestPlayer, getTestDatabaseUrl } from "./support/test-database.js";

const email = `integration-${randomUUID()}@example.com`;
let prisma: PrismaService;
let betsService: BetsService;

beforeAll(() => {
  process.env.DATABASE_URL = getTestDatabaseUrl();
  prisma = new PrismaService();
  betsService = new BetsService(new WalletsService(prisma), prisma, new WinsService(prisma));
});

afterAll(async () => {
  if (prisma) {
    try {
      await deleteTestPlayer(prisma, email);
    } finally {
      await prisma.$disconnect();
    }
  }
});

it("accepts only one of two concurrent bets when the balance covers one", async () => {
  const player = await prisma.user.create({
    data: {
      name: "Integration Player",
      email,
      wallet: { create: { balanceCents: 1000 } },
    },
  });

  const results = await Promise.allSettled([
    betsService.placeBet(player.id, 700, randomUUID()),
    betsService.placeBet(player.id, 700, randomUUID()),
  ]);

  const accepted = results.find((result) => result.status === "fulfilled");
  const rejected = results.find((result) => result.status === "rejected");
  expect(accepted?.value).toMatchObject({ userId: player.id, amountCents: 700 });
  expect(rejected?.reason).toBeInstanceOf(BadRequestException);
  expect(rejected?.reason).toMatchObject({ message: "Недостаточный баланс" });

  const wallet = await prisma.wallet.findUniqueOrThrow({
    where: { userId: player.id },
    include: { entries: true },
  });
  expect(wallet.balanceCents).toBe(300);
  expect(wallet.entries).toHaveLength(1);
  expect(wallet.entries[0]).toMatchObject({
    betId: accepted?.value.id,
    amountCents: 700,
    balanceAfterCents: 300,
  });

  expect(await prisma.bet.count({ where: { userId: player.id } })).toBe(1);
});
