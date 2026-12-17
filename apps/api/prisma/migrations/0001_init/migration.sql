CREATE TABLE `OrgUnit` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), UNIQUE INDEX `OrgUnit_code_key` (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `User` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(254) NOT NULL,
  `passwordHash` VARCHAR(191) NOT NULL,
  `fullName` VARCHAR(191) NOT NULL,
  `role` ENUM('ADMIN_TECH','MANAGER','OFFICER_NCKH','UNIT_HEAD','STAFF') NOT NULL DEFAULT 'STAFF',
  `orgUnitId` CHAR(36) NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `failedLogins` INTEGER NOT NULL DEFAULT 0,
  `lockedUntil` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`), UNIQUE INDEX `User_email_key` (`email`),
  INDEX `User_role_idx` (`role`), INDEX `User_orgUnitId_idx` (`orgUnitId`),
  CONSTRAINT `User_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `OrgUnit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `Session` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `familyId` CHAR(36) NOT NULL,
  `tokenHash` VARCHAR(191) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `revokedAt` DATETIME(3) NULL,
  `userAgent` VARCHAR(191) NULL,
  `ip` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), UNIQUE INDEX `Session_tokenHash_key` (`tokenHash`),
  INDEX `Session_userId_idx` (`userId`), INDEX `Session_familyId_idx` (`familyId`), INDEX `Session_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `ResearchProject` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `title` VARCHAR(300) NOT NULL,
  `summary` TEXT NOT NULL,
  `field` VARCHAR(191) NULL,
  `budget` DECIMAL(18,2) NULL,
  `orgUnitId` CHAR(36) NOT NULL,
  `status` ENUM('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','NOT_ACCEPTED') NOT NULL DEFAULT 'DRAFT',
  `rating` ENUM('AVERAGE','GOOD','VERY_GOOD','EXCELLENT') NULL,
  `lastReason` VARCHAR(191) NULL,
  `version` INTEGER NOT NULL DEFAULT 1,
  `createdById` CHAR(36) NOT NULL,
  `submittedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`), UNIQUE INDEX `ResearchProject_code_key` (`code`),
  INDEX `ResearchProject_status_updatedAt_idx` (`status`,`updatedAt`),
  INDEX `ResearchProject_orgUnitId_status_idx` (`orgUnitId`,`status`),
  INDEX `ResearchProject_createdById_idx` (`createdById`),
  CONSTRAINT `ResearchProject_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `OrgUnit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `ProjectMember` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `role` ENUM('PI','MEMBER') NOT NULL,
  `piProjectId` CHAR(36) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), UNIQUE INDEX `ProjectMember_projectId_userId_key` (`projectId`,`userId`),
  UNIQUE INDEX `ProjectMember_piProjectId_key` (`piProjectId`), INDEX `ProjectMember_userId_idx` (`userId`),
  CONSTRAINT `ProjectMember_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `ProjectMember_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

ALTER TABLE `ProjectMember` ADD CONSTRAINT `project_member_pi_pointer_matches_role`
  CHECK ((`role` = 'PI' AND `piProjectId` IS NOT NULL) OR (`role` = 'MEMBER' AND `piProjectId` IS NULL));

CREATE TABLE `WorkflowHistory` (
  `id` CHAR(36) NOT NULL,
  `projectId` CHAR(36) NOT NULL,
  `action` VARCHAR(191) NOT NULL,
  `fromStatus` ENUM('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','NOT_ACCEPTED') NOT NULL,
  `toStatus` ENUM('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','NOT_ACCEPTED') NOT NULL,
  `actorId` CHAR(36) NOT NULL,
  `reason` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), INDEX `WorkflowHistory_projectId_createdAt_idx` (`projectId`,`createdAt`),
  CONSTRAINT `WorkflowHistory_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `ResearchProject`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `OutboxEvent` (
  `id` CHAR(36) NOT NULL,
  `type` VARCHAR(191) NOT NULL,
  `payload` JSON NOT NULL,
  `status` ENUM('PENDING','PROCESSING','DONE','FAILED') NOT NULL DEFAULT 'PENDING',
  `attempts` INTEGER NOT NULL DEFAULT 0,
  `availableAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `lockedAt` DATETIME(3) NULL,
  `lastError` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `processedAt` DATETIME(3) NULL,
  PRIMARY KEY (`id`), INDEX `OutboxEvent_status_availableAt_idx` (`status`,`availableAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `Notification` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `body` TEXT NOT NULL,
  `link` VARCHAR(191) NULL,
  `readAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), INDEX `Notification_userId_readAt_createdAt_idx` (`userId`,`readAt`,`createdAt`),
  CONSTRAINT `Notification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `AuditEvent` (
  `id` CHAR(36) NOT NULL,
  `actorId` CHAR(36) NULL,
  `action` VARCHAR(191) NOT NULL,
  `entityType` VARCHAR(191) NOT NULL,
  `entityId` VARCHAR(191) NOT NULL,
  `meta` JSON NULL,
  `ip` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), INDEX `AuditEvent_entityType_entityId_createdAt_idx` (`entityType`,`entityId`,`createdAt`),
  INDEX `AuditEvent_actorId_createdAt_idx` (`actorId`,`createdAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `ProjectCodeCounter` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

ALTER TABLE `ResearchProject` ADD CONSTRAINT `project_rating_only_when_accepted`
  CHECK ((`status` = 'ACCEPTED' AND `rating` IS NOT NULL) OR (`status` <> 'ACCEPTED' AND `rating` IS NULL));

CREATE TRIGGER `audit_no_update` BEFORE UPDATE ON `AuditEvent`
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'AuditEvent is append-only';
CREATE TRIGGER `audit_no_delete` BEFORE DELETE ON `AuditEvent`
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'AuditEvent is append-only';
