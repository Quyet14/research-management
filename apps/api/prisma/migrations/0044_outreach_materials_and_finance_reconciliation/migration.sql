ALTER TABLE `OutreachMaterial`
  MODIFY `url` VARCHAR(2048) NULL,
  ADD COLUMN `storageKey` VARCHAR(36) NULL,
  ADD COLUMN `mimeType` VARCHAR(100) NULL,
  ADD COLUMN `size` INTEGER NULL,
  ADD COLUMN `sha256` CHAR(64) NULL,
  ADD UNIQUE INDEX `OutreachMaterial_storageKey_key` (`storageKey`);

ALTER TABLE `OutreachBudgetLine`
  ADD COLUMN `reconciledById` CHAR(36) NULL,
  ADD COLUMN `reconciledAt` DATETIME(3) NULL;
