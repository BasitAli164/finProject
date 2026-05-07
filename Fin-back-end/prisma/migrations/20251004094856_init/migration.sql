-- AlterTable
ALTER TABLE "Revenue" ADD COLUMN "clientId" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "clientName" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "department" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "distribution" JSONB;
ALTER TABLE "Revenue" ADD COLUMN "estimatedHours" INTEGER;
ALTER TABLE "Revenue" ADD COLUMN "hrAllocation" JSONB;
ALTER TABLE "Revenue" ADD COLUMN "progress" INTEGER;
ALTER TABLE "Revenue" ADD COLUMN "projectManager" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "projectName" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "projectType" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "status" TEXT;
ALTER TABLE "Revenue" ADD COLUMN "teamMembers" JSONB;
ALTER TABLE "Revenue" ADD COLUMN "trainerAllocation" JSONB;
