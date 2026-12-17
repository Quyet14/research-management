CREATE TABLE `IdempotencyRecord` (
  `id` CHAR(36) NOT NULL,
  `actorId` CHAR(36) NOT NULL,
  `key` VARCHAR(200) NOT NULL,
  `scope` VARCHAR(255) NOT NULL,
  `requestHash` CHAR(64) NOT NULL,
  `resourceType` VARCHAR(60) NOT NULL,
  `resourceId` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `IdempotencyRecord_actorId_key_key` (`actorId`, `key`),
  INDEX `IdempotencyRecord_resourceType_resourceId_createdAt_idx` (`resourceType`, `resourceId`, `createdAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
