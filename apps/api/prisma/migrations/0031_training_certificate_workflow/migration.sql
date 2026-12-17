ALTER TABLE `TrainingCertificate`
  MODIFY COLUMN `serialNo` VARCHAR(60) NULL,
  MODIFY COLUMN `verifyHash` CHAR(64) NULL,
  MODIFY COLUMN `issuedById` CHAR(36) NULL,
  MODIFY COLUMN `issuedAt` DATETIME(3) NULL,
  ADD COLUMN `status` ENUM('DRAFT','SIGN_PENDING','SIGNED','ISSUED','PUBLISHED','RETURNED') NOT NULL DEFAULT 'PUBLISHED',
  ADD COLUMN `version` INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN `signedAt` DATETIME(3) NULL,
  ADD COLUMN `createdById` CHAR(36) NULL,
  ADD COLUMN `signedById` CHAR(36) NULL,
  ADD COLUMN `signedDocumentKey` VARCHAR(100) NULL,
  ADD COLUMN `signedDocumentSha256` CHAR(64) NULL,
  ADD COLUMN `returnedReason` TEXT NULL,
  ADD COLUMN `publishedAt` DATETIME(3) NULL,
  ADD COLUMN `publishedById` CHAR(36) NULL,
  ADD UNIQUE INDEX `TrainingCertificate_signedDocumentKey_key` (`signedDocumentKey`);

ALTER TABLE `TrainingCertificate`
  ALTER COLUMN `status` SET DEFAULT 'DRAFT';

CREATE TABLE `TrainingCertificateDelivery` (
  `id` CHAR(36) NOT NULL,
  `certificateId` CHAR(36) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `status` ENUM('SENT','READ','DOWNLOADED') NOT NULL DEFAULT 'SENT',
  `sentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `readAt` DATETIME(3) NULL,
  `downloadedAt` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingCertificateDelivery_certificateId_userId_key` (`certificateId`, `userId`),
  INDEX `TrainingCertificateDelivery_userId_status_sentAt_idx` (`userId`, `status`, `sentAt`),
  CONSTRAINT `TrainingCertificateDelivery_certificateId_fkey` FOREIGN KEY (`certificateId`) REFERENCES `TrainingCertificate` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `TrainingCertificateDelivery_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

UPDATE `TrainingCertificate`
SET `publishedAt` = `issuedAt`, `publishedById` = `issuedById`
WHERE `status` = 'PUBLISHED' AND `publishedAt` IS NULL;

INSERT INTO `TrainingCertificateDelivery` (`id`, `certificateId`, `userId`, `status`, `sentAt`)
SELECT UUID(), certificate.`id`, enrollment.`userId`, 'SENT', COALESCE(certificate.`issuedAt`, CURRENT_TIMESTAMP(3))
FROM `TrainingCertificate` AS certificate
JOIN `TrainingEnrollment` AS enrollment ON enrollment.`id` = certificate.`enrollmentId`
WHERE certificate.`status` = 'PUBLISHED';
