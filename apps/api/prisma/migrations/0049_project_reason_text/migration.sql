-- Workflow reasons may contain up to 2,000 characters.
ALTER TABLE `ResearchProject` MODIFY COLUMN `lastReason` TEXT NULL;
