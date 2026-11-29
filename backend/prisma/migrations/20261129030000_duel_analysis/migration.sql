ALTER TABLE "poker_analyses" ADD COLUMN "duelOutcome" TEXT CHECK ("duelOutcome" IN ('HOST', 'GUEST', 'REFUND', 'TIE'));
