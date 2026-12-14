ALTER TABLE "user" ADD COLUMN "archived_at" timestamp;--> statement-breakpoint
-- Retire the sample accounts loaded for the demo. Nothing is deleted: the accounts can no longer
-- sign in, their services leave the catalog, and they drop out of admin figures.
-- The admin account stays active. On a fresh database this runs before the seed and changes nothing.
UPDATE "user" SET "archived_at" = now() WHERE "email" LIKE '%@mutqen.demo' AND "role" <> 'admin' AND "archived_at" IS NULL;--> statement-breakpoint
UPDATE "service" SET "active" = false WHERE "seller_id" IN (SELECT "id" FROM "user" WHERE "archived_at" IS NOT NULL);--> statement-breakpoint
DELETE FROM "session" WHERE "user_id" IN (SELECT "id" FROM "user" WHERE "archived_at" IS NOT NULL);
