ALTER TABLE `daily_arrivals`
  ADD COLUMN `expectedPrice` DECIMAL(12, 2) NULL,
  ADD COLUMN `photoUrl` VARCHAR(191) NULL;
