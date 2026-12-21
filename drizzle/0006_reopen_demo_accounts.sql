-- Reopen two sample accounts for product demos, under clearer addresses:
-- buyer@mutqen.demo -> customer@mutqen.demo, seller@mutqen.demo -> mutqen@mutqen.demo.
-- The freelancer's services return to the catalog. All other sample accounts stay archived.
-- On a fresh database this runs before the seed and changes nothing.
UPDATE "user" SET "email" = 'customer@mutqen.demo', "archived_at" = NULL WHERE "email" = 'buyer@mutqen.demo' AND NOT EXISTS (SELECT 1 FROM "user" WHERE "email" = 'customer@mutqen.demo');--> statement-breakpoint
UPDATE "user" SET "email" = 'mutqen@mutqen.demo', "archived_at" = NULL WHERE "email" = 'seller@mutqen.demo' AND NOT EXISTS (SELECT 1 FROM "user" WHERE "email" = 'mutqen@mutqen.demo');--> statement-breakpoint
UPDATE "service" SET "active" = true WHERE "seller_id" IN (SELECT "id" FROM "user" WHERE "email" = 'mutqen@mutqen.demo');
