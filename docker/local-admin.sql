BEGIN;
WITH created AS (
  INSERT INTO users (id, name, email, "passwordHash", role)
  VALUES (gen_random_uuid(), 'admin', 'admin@gmail.com', '$2b$12$l/AfCqsiBevGXUoIsutJ0umomWLGq/ssSiGJclB.hdOkjFPPsshWe', 'ADMIN')
  ON CONFLICT (email) DO NOTHING
  RETURNING id
)
INSERT INTO wallets (id, "userId", "balanceCents")
SELECT gen_random_uuid(), id, 1000 FROM created;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM users WHERE email = 'admin@gmail.com' AND role = 'ADMIN') THEN
    RAISE EXCEPTION 'Local administrator email already belongs to another user';
  END IF;
END $$;
COMMIT;
