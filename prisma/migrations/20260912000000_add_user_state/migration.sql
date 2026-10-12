-- AlterTable: add the state the profile's city belongs to
ALTER TABLE "User" ADD COLUMN     "state" TEXT;

-- CreateIndex
CREATE INDEX "User_isApproved_profileVisible_state_idx" ON "User"("isApproved", "profileVisible", "state");