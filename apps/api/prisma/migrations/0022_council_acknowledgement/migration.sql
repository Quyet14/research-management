ALTER TABLE CouncilAssignment ADD COLUMN acknowledgedAt DATETIME(3) NULL;
ALTER TABLE CouncilSession ADD COLUMN signatureVerifiedAt DATETIME(3) NULL;
