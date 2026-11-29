CREATE TABLE "poker_analyses" (
  "id" UUID PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "player1" TEXT[] NOT NULL,
  "player2" TEXT[] NOT NULL,
  "flop" TEXT[] NOT NULL,
  "player1Wins" INTEGER NOT NULL,
  "player2Wins" INTEGER NOT NULL,
  "ties" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "poker_analyses_userId_createdAt_idx" ON "poker_analyses" ("userId", "createdAt");
