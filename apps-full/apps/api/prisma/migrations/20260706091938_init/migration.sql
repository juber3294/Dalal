-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `mobile` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'APMC_ADMIN', 'DALAL', 'FARMER', 'BUYER', 'STAFF') NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `refreshToken` TEXT NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `staffDalalId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_mobile_key`(`mobile`),
    INDEX `users_role_status_idx`(`role`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dalal_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `businessName` VARCHAR(191) NOT NULL,
    `licenseNumber` VARCHAR(191) NOT NULL,
    `apmcName` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `commissionPercentage` DECIMAL(5, 2) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `dalal_profiles_userId_key`(`userId`),
    UNIQUE INDEX `dalal_profiles_licenseNumber_key`(`licenseNumber`),
    INDEX `dalal_profiles_apmcName_city_idx`(`apmcName`, `city`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `farmer_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NULL,
    `farmerCode` VARCHAR(191) NOT NULL,
    `village` VARCHAR(191) NOT NULL,
    `address` VARCHAR(191) NULL,
    `bankName` VARCHAR(191) NULL,
    `accountNumber` VARCHAR(191) NULL,
    `upiId` VARCHAR(191) NULL,
    `totalBusiness` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `pendingAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `farmer_profiles_userId_key`(`userId`),
    UNIQUE INDEX `farmer_profiles_farmerCode_key`(`farmerCode`),
    INDEX `farmer_profiles_dalalId_village_idx`(`dalalId`, `village`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `buyer_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NULL,
    `businessName` VARCHAR(191) NOT NULL,
    `businessType` ENUM('HOTEL', 'RESTAURANT', 'RETAIL_SHOP', 'WHOLESALER', 'TRADER') NOT NULL,
    `GSTNumber` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `buyer_profiles_userId_key`(`userId`),
    INDEX `buyer_profiles_businessType_idx`(`businessType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL DEFAULT 'KG',
    `image` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `products_name_key`(`name`),
    INDEX `products_category_status_idx`(`category`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_arrivals` (
    `id` VARCHAR(191) NOT NULL,
    `arrivalNumber` VARCHAR(191) NOT NULL,
    `farmerId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `unit` VARCHAR(191) NOT NULL DEFAULT 'KG',
    `qualityGrade` ENUM('GRADE_A', 'GRADE_B', 'GRADE_C') NOT NULL,
    `vehicleNumber` VARCHAR(191) NULL,
    `driverName` VARCHAR(191) NULL,
    `driverMobile` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `arrivalTime` DATETIME(3) NOT NULL,
    `status` ENUM('PENDING', 'READY_FOR_SALE', 'SOLD', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `daily_arrivals_arrivalNumber_key`(`arrivalNumber`),
    INDEX `daily_arrivals_dalalId_arrivalTime_idx`(`dalalId`, `arrivalTime`),
    INDEX `daily_arrivals_farmerId_status_idx`(`farmerId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sales` (
    `id` VARCHAR(191) NOT NULL,
    `arrivalId` VARCHAR(191) NOT NULL,
    `buyerId` VARCHAR(191) NOT NULL,
    `farmerId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `sellingRate` DECIMAL(12, 2) NOT NULL,
    `totalAmount` DECIMAL(14, 2) NOT NULL,
    `commissionAmount` DECIMAL(14, 2) NOT NULL,
    `expenseAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `farmerPayableAmount` DECIMAL(14, 2) NOT NULL,
    `paymentStatus` ENUM('PENDING', 'PARTIAL', 'PAID', 'FAILED', 'OVERDUE') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `sales_arrivalId_key`(`arrivalId`),
    INDEX `sales_dalalId_createdAt_idx`(`dalalId`, `createdAt`),
    INDEX `sales_farmerId_paymentStatus_idx`(`farmerId`, `paymentStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sale_expenses` (
    `id` VARCHAR(191) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `sale_expenses_dalalId_saleId_idx`(`dalalId`, `saleId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` VARCHAR(191) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `farmerId` VARCHAR(191) NULL,
    `buyerId` VARCHAR(191) NULL,
    `amount` DECIMAL(14, 2) NOT NULL,
    `paymentType` ENUM('CASH', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'ADJUSTMENT') NOT NULL,
    `status` ENUM('PENDING', 'PARTIAL', 'PAID', 'FAILED', 'OVERDUE') NOT NULL DEFAULT 'PENDING',
    `paidAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `payments_saleId_status_idx`(`saleId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` VARCHAR(191) NOT NULL,
    `buyerId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NULL,
    `status` ENUM('DRAFT', 'CREATED', 'ACCEPTED', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'CREATED',
    `totalAmount` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `deliverySlot` VARCHAR(191) NULL,
    `deliveryAddress` VARCHAR(191) NULL,
    `paymentStatus` ENUM('PENDING', 'PARTIAL', 'PAID', 'FAILED', 'OVERDUE') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `orders_buyerId_status_idx`(`buyerId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_items` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `quantity` DECIMAL(12, 3) NOT NULL,
    `expectedRate` DECIMAL(12, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `market_rates` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `minPrice` DECIMAL(12, 2) NOT NULL,
    `maxPrice` DECIMAL(12, 2) NOT NULL,
    `averagePrice` DECIMAL(12, 2) NOT NULL,
    `arrivalQuantity` DECIMAL(12, 3) NOT NULL,
    `demandLevel` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `market_rates_date_demandLevel_idx`(`date`, `demandLevel`),
    UNIQUE INDEX `market_rates_productId_date_key`(`productId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `demand_matches` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `orderItemId` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `arrivalId` VARCHAR(191) NULL,
    `availableQuantity` DECIMAL(12, 3) NOT NULL,
    `suggestedRate` DECIMAL(12, 2) NOT NULL,
    `matchScore` DECIMAL(5, 2) NOT NULL,
    `status` ENUM('SUGGESTED', 'ACCEPTED', 'REJECTED', 'EXPIRED') NOT NULL DEFAULT 'SUGGESTED',
    `reasons` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `demand_matches_orderId_matchScore_idx`(`orderId`, `matchScore`),
    INDEX `demand_matches_dalalId_status_idx`(`dalalId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `whatsapp_accounts` (
    `id` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NOT NULL,
    `phoneNumberId` VARCHAR(191) NOT NULL,
    `businessAccountId` VARCHAR(191) NOT NULL,
    `accessToken` TEXT NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'DISCONNECTED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `whatsapp_accounts_dalalId_phoneNumberId_key`(`dalalId`, `phoneNumberId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `whatsapp_templates` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` ENUM('MARKETING', 'UTILITY', 'AUTHENTICATION', 'SERVICE') NOT NULL,
    `language` VARCHAR(191) NOT NULL DEFAULT 'gu',
    `body` TEXT NOT NULL,
    `status` ENUM('DRAFT', 'APPROVED', 'REJECTED', 'PAUSED') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `whatsapp_templates_name_language_key`(`name`, `language`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `whatsapp_messages` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `sender` VARCHAR(191) NOT NULL,
    `receiver` VARCHAR(191) NOT NULL,
    `mobile` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `direction` ENUM('INBOUND', 'OUTBOUND') NOT NULL,
    `status` ENUM('RECEIVED', 'SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL DEFAULT 'RECEIVED',
    `providerMessageId` VARCHAR(191) NULL,
    `intent` ENUM('MARKET_PRICE_QUERY', 'ACTIVE_LOT_QUERY', 'PAYMENT_QUERY', 'UNKNOWN') NULL,
    `metadata` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `whatsapp_messages_mobile_createdAt_idx`(`mobile`, `createdAt`),
    INDEX `whatsapp_messages_providerMessageId_idx`(`providerMessageId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `market_intelligence_snapshots` (
    `id` VARCHAR(191) NOT NULL,
    `dalalId` VARCHAR(191) NULL,
    `productId` VARCHAR(191) NOT NULL,
    `date` DATETIME(3) NOT NULL,
    `averagePrice` DECIMAL(12, 2) NOT NULL,
    `demandTrend` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    `supplyTrend` ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    `arrivalQuantity` DECIMAL(12, 3) NOT NULL,
    `orderQuantity` DECIMAL(12, 3) NOT NULL,
    `salesQuantity` DECIMAL(12, 3) NOT NULL,
    `predictedDemand` ENUM('LOW', 'MEDIUM', 'HIGH') NULL,
    `expectedPriceChange` DECIMAL(6, 2) NULL,
    `signals` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `market_intelligence_snapshots_date_demandTrend_idx`(`date`, `demandTrend`),
    UNIQUE INDEX `market_intelligence_snapshots_productId_date_dalalId_key`(`productId`, `date`, `dalalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quality_analyses` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `farmerId` VARCHAR(191) NULL,
    `imageUpload` VARCHAR(191) NOT NULL,
    `analysisResult` JSON NOT NULL,
    `qualityGrade` ENUM('GRADE_A', 'GRADE_B', 'GRADE_C') NOT NULL,
    `size` ENUM('SMALL', 'MEDIUM', 'LARGE', 'MIXED') NOT NULL,
    `damagePercentage` DECIMAL(5, 2) NOT NULL,
    `expectedMinPrice` DECIMAL(12, 2) NOT NULL,
    `expectedMaxPrice` DECIMAL(12, 2) NOT NULL,
    `confidenceScore` DECIMAL(5, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `quality_analyses_productId_qualityGrade_idx`(`productId`, `qualityGrade`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `entity` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `oldValue` JSON NULL,
    `newValue` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entity_entityId_idx`(`entity`, `entityId`),
    INDEX `audit_logs_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `type` ENUM('ARRIVAL_CREATED', 'SALE_COMPLETED', 'PAYMENT_RECEIVED', 'ORDER_CREATED', 'PRICE_CHANGED', 'LOW_SUPPLY_ALERT', 'MARKET_RATE_UPDATED') NOT NULL,
    `channel` ENUM('APP', 'WHATSAPP', 'EMAIL') NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `message` VARCHAR(191) NOT NULL,
    `status` ENUM('RECEIVED', 'SENT', 'DELIVERED', 'READ', 'FAILED') NOT NULL DEFAULT 'RECEIVED',
    `metadata` JSON NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `notifications_type_channel_status_idx`(`type`, `channel`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `voice_commands` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `audioUrl` VARCHAR(191) NULL,
    `rawText` TEXT NOT NULL,
    `detectedIntent` ENUM('ARRIVAL_CREATE', 'PAYMENT_QUERY', 'PRICE_QUERY', 'SALE_QUERY', 'FARMER_SEARCH', 'UNKNOWN') NOT NULL,
    `parsedData` JSON NOT NULL,
    `status` ENUM('PARSED', 'CONFIRMED', 'FAILED') NOT NULL DEFAULT 'PARSED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `voice_commands_userId_detectedIntent_status_idx`(`userId`, `detectedIntent`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_staffDalalId_fkey` FOREIGN KEY (`staffDalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dalal_profiles` ADD CONSTRAINT `dalal_profiles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `farmer_profiles` ADD CONSTRAINT `farmer_profiles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `farmer_profiles` ADD CONSTRAINT `farmer_profiles_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `buyer_profiles` ADD CONSTRAINT `buyer_profiles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `buyer_profiles` ADD CONSTRAINT `buyer_profiles_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_arrivals` ADD CONSTRAINT `daily_arrivals_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_arrivals` ADD CONSTRAINT `daily_arrivals_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_arrivals` ADD CONSTRAINT `daily_arrivals_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_arrivalId_fkey` FOREIGN KEY (`arrivalId`) REFERENCES `daily_arrivals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sales` ADD CONSTRAINT `sales_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_expenses` ADD CONSTRAINT `sale_expenses_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `sales`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sale_expenses` ADD CONSTRAINT `sale_expenses_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `sales`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyer_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyer_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `market_rates` ADD CONSTRAINT `market_rates_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `demand_matches` ADD CONSTRAINT `demand_matches_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `demand_matches` ADD CONSTRAINT `demand_matches_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `order_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `demand_matches` ADD CONSTRAINT `demand_matches_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `demand_matches` ADD CONSTRAINT `demand_matches_arrivalId_fkey` FOREIGN KEY (`arrivalId`) REFERENCES `daily_arrivals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `whatsapp_accounts` ADD CONSTRAINT `whatsapp_accounts_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `whatsapp_messages` ADD CONSTRAINT `whatsapp_messages_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `market_intelligence_snapshots` ADD CONSTRAINT `market_intelligence_snapshots_dalalId_fkey` FOREIGN KEY (`dalalId`) REFERENCES `dalal_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `market_intelligence_snapshots` ADD CONSTRAINT `market_intelligence_snapshots_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quality_analyses` ADD CONSTRAINT `quality_analyses_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quality_analyses` ADD CONSTRAINT `quality_analyses_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `voice_commands` ADD CONSTRAINT `voice_commands_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
