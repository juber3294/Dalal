-- Add nullable column first so existing rows can be backfilled before the NOT NULL + unique
-- constraint is applied.
ALTER TABLE `sales` ADD COLUMN `billNumber` VARCHAR(191) NULL;

-- Backfill deterministically per-dalal so pre-existing demo/seed sales get a distinct, stable
-- placeholder bill number rather than failing the NOT NULL step below.
UPDATE `sales` s
JOIN (
  SELECT id, dalalId, ROW_NUMBER() OVER (PARTITION BY dalalId ORDER BY createdAt) AS rn
  FROM `sales`
) x ON x.id = s.id
SET s.billNumber = CONCAT('LEGACY-', LPAD(x.rn, 5, '0'))
WHERE s.billNumber IS NULL;

ALTER TABLE `sales` MODIFY `billNumber` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `sales_dalalId_billNumber_key` ON `sales`(`dalalId`, `billNumber`);
