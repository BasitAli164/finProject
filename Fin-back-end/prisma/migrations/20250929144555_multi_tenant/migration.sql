-- AlterTable
ALTER TABLE "Asset" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "BillingSettings" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "CashFlow" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Category" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Guest" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Hotel" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "HousekeepingTask" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Liability" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "MenuItem" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "OTASettings" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "OwnerEquity" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentMethod" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Permission" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "RestaurantOrder" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "RestaurantTable" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Revenue" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Role" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "RolePermission" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Room" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "RoomType" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN "tenantId" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "tenantId" INTEGER;
