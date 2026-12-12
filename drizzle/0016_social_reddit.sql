ALTER TYPE "public"."social_platform" ADD VALUE IF NOT EXISTS 'reddit';--> statement-breakpoint
ALTER TABLE "social_outbox" ADD COLUMN IF NOT EXISTS "post_target" text DEFAULT '' NOT NULL;--> statement-breakpoint
DROP INDEX IF EXISTS "social_outbox_listing_platform_idx";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "social_outbox_listing_platform_target_idx" ON "social_outbox" USING btree ("listing_id","platform","post_target");