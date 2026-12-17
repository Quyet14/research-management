ALTER TABLE Submission ADD COLUMN returnReason TEXT NULL;
ALTER TABLE CouncilSession
  ADD COLUMN acceptanceSubmissionId CHAR(36) NULL,
  ADD CONSTRAINT CouncilSession_acceptanceSubmissionId_fkey
    FOREIGN KEY (acceptanceSubmissionId) REFERENCES Submission(id) ON DELETE RESTRICT ON UPDATE CASCADE;
