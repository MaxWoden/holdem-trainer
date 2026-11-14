ALTER TABLE "wallets"
ADD CONSTRAINT "wallets_balance_nonnegative"
CHECK ("balanceCents" >= 0);