CREATE TABLE `ProjectFile` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `storageKey` CHAR(36) NOT NULL,
  `originalName` VARCHAR(255) NOT NULL,
  `mimeType` VARCHAR(120) NOT NULL,
  `size` INTEGER NOT NULL,
  `sha256` CHAR(64) NOT NULL,
  `scanStatus` ENUM('CLEAN', 'INFECTED') NOT NULL,
  `uploadedById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ProjectFile_storageKey_key` (`storageKey`),
  INDEX `ProjectFile_projectId_createdAt_idx` (`projectId`, `createdAt`),
  CONSTRAINT `ProjectFile_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
