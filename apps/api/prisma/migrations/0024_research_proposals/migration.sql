CREATE TABLE ResearchProposal (
  id CHAR(36) NOT NULL PRIMARY KEY,
  projectId CHAR(36) NOT NULL,
  revision INTEGER NOT NULL,
  snapshot JSON NOT NULL,
  submittedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  submittedBy CHAR(36) NOT NULL,
  UNIQUE INDEX ResearchProposal_projectId_revision_key (projectId, revision),
  CONSTRAINT ResearchProposal_projectId_fkey FOREIGN KEY (projectId) REFERENCES ResearchProject(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

ALTER TABLE CouncilSession
  ADD COLUMN proposalId CHAR(36) NULL,
  ADD CONSTRAINT CouncilSession_proposalId_fkey FOREIGN KEY (proposalId) REFERENCES ResearchProposal(id) ON DELETE RESTRICT ON UPDATE CASCADE;
