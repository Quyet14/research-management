CREATE TABLE `ProjectProgressReport` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `period` VARCHAR(80) NOT NULL,
  `percentComplete` INTEGER NOT NULL,
  `achievements` TEXT NOT NULL,
  `issues` TEXT NULL,
  `nextPeriodPlan` TEXT NOT NULL,
  `submittedById` CHAR(36) NOT NULL,
  `submittedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ProjectProgressReport_projectId_period_key` (`projectId`, `period`),
  INDEX `ProjectProgressReport_projectId_submittedAt_idx` (`projectId`, `submittedAt`),
  CONSTRAINT `ProjectProgressReport_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
