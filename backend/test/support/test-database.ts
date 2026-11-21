import "dotenv/config";
import type { PrismaService } from "../../src/prisma/prisma.service.js";


export function getTestDatabaseUrl(): string {
  const explicitUrl = process.env.TEST_DATABASE_URL;
  const configuredUrl = explicitUrl || process.env.DATABASE_URL;
  if (!configuredUrl || !URL.canParse(configuredUrl)) {
    throw new Error(
      "Set a valid TEST_DATABASE_URL or configure DATABASE_URL in backend/.env",
    );
  }

  const databaseUrl = new URL(configuredUrl);
  if (!["postgres:", "postgresql:"].includes(databaseUrl.protocol)) {
    throw new Error("The test database URL must use PostgreSQL");
  }

  if (!explicitUrl) {
    const localHosts = ["localhost", "127.0.0.1", "[::1]"];
    if (!localHosts.includes(databaseUrl.hostname)) {
      throw new Error("Set TEST_DATABASE_URL explicitly for non-local PostgreSQL");
    }
    databaseUrl.pathname = "/fishka_test";
  }

  if (databaseUrl.pathname !== "/fishka_test") {
    throw new Error("TEST_DATABASE_URL must point to the fishka_test database");
  }

  return databaseUrl.href;
}

export function deleteTestPlayer(prisma: PrismaService, email: string) {
  return prisma.$transaction([
    prisma.walletEntry.deleteMany({ where: { wallet: { user: { email } } } }),
    prisma.bet.deleteMany({ where: { user: { email } } }),
    prisma.wallet.deleteMany({ where: { user: { email } } }),
    prisma.user.deleteMany({ where: { email } }),
  ]);
}
