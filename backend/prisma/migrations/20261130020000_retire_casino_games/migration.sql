BEGIN;
CREATE SCHEMA casino_archive;
ALTER TABLE public.bets SET SCHEMA casino_archive;
ALTER TABLE public.wallet_entries SET SCHEMA casino_archive;
COMMIT;
