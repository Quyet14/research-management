ALTER TABLE ResearchTemplate MODIFY content LONGBLOB NULL, ADD storageKey CHAR(36) NULL;
CREATE TABLE CouncilDocument (
 id CHAR(36) PRIMARY KEY, sessionId CHAR(36) NOT NULL, authorId CHAR(36) NOT NULL,
 kind VARCHAR(12) NOT NULL, filename VARCHAR(255) NOT NULL, mimeType VARCHAR(100) NOT NULL,
 storageKey CHAR(36) NOT NULL,
 UNIQUE KEY CouncilDocument_sessionId_authorId_kind_key (sessionId, authorId, kind),
 CONSTRAINT CouncilDocument_sessionId_fkey FOREIGN KEY (sessionId) REFERENCES CouncilSession(id) ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
