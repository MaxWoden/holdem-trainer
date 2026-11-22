ALTER TABLE "bets"
    ADD COLUMN "gameRequestHash" TEXT,
    ADD COLUMN "gameResult" JSONB,
    ADD COLUMN "payoutCents" INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT "bets_payout_nonnegative" CHECK ("payoutCents" >= 0),
    ADD CONSTRAINT "bets_round_both_fields" CHECK (
      ("gameRequestHash" IS NULL) = ("gameResult" IS NULL)
    );

ALTER TABLE "wallet_entries"
    ADD COLUMN "payoutCents" INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT "wallet_entries_payout_nonnegative" CHECK ("payoutCents" >= 0);
