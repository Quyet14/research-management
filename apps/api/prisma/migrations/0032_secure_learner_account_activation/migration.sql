ALTER TABLE `User`
  ADD COLUMN `mustChangePassword` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `initialPasswordExpiresAt` DATETIME(3) NULL;

ALTER TABLE `LearnerAccountRequest`
  ADD COLUMN `accountId` CHAR(36) NULL,
  ADD COLUMN `activationRequired` BOOLEAN NOT NULL DEFAULT false,
  ADD INDEX `LearnerAccountRequest_accountId_idx` (`accountId`),
  ADD CONSTRAINT `LearnerAccountRequest_accountId_fkey`
    FOREIGN KEY (`accountId`) REFERENCES `User` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE `LearnerAccountRequest` AS request
JOIN `User` AS account ON account.`email` = LOWER(request.`email`)
SET request.`accountId` = account.`id`
WHERE request.`status` = 'PROVISIONED' AND request.`accountId` IS NULL;
