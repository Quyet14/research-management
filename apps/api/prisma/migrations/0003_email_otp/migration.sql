ALTER TABLE `User` ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL;

CREATE TABLE `AuthChallenge` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `purpose` ENUM('LOGIN','VERIFY_EMAIL','ACTIVATION','RECOVERY','CHANGE_EMAIL') NOT NULL,
  `state` ENUM('OTP_SENT','VERIFIED','CONSUMED','EXPIRED','CANCELLED','LOCKED','DELIVERY_FAILED') NOT NULL DEFAULT 'OTP_SENT',
  `codeMac` CHAR(64) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `consumedAt` DATETIME(3) NULL,
  `attemptCount` INTEGER NOT NULL DEFAULT 0,
  `resendCount` INTEGER NOT NULL DEFAULT 0,
  `lastSentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `AuthChallenge_userId_purpose_state_createdAt_idx` (`userId`,`purpose`,`state`,`createdAt`),
  INDEX `AuthChallenge_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `AuthChallenge_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
