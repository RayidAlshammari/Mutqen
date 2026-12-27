-- Hide the two demo accounts and everything they show, as Rayid asked (Dec 27): Noura's freelancer
-- account (mutqen@mutqen.demo) with her services, ratings and orders, and the demo customer
-- (customer@mutqen.demo) with their briefs and orders. Nothing is deleted.
-- Archived accounts drop out of every page and admin figure, and cannot sign in; their services
-- leave the catalog. Open sign-ins of these two accounts end now.
-- To bring them back: set "archived_at" = NULL on the two accounts and "active" = true on
-- mutqen@'s services (as 0006 did). On a fresh database this runs before the seed and changes nothing.
UPDATE "user" SET "archived_at" = now() WHERE "email" IN ('customer@mutqen.demo', 'mutqen@mutqen.demo') AND "archived_at" IS NULL;--> statement-breakpoint
UPDATE "service" SET "active" = false WHERE "seller_id" IN (SELECT "id" FROM "user" WHERE "email" = 'mutqen@mutqen.demo' AND "archived_at" IS NOT NULL);--> statement-breakpoint
UPDATE "session" SET "expires_at" = now() WHERE "user_id" IN (SELECT "id" FROM "user" WHERE "email" IN ('customer@mutqen.demo', 'mutqen@mutqen.demo')) AND "expires_at" > now();
