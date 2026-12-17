CREATE TABLE CouncilSession (
  id CHAR(36) NOT NULL PRIMARY KEY,
  projectId CHAR(36) NOT NULL,
  kind VARCHAR(20) NOT NULL,
  meetingAt DATETIME(3) NOT NULL,
  state VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  decisionNo VARCHAR(100) NOT NULL,
  signedReference VARCHAR(250) NULL,
  conclusion TEXT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX CouncilSession_projectId_kind_idx (projectId, kind),
  CONSTRAINT CouncilSession_projectId_fkey FOREIGN KEY (projectId) REFERENCES ResearchProject(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE CouncilAssignment (
  id CHAR(36) NOT NULL PRIMARY KEY,
  sessionId CHAR(36) NOT NULL,
  reviewerId CHAR(36) NOT NULL,
  duty VARCHAR(20) NOT NULL,
  comment TEXT NULL,
  votedAt DATETIME(3) NULL,
  UNIQUE INDEX CouncilAssignment_sessionId_reviewerId_key (sessionId, reviewerId),
  INDEX CouncilAssignment_reviewerId_idx (reviewerId),
  CONSTRAINT CouncilAssignment_sessionId_fkey FOREIGN KEY (sessionId) REFERENCES CouncilSession(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
