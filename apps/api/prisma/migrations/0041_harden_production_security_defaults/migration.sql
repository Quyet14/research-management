ALTER TABLE `AccountPolicy`
  MODIFY COLUMN `strongMfaRequired` BOOLEAN NOT NULL DEFAULT true,
  MODIFY COLUMN `emailNotificationsEnabled` BOOLEAN NOT NULL DEFAULT true;

UPDATE `AccountPolicy`
SET `strongMfaRequired` = true
WHERE `id` = 'default';
