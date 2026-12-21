-- Give the two demo accounts (customer@ and mutqen@) a clean start for demos.
-- Their old sample history moves to archived sample accounts, which are hidden everywhere.
-- Nothing is deleted. On a database without these accounts, nothing changes.
DO $$
DECLARE
  c text := (SELECT "id" FROM "user" WHERE "email" = 'customer@mutqen.demo');
  m text := (SELECT "id" FROM "user" WHERE "email" = 'mutqen@mutqen.demo');
  xb text := (SELECT "id" FROM "user" WHERE "archived_at" IS NOT NULL AND "role" = 'buyer' ORDER BY "created_at" LIMIT 1);
  xs text := (SELECT "id" FROM "user" WHERE "archived_at" IS NOT NULL AND "role" = 'seller' ORDER BY "created_at" LIMIT 1);
  xsvc text := (SELECT "id" FROM "service" WHERE "seller_id" = (SELECT "id" FROM "user" WHERE "archived_at" IS NOT NULL AND "role" = 'seller' ORDER BY "created_at" LIMIT 1) ORDER BY "created_at" LIMIT 1);
BEGIN
  IF c IS NULL OR m IS NULL OR xb IS NULL OR xs IS NULL OR xsvc IS NULL THEN
    RETURN;
  END IF;
  -- The freelancer's past orders and reviews move to an archived freelancer.
  UPDATE "review" SET "seller_id" = xs, "service_id" = xsvc WHERE "seller_id" = m;
  UPDATE "order" SET "seller_id" = xs, "service_id" = xsvc WHERE "seller_id" = m;
  -- The customer's past orders, reviews, briefs and managed requests move to an archived customer.
  UPDATE "review" SET "buyer_id" = xb WHERE "buyer_id" = c;
  UPDATE "order" SET "buyer_id" = xb WHERE "buyer_id" = c;
  UPDATE "brief" SET "owner_id" = xb WHERE "owner_id" = c;
  UPDATE "managed_request" SET "buyer_id" = xb WHERE "buyer_id" = c;
  -- Old notifications are marked as read.
  UPDATE "notification" SET "read_at" = now() WHERE "user_id" IN (c, m) AND "read_at" IS NULL;
END $$;
