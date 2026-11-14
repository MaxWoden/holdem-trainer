/*
  Warnings:

  - A unique constraint covering the columns `[userId,idempotencyKey]` on the table `bets` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "bets" ADD COLUMN     "idempotencyKey" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "bets_userId_idempotencyKey_key" ON "bets"("userId", "idempotencyKey");
