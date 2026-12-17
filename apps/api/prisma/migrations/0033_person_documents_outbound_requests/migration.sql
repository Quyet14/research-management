CREATE TABLE `Person` (
  `id` CHAR(36) NOT NULL,
  `personCode` VARCHAR(60) NOT NULL,
  `employeeCode` VARCHAR(60) NULL,
  `fullName` VARCHAR(200) NOT NULL,
  `email` VARCHAR(254) NULL,
  `phone` VARCHAR(40) NULL,
  `orgUnitId` CHAR(36) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `Person_personCode_key` (`personCode`),
  UNIQUE INDEX `Person_employeeCode_key` (`employeeCode`),
  UNIQUE INDEX `Person_email_key` (`email`),
  INDEX `Person_fullName_idx` (`fullName`),
  INDEX `Person_orgUnitId_idx` (`orgUnitId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `User`
  ADD COLUMN `personId` CHAR(36) NULL,
  ADD INDEX `User_personId_idx` (`personId`),
  ADD CONSTRAINT `User_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `Person` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `LearnerAccountRequest`
  ADD COLUMN `personId` CHAR(36) NULL,
  ADD INDEX `LearnerAccountRequest_personId_idx` (`personId`),
  ADD CONSTRAINT `LearnerAccountRequest_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `Person` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO `Person` (`id`, `personCode`, `fullName`, `email`, `phone`, `orgUnitId`, `createdAt`, `updatedAt`)
SELECT UUID(), CONCAT('HV-', REPLACE(UPPER(request.`id`), '-', '')), request.`fullName`, LOWER(request.`email`),
       request.`phone`, NULL, request.`createdAt`, request.`updatedAt`
FROM `LearnerAccountRequest` request
WHERE NOT EXISTS (SELECT 1 FROM `Person` person WHERE person.`email` = LOWER(request.`email`));

UPDATE `LearnerAccountRequest` request
JOIN `Person` person ON person.`email` = LOWER(request.`email`)
SET request.`personId` = person.`id`;

UPDATE `User` user
JOIN `Person` person ON person.`email` = LOWER(user.`email`)
SET user.`personId` = person.`id`;

ALTER TABLE `TrainingCertificate`
  MODIFY COLUMN `status` ENUM('DRAFT','SIGN_PENDING','SIGNED','ISSUED','PUBLISHED','RETURNED','SIGN_FAILED') NOT NULL DEFAULT 'DRAFT';

CREATE TABLE `TrainingDocument` (
  `id` CHAR(36) NOT NULL,
  `documentType` ENUM('ADMISSION','ASSIGNMENT','RESULT_CONFIRMATION','ADJUSTMENT','COMPLETION_CERTIFICATE') NOT NULL,
  `serialNo` VARCHAR(60) NULL,
  `title` VARCHAR(250) NOT NULL,
  `content` JSON NOT NULL,
  `enrollmentId` CHAR(36) NULL,
  `planId` CHAR(36) NULL,
  `requestId` CHAR(36) NULL,
  `status` ENUM('DRAFT','SIGN_PENDING','SIGNED','ISSUED','PUBLISHED','RETURNED','SIGN_FAILED') NOT NULL DEFAULT 'DRAFT',
  `version` INTEGER NOT NULL DEFAULT 1,
  `createdById` CHAR(36) NOT NULL,
  `signedById` CHAR(36) NULL,
  `signedAt` DATETIME(3) NULL,
  `signedDocumentKey` VARCHAR(100) NULL,
  `signedDocumentSha256` CHAR(64) NULL,
  `issuedById` CHAR(36) NULL,
  `issuedAt` DATETIME(3) NULL,
  `publishedById` CHAR(36) NULL,
  `publishedAt` DATETIME(3) NULL,
  `signFailureReason` TEXT NULL,
  `returnedReason` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingDocument_serialNo_key` (`serialNo`),
  UNIQUE INDEX `TrainingDocument_signedDocumentKey_key` (`signedDocumentKey`),
  INDEX `TrainingDocument_documentType_status_createdAt_idx` (`documentType`,`status`,`createdAt`),
  INDEX `TrainingDocument_enrollmentId_idx` (`enrollmentId`),
  INDEX `TrainingDocument_planId_idx` (`planId`),
  INDEX `TrainingDocument_requestId_idx` (`requestId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TrainingDocumentDelivery` (
  `id` CHAR(36) NOT NULL,
  `documentId` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `status` ENUM('SENT','READ','DOWNLOADED') NOT NULL DEFAULT 'SENT',
  `sentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `readAt` DATETIME(3) NULL,
  `downloadedAt` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingDocumentDelivery_documentId_userId_key` (`documentId`,`userId`),
  INDEX `TrainingDocumentDelivery_userId_status_sentAt_idx` (`userId`,`status`,`sentAt`),
  CONSTRAINT `TrainingDocumentDelivery_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `TrainingDocument` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `TrainingDocumentDelivery_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TrainingOutboundRequest` (
  `id` CHAR(36) NOT NULL,
  `requestNo` VARCHAR(40) NOT NULL,
  `requesterId` CHAR(36) NOT NULL,
  `orgUnitId` CHAR(36) NOT NULL,
  `planId` CHAR(36) NULL,
  `title` VARCHAR(250) NOT NULL,
  `provider` VARCHAR(250) NOT NULL,
  `description` TEXT NOT NULL,
  `startsAt` DATETIME(3) NOT NULL,
  `endsAt` DATETIME(3) NOT NULL,
  `budgetEstimate` DECIMAL(18,2) NULL,
  `evidence` JSON NULL,
  `status` ENUM('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `version` INTEGER NOT NULL DEFAULT 1,
  `reason` TEXT NULL,
  `unitReviewedById` CHAR(36) NULL,
  `unitReviewedAt` DATETIME(3) NULL,
  `officerReceivedById` CHAR(36) NULL,
  `officerReceivedAt` DATETIME(3) NULL,
  `adjustmentRequested` TEXT NULL,
  `result` TEXT NULL,
  `followUp` TEXT NULL,
  `followUpDueAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingOutboundRequest_requestNo_key` (`requestNo`),
  INDEX `TrainingOutboundRequest_requesterId_status_createdAt_idx` (`requesterId`,`status`,`createdAt`),
  INDEX `TrainingOutboundRequest_orgUnitId_status_createdAt_idx` (`orgUnitId`,`status`,`createdAt`),
  INDEX `TrainingOutboundRequest_planId_idx` (`planId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `TrainingOutboundRequestHistory` (
  `id` CHAR(36) NOT NULL,
  `requestId` CHAR(36) NOT NULL,
  `action` VARCHAR(40) NOT NULL,
  `fromState` ENUM('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL,
  `toState` ENUM('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL,
  `actorId` CHAR(36) NOT NULL,
  `reason` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `TrainingOutboundRequestHistory_requestId_createdAt_idx` (`requestId`,`createdAt`),
  CONSTRAINT `TrainingOutboundRequestHistory_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `TrainingOutboundRequest` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
