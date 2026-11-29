ALTER TABLE "duels" ADD COLUMN "tableId" UUID, ADD COLUMN "nextId" UUID,
 ADD COLUMN "hostReady" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "guestReady" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "duels_tableId_nextId_idx" ON "duels"("tableId","nextId");
ALTER TABLE "poker_analyses" ADD COLUMN "duelId" UUID;
CREATE UNIQUE INDEX "poker_analyses_userId_duelId_key" ON "poker_analyses"("userId","duelId");
