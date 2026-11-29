ALTER TABLE "duels"
  ADD COLUMN "cards" TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN "hostDecision" TEXT CHECK ("hostDecision" IN ('CONTINUE', 'FOLD')),
  ADD COLUMN "guestDecision" TEXT CHECK ("guestDecision" IN ('CONTINUE', 'FOLD')),
  ADD COLUMN "outcome" TEXT CHECK ("outcome" IN ('HOST','GUEST','TIE','REFUND'));