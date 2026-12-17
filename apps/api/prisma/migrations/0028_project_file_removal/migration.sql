ALTER TABLE `ProjectFile`
  ADD COLUMN `removedAt` DATETIME(3) NULL,
  ADD COLUMN `removedById` CHAR(36) NULL,
  ADD INDEX `ProjectFile_projectId_removedAt_idx` (`projectId`, `removedAt`);
