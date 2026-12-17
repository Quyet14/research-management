ALTER TABLE `Session`
  ADD COLUMN `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

UPDATE `Session` SET `lastSeenAt` = `createdAt` WHERE `lastSeenAt` > `createdAt`;
