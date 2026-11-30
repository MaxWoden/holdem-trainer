CREATE TABLE "balance_adjustments" (
 "id" UUID PRIMARY KEY,
 "actorId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "playerId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "delta" INTEGER NOT NULL CHECK ("delta" <> 0),
 "reason" TEXT NOT NULL,
 "before" INTEGER NOT NULL CHECK ("before" >= 0),
 "after" INTEGER NOT NULL CHECK ("after" >= 0 AND "after"::bigint = "before"::bigint + "delta"),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "balance_adjustments_playerId_createdAt_idx" ON "balance_adjustments" ("playerId", "createdAt");
