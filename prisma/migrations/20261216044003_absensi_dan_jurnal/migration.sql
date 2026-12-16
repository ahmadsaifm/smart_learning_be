-- CreateTable
CREATE TABLE `attendances` (
    `id` VARCHAR(191) NOT NULL,
    `teachingId` VARCHAR(191) NOT NULL,
    `studentId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `status` ENUM('present', 'late', 'excused', 'absent') NOT NULL DEFAULT 'present',
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `attendances_teachingId_studentId_date_key`(`teachingId`, `studentId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `teaching_journals` (
    `id` VARCHAR(191) NOT NULL,
    `teachingId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `topic` VARCHAR(191) NOT NULL,
    `activity` VARCHAR(191) NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_teachingId_fkey` FOREIGN KEY (`teachingId`) REFERENCES `teachings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attendances` ADD CONSTRAINT `attendances_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teaching_journals` ADD CONSTRAINT `teaching_journals_teachingId_fkey` FOREIGN KEY (`teachingId`) REFERENCES `teachings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
