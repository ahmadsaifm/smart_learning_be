-- AlterTable
ALTER TABLE `assignments` ADD COLUMN `type` ENUM('file', 'test') NOT NULL DEFAULT 'file';

-- AlterTable
ALTER TABLE `submissions` ADD COLUMN `answerText` TEXT NULL,
    ADD COLUMN `feedback` TEXT NULL,
    ADD COLUMN `gradedAt` DATETIME(3) NULL,
    ADD COLUMN `gradedById` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `test_questions` (
    `id` VARCHAR(191) NOT NULL,
    `assignmentId` VARCHAR(191) NOT NULL,
    `type` ENUM('multiple_choice', 'essay') NOT NULL,
    `question` TEXT NOT NULL,
    `options` JSON NULL,
    `correctAnswer` VARCHAR(191) NULL,
    `points` INTEGER NOT NULL DEFAULT 1,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `submission_answers` (
    `id` VARCHAR(191) NOT NULL,
    `submissionId` VARCHAR(191) NOT NULL,
    `questionId` VARCHAR(191) NOT NULL,
    `answer` TEXT NULL,
    `autoScore` INTEGER NULL,
    `finalScore` INTEGER NULL,

    UNIQUE INDEX `submission_answers_submissionId_questionId_key`(`submissionId`, `questionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_gradedById_fkey` FOREIGN KEY (`gradedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `test_questions` ADD CONSTRAINT `test_questions_assignmentId_fkey` FOREIGN KEY (`assignmentId`) REFERENCES `assignments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_answers` ADD CONSTRAINT `submission_answers_submissionId_fkey` FOREIGN KEY (`submissionId`) REFERENCES `submissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_answers` ADD CONSTRAINT `submission_answers_questionId_fkey` FOREIGN KEY (`questionId`) REFERENCES `test_questions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
