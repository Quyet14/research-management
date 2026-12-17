ALTER TABLE `AuthChallenge`
  MODIFY COLUMN `purpose` ENUM('LOGIN','VERIFY_EMAIL','ACTIVATION','RECOVERY','CHANGE_EMAIL','STRONG_MFA') NOT NULL;

CREATE TABLE `AccountPolicy` (
  `id` VARCHAR(36) NOT NULL DEFAULT 'default',
  `otpTtlSeconds` INTEGER NOT NULL DEFAULT 300,
  `otpResendSeconds` INTEGER NOT NULL DEFAULT 60,
  `otpMaxResends` INTEGER NOT NULL DEFAULT 3,
  `otpMaxAttempts` INTEGER NOT NULL DEFAULT 5,
  `otpWindowMinutes` INTEGER NOT NULL DEFAULT 15,
  `initialPasswordTtlSeconds` INTEGER NULL,
  `passwordMinLength` INTEGER NOT NULL DEFAULT 12,
  `strongMfaRequired` BOOLEAN NOT NULL DEFAULT false,
  `emailNotificationsEnabled` BOOLEAN NOT NULL DEFAULT true,
  `updatedById` CHAR(36) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `AccountPolicy` (`id`, `otpTtlSeconds`, `otpResendSeconds`, `otpMaxResends`, `otpMaxAttempts`, `otpWindowMinutes`, `passwordMinLength`, `strongMfaRequired`, `emailNotificationsEnabled`, `updatedAt`)
VALUES ('default', 300, 60, 3, 5, 15, 12, false, true, CURRENT_TIMESTAMP(3));

CREATE TABLE `AccountLifecycleEvent` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `actorId` CHAR(36) NULL,
  `action` VARCHAR(60) NOT NULL,
  `reason` TEXT NULL,
  `fromValue` TEXT NULL,
  `toValue` TEXT NULL,
  `meta` JSON NULL,
  `ip` VARCHAR(64) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `AccountLifecycleEvent_userId_createdAt_idx` (`userId`,`createdAt`),
  INDEX `AccountLifecycleEvent_action_createdAt_idx` (`action`,`createdAt`),
  CONSTRAINT `AccountLifecycleEvent_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `EmailChangeRequest` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `targetEmail` VARCHAR(254) NOT NULL,
  `codeMac` CHAR(64) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `attemptCount` INTEGER NOT NULL DEFAULT 0,
  `consumedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `EmailChangeRequest_userId_targetEmail_key` (`userId`,`targetEmail`),
  INDEX `EmailChangeRequest_userId_createdAt_idx` (`userId`,`createdAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PasswordRecoveryRequest` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `codeMac` CHAR(64) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `attemptCount` INTEGER NOT NULL DEFAULT 0,
  `consumedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `PasswordRecoveryRequest_userId_createdAt_idx` (`userId`,`createdAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `StrongMfaEnrollment` (
  `id` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `provider` VARCHAR(30) NOT NULL DEFAULT 'TOTP',
  `secretCipher` TEXT NOT NULL,
  `secretIv` VARCHAR(64) NOT NULL,
  `secretTag` VARCHAR(64) NOT NULL,
  `verifiedAt` DATETIME(3) NULL,
  `revokedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `StrongMfaEnrollment_userId_provider_revokedAt_idx` (`userId`,`provider`,`revokedAt`),
  CONSTRAINT `StrongMfaEnrollment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
