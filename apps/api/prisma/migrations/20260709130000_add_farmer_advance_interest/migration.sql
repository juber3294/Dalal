-- CreateEnum
-- MySQL enums are inlined as a column constraint, not a separate CREATE TYPE.

-- AlterTable
ALTER TABLE `farmer_advances`
  ADD COLUMN `interestRatePa` DECIMAL(5, 2) NOT NULL DEFAULT 0,
  ADD COLUMN `interestType` ENUM('FLAT', 'COMPOUND_DAILY', 'COMPOUND_MONTHLY') NOT NULL DEFAULT 'FLAT';
