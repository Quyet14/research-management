CREATE TABLE OutreachParticipant (
  id CHAR(36) NOT NULL PRIMARY KEY,
  programId CHAR(36) NOT NULL,
  personCode VARCHAR(60) NOT NULL,
  fullName VARCHAR(200) NOT NULL,
  attendance VARCHAR(12) NULL,
  result VARCHAR(12) NULL,
  notes TEXT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX OutreachParticipant_programId_personCode_key (programId, personCode),
  CONSTRAINT OutreachParticipant_programId_fkey FOREIGN KEY (programId) REFERENCES OutreachProgram(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
