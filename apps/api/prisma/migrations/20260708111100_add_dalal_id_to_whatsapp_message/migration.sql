-- AlterTable
ALTER TABLE `whatsapp_messages` ADD COLUMN `dalalId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `whatsapp_messages_dalalId_mobile_createdAt_idx` ON `whatsapp_messages`(`dalalId`, `mobile`, `createdAt`);

-- AddForeignKey
ALTER TABLE `whatsapp_messages` ADD CONSTRAINT `whatsapp_messages_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
