-- AlterTable
ALTER TABLE `payments` ADD COLUMN `idempotencyKey` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `payments_idempotencyKey_key` ON `payments`(`idempotencyKey`);
