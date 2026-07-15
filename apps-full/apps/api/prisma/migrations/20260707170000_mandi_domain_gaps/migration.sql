-- AlterTable: daily_arrivals gains PARTIALLY_SOLD status
ALTER TABLE `daily_arrivals` MODIFY COLUMN `status` ENUM('PENDING', 'READY_FOR_SALE', 'PARTIALLY_SOLD', 'SOLD', 'CANCELLED') NOT NULL DEFAULT 'PENDING';

-- AlterTable: sales — split-sale support (drop 1:1 uniqueness on arrivalId) and money fields.
-- The replacement index must be added before the unique index is dropped: MySQL/InnoDB requires
-- the arrivalId foreign key to stay covered by an index at every point in the migration.
ALTER TABLE `sales` ADD INDEX `sales_arrivalId_idx`(`arrivalId`);
ALTER TABLE `sales` DROP INDEX `sales_arrivalId_key`;
ALTER TABLE `sales`
  ADD COLUMN `quantity` DECIMAL(12, 3) NULL,
  ADD COLUMN `rateUnit` ENUM('KG', 'MANN') NOT NULL DEFAULT 'KG',
  ADD COLUMN `containerCount` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `tareWeightPerContainerKg` DECIMAL(8, 3) NOT NULL DEFAULT 0,
  ADD COLUMN `wastagePercent` DECIMAL(5, 2) NOT NULL DEFAULT 0;

-- Backfill quantity for existing rows: grossAmount = quantity * sellingRate held under the old
-- formula, so this recovers the original billed quantity exactly.
UPDATE `sales` SET `quantity` = `totalAmount` / `sellingRate` WHERE `quantity` IS NULL;

ALTER TABLE `sales` MODIFY COLUMN `quantity` DECIMAL(12, 3) NOT NULL;

-- CreateTable: crate_transactions
CREATE TABLE `crate_transactions` (
    `id` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `farmerId` VARCHAR(191) NULL,
    `buyerId` VARCHAR(191) NULL,
    `direction` ENUM('ISSUED_TO_FARMER', 'RETURNED_BY_FARMER', 'ISSUED_TO_BUYER', 'RETURNED_BY_BUYER') NOT NULL,
    `quantity` INTEGER NOT NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deletedAt` DATETIME(3) NULL,

    INDEX `crate_transactions_dalalId_farmerId_idx`(`dalalId`, `farmerId`),
    INDEX `crate_transactions_dalalId_buyerId_idx`(`dalalId`, `buyerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `crate_transactions` ADD CONSTRAINT `crate_transactions_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `crate_transactions` ADD CONSTRAINT `crate_transactions_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `crate_transactions` ADD CONSTRAINT `crate_transactions_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
