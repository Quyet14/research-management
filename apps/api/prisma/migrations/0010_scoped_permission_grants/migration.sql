CREATE TABLE `UserPermissionGrant` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `permission` VARCHAR(120) NOT NULL,
  `scopeType` ENUM('HOSPITAL', 'UNIT', 'PROJECT', 'CLASS', 'ORG', 'SELF') NOT NULL,
  `scopeId` CHAR(36) NULL,
  `validFrom` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `validUntil` DATETIME(3) NULL,
  `revokedAt` DATETIME(3) NULL,
  `grantedById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `UserPermissionGrant_user_valid_idx` (`userId`, `permission`, `revokedAt`, `validFrom`, `validUntil`),
  INDEX `UserPermissionGrant_scopeType_scopeId_idx` (`scopeType`, `scopeId`),
  CONSTRAINT `UserPermissionGrant_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
