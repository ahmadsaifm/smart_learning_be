-- AlterTable
ALTER TABLE `assignments` ADD COLUMN `periodId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `attendances` ADD COLUMN `periodId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `teaching_journals` ADD COLUMN `periodId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `academic_periods` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `startDate` DATETIME(3) NOT NULL,
    `endDate` DATETIME(3) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `academic_periods_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `assignments` ADD CONSTRAINT `assignments_periodId_fkey` FOREIGN KEY (`periodId`) REFERENCES `academic_periods`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_periodId_fkey` FOREIGN KEY (`periodId`) REFERENCES `academic_periods`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teaching_journals` ADD CONSTRAINT `teaching_journals_periodId_fkey` FOREIGN KEY (`periodId`) REFERENCES `academic_periods`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
