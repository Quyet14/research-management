CREATE TABLE FormRevision (
 id CHAR(36) PRIMARY KEY, scopeId CHAR(36) NOT NULL, ownerId CHAR(36) NOT NULL,
 authorId CHAR(36) NOT NULL, slot INT NOT NULL, revision INT NOT NULL,
 status VARCHAR(16) NOT NULL DEFAULT 'SUBMITTED', filename VARCHAR(255) NOT NULL,
 storageKey CHAR(36) NOT NULL, projectFileId CHAR(36) NULL,
 submittedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 reviewedAt DATETIME(3) NULL, reviewerId CHAR(36) NULL, reason TEXT NULL,
 UNIQUE KEY FormRevision_projectFileId_key(projectFileId),
 UNIQUE KEY form_version(scopeId,slot,ownerId,revision)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
