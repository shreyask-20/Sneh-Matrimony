-- AlterTable: record when a payment was actually captured
ALTER TABLE "Payment" ADD COLUMN     "paidAt" TIMESTAMP(3);

-- Backfill so existing paid rows report a real payment date instead of null.
-- Idempotent: only touches rows where "paidAt" has not already been set.
UPDATE "Payment" SET "paidAt" = "createdAt" WHERE "status" = 'PAID' AND "paidAt" IS NULL;