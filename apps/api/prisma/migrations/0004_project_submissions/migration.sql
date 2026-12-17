CREATE TABLE `ProjectSubmissionVersion` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `version` INTEGER NOT NULL,
  `snapshot` JSON NOT NULL,
  `submittedById` CHAR(36) NOT NULL,
  `submittedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ProjectSubmissionVersion_projectId_version_key` (`projectId`, `version`),
  INDEX `ProjectSubmissionVersion_projectId_submittedAt_idx` (`projectId`, `submittedAt`),
  CONSTRAINT `ProjectSubmissionVersion_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `ProjectReturnRequest` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `workflowHistoryId` CHAR(36) NOT NULL,
  `items` JSON NOT NULL,
  `returnedById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ProjectReturnRequest_workflowHistoryId_key` (`workflowHistoryId`),
  INDEX `ProjectReturnRequest_projectId_createdAt_idx` (`projectId`, `createdAt`),
  CONSTRAINT `ProjectReturnRequest_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
