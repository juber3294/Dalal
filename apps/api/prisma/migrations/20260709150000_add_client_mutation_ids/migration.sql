-- AlterTable
ALTER TABLE `daily_arrivals` ADD COLUMN `clientMutationId` VARCHAR(191) NULL;
ALTER TABLE `daily_arrivals` ADD UNIQUE INDEX `daily_arrivals_clientMutationId_key` (`clientMutationId`);

ALTER TABLE `sales` ADD COLUMN `clientMutationId` VARCHAR(191) NULL;
ALTER TABLE `sales` ADD UNIQUE INDEX `sales_clientMutationId_key` (`clientMutationId`);

ALTER TABLE `farmer_advances` ADD COLUMN `clientMutationId` VARCHAR(191) NULL;
ALTER TABLE `farmer_advances` ADD UNIQUE INDEX `farmer_advances_clientMutationId_key` (`clientMutationId`);

ALTER TABLE `voice_commands` ADD COLUMN `clientMutationId` VARCHAR(191) NULL;
ALTER TABLE `voice_commands` ADD UNIQUE INDEX `voice_commands_clientMutationId_key` (`clientMutationId`);
