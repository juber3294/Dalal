-- AlterTable
ALTER TABLE `voice_commands` MODIFY `detectedIntent` ENUM('ARRIVAL_CREATE', 'PAYMENT_QUERY', 'PRICE_QUERY', 'SALE_QUERY', 'FARMER_SEARCH', 'ADVANCE_QUERY', 'UNKNOWN') NOT NULL;

-- CreateIndex
CREATE INDEX `farmer_advances_dalalId_farmerId_idx` ON `farmer_advances`(`dalalId`, `farmerId`);
