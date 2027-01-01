-- AlterTable
ALTER TABLE `approval_steps` MODIFY `approverPosition` ENUM('guru', 'wali_kelas', 'bp_bk', 'kurikulum', 'kesiswaan', 'sarpras', 'kepala_sekolah', 'kepala_program') NOT NULL;

-- AlterTable
ALTER TABLE `staff_assignments` MODIFY `position` ENUM('guru', 'wali_kelas', 'bp_bk', 'kurikulum', 'kesiswaan', 'sarpras', 'kepala_sekolah', 'kepala_program') NOT NULL;

-- AlterTable
ALTER TABLE `users` MODIFY `role` ENUM('teacher', 'student', 'admin', 'kepala_sekolah') NOT NULL;
