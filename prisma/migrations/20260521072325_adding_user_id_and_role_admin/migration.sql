/*
  Warnings:

  - You are about to drop the column `guruId` on the `assignment` table. All the data in the column will be lost.
  - You are about to drop the column `guruId` on the `material` table. All the data in the column will be lost.
  - The values [guru,siswa] on the enum `User_role` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[user_id]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `teacherId` to the `Assignment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `teacherId` to the `Material` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `assignment` DROP FOREIGN KEY `Assignment_guruId_fkey`;

-- DropForeignKey
ALTER TABLE `material` DROP FOREIGN KEY `Material_guruId_fkey`;

-- DropIndex
DROP INDEX `Assignment_guruId_fkey` ON `assignment`;

-- DropIndex
DROP INDEX `Material_guruId_fkey` ON `material`;

-- AlterTable
ALTER TABLE `assignment` DROP COLUMN `guruId`,
    ADD COLUMN `teacherId` BIGINT NOT NULL;

-- AlterTable
ALTER TABLE `material` DROP COLUMN `guruId`,
    ADD COLUMN `teacherId` BIGINT NOT NULL;

-- AlterTable
ALTER TABLE `user` ADD COLUMN `user_id` VARCHAR(191) NOT NULL,
    MODIFY `role` ENUM('teacher', 'student', 'admin') NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `User_user_id_key` ON `User`(`user_id`);

-- AddForeignKey
ALTER TABLE `Material` ADD CONSTRAINT `Material_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Assignment` ADD CONSTRAINT `Assignment_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
