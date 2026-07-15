-- DropForeignKey
ALTER TABLE `crate_transactions` DROP FOREIGN KEY `crate_transactions_buyerId_fkey`;

-- DropForeignKey
ALTER TABLE `crate_transactions` DROP FOREIGN KEY `crate_transactions_farmerId_fkey`;

-- AddForeignKey
ALTER TABLE `crate_transactions` ADD CONSTRAINT `crate_transactions_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `crate_transactions` ADD CONSTRAINT `crate_transactions_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyer_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
