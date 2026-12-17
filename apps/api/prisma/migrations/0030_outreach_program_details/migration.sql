CREATE TABLE `OutreachSpeaker` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `fullName` VARCHAR(200) NOT NULL,
  `jobTitle` VARCHAR(200) NULL,
  `organization` VARCHAR(250) NULL,
  `email` VARCHAR(254) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `OutreachSpeaker_programId_fullName_idx` (`programId`, `fullName`),
  CONSTRAINT `OutreachSpeaker_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `OutreachProgram` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OutreachSession` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `title` VARCHAR(250) NOT NULL,
  `topic` TEXT NOT NULL,
  `startsAt` DATETIME(3) NOT NULL,
  `endsAt` DATETIME(3) NOT NULL,
  `venue` VARCHAR(250) NULL,
  `createdById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `OutreachSession_programId_startsAt_idx` (`programId`, `startsAt`),
  CONSTRAINT `OutreachSession_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `OutreachProgram` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OutreachSessionSpeaker` (
  `sessionId` CHAR(36) NOT NULL,
  `speakerId` CHAR(36) NOT NULL,
  PRIMARY KEY (`sessionId`, `speakerId`),
  INDEX `OutreachSessionSpeaker_speakerId_idx` (`speakerId`),
  CONSTRAINT `OutreachSessionSpeaker_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `OutreachSession` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `OutreachSessionSpeaker_speakerId_fkey` FOREIGN KEY (`speakerId`) REFERENCES `OutreachSpeaker` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OutreachMaterial` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `sessionId` CHAR(36) NULL,
  `title` VARCHAR(250) NOT NULL,
  `description` TEXT NULL,
  `url` VARCHAR(2048) NOT NULL,
  `createdById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `OutreachMaterial_programId_sessionId_idx` (`programId`, `sessionId`),
  CONSTRAINT `OutreachMaterial_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `OutreachProgram` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `OutreachMaterial_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `OutreachSession` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OutreachBudgetLine` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `category` VARCHAR(120) NOT NULL,
  `description` VARCHAR(500) NOT NULL,
  `plannedAmount` DECIMAL(18, 2) NOT NULL,
  `actualAmount` DECIMAL(18, 2) NULL,
  `referenceNo` VARCHAR(100) NULL,
  `enteredById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `OutreachBudgetLine_programId_category_idx` (`programId`, `category`),
  CONSTRAINT `OutreachBudgetLine_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `OutreachProgram` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
