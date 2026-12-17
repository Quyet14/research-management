CREATE TABLE `ResearchPlan` (
  `id` CHAR(36) NOT NULL,
  `year` INTEGER NOT NULL,
  `revision` INTEGER NOT NULL,
  `version` INTEGER NOT NULL DEFAULT 1,
  `direction` TEXT NOT NULL,
  `opensAt` DATETIME(3) NOT NULL,
  `closesAt` DATETIME(3) NOT NULL,
  `targetCount` INTEGER NOT NULL,
  `budget` DECIMAL(18,2) NOT NULL,
  `state` ENUM('DRAFT','SUBMITTED','APPROVED','PUBLISHED','SUPERSEDED') NOT NULL DEFAULT 'DRAFT',
  `createdById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `ResearchPlan_year_revision_key` (`year`, `revision`),
  INDEX `ResearchPlan_state_year_idx` (`state`, `year`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

ALTER TABLE `ResearchProject`
  ADD COLUMN `researchPlanId` CHAR(36) NULL,
  ADD INDEX `ResearchProject_researchPlanId_idx` (`researchPlanId`),
  ADD CONSTRAINT `ResearchProject_researchPlanId_fkey` FOREIGN KEY (`researchPlanId`) REFERENCES `ResearchPlan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
