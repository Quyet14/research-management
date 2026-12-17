CREATE TABLE `TrainingProgram` (
  `id` CHAR(36) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `title` VARCHAR(250) NOT NULL,
  `description` TEXT NOT NULL,
  `orgUnitId` CHAR(36) NOT NULL,
  `registrationTarget` ENUM('PROGRAM', 'CLASS') NOT NULL,
  `registrationOpensAt` DATETIME(3) NULL,
  `registrationClosesAt` DATETIME(3) NULL,
  `capacity` INTEGER NULL,
  `enrolledCount` INTEGER NOT NULL DEFAULT 0,
  `minimumAttendancePercent` INTEGER NULL,
  `passingScore` INTEGER NULL,
  `status` ENUM('DRAFT', 'PUBLISHED', 'CLOSED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  `version` INTEGER NOT NULL DEFAULT 1,
  `createdById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingProgram_code_key` (`code`),
  INDEX `TrainingProgram_orgUnitId_status_updatedAt_idx` (`orgUnitId`, `status`, `updatedAt`),
  INDEX `TrainingProgram_registration_window_idx` (`status`, `registrationOpensAt`, `registrationClosesAt`),
  CONSTRAINT `TrainingProgram_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `OrgUnit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingClass` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `title` VARCHAR(250) NOT NULL,
  `startsAt` DATETIME(3) NOT NULL,
  `endsAt` DATETIME(3) NOT NULL,
  `venue` VARCHAR(255) NULL,
  `capacity` INTEGER NULL,
  `enrolledCount` INTEGER NOT NULL DEFAULT 0,
  `status` ENUM('DRAFT', 'OPEN', 'CLOSED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `version` INTEGER NOT NULL DEFAULT 1,
  `createdById` CHAR(36) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingClass_programId_code_key` (`programId`, `code`),
  INDEX `TrainingClass_programId_status_startsAt_idx` (`programId`, `status`, `startsAt`),
  CONSTRAINT `TrainingClass_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `TrainingProgram`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingEnrollment` (
  `id` CHAR(36) NOT NULL,
  `programId` CHAR(36) NOT NULL,
  `classId` CHAR(36) NULL,
  `userId` CHAR(36) NOT NULL,
  `status` ENUM('SUBMITTED', 'RECEIVED', 'RETURNED', 'REJECTED', 'APPROVED', 'ENROLLED', 'IN_TRAINING', 'EVALUATION', 'COMPLETED', 'NOT_COMPLETED', 'CERTIFIED', 'WITHDRAWN') NOT NULL DEFAULT 'SUBMITTED',
  `version` INTEGER NOT NULL DEFAULT 1,
  `reason` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingEnrollment_programId_userId_key` (`programId`, `userId`),
  INDEX `TrainingEnrollment_classId_status_createdAt_idx` (`classId`, `status`, `createdAt`),
  INDEX `TrainingEnrollment_userId_status_createdAt_idx` (`userId`, `status`, `createdAt`),
  CONSTRAINT `TrainingEnrollment_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `TrainingProgram`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `TrainingEnrollment_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `TrainingClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `TrainingEnrollment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingEnrollmentHistory` (
  `id` CHAR(36) NOT NULL,
  `enrollmentId` CHAR(36) NOT NULL,
  `action` VARCHAR(40) NOT NULL,
  `fromStatus` ENUM('SUBMITTED', 'RECEIVED', 'RETURNED', 'REJECTED', 'APPROVED', 'ENROLLED', 'IN_TRAINING', 'EVALUATION', 'COMPLETED', 'NOT_COMPLETED', 'CERTIFIED', 'WITHDRAWN') NOT NULL,
  `toStatus` ENUM('SUBMITTED', 'RECEIVED', 'RETURNED', 'REJECTED', 'APPROVED', 'ENROLLED', 'IN_TRAINING', 'EVALUATION', 'COMPLETED', 'NOT_COMPLETED', 'CERTIFIED', 'WITHDRAWN') NOT NULL,
  `actorId` CHAR(36) NOT NULL,
  `reason` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  INDEX `TrainingEnrollmentHistory_enrollmentId_createdAt_idx` (`enrollmentId`, `createdAt`),
  CONSTRAINT `TrainingEnrollmentHistory_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `TrainingEnrollment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingClassSession` (
  `id` CHAR(36) NOT NULL,
  `classId` CHAR(36) NOT NULL,
  `code` VARCHAR(40) NOT NULL,
  `topic` VARCHAR(250) NOT NULL,
  `startsAt` DATETIME(3) NOT NULL,
  `endsAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingClassSession_classId_code_key` (`classId`, `code`),
  INDEX `TrainingClassSession_classId_startsAt_idx` (`classId`, `startsAt`),
  CONSTRAINT `TrainingClassSession_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `TrainingClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingAttendance` (
  `id` CHAR(36) NOT NULL,
  `sessionId` CHAR(36) NOT NULL,
  `enrollmentId` CHAR(36) NOT NULL,
  `status` ENUM('PRESENT', 'ABSENT', 'EXCUSED') NOT NULL,
  `recordedById` CHAR(36) NOT NULL,
  `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingAttendance_sessionId_enrollmentId_key` (`sessionId`, `enrollmentId`),
  INDEX `TrainingAttendance_enrollmentId_status_idx` (`enrollmentId`, `status`),
  CONSTRAINT `TrainingAttendance_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `TrainingClassSession`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `TrainingAttendance_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `TrainingEnrollment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingEvaluation` (
  `id` CHAR(36) NOT NULL,
  `enrollmentId` CHAR(36) NOT NULL,
  `score` INTEGER NOT NULL,
  `attendancePercent` INTEGER NOT NULL,
  `passed` BOOLEAN NOT NULL,
  `comments` TEXT NULL,
  `evaluatedById` CHAR(36) NOT NULL,
  `evaluatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingEvaluation_enrollmentId_key` (`enrollmentId`),
  CONSTRAINT `TrainingEvaluation_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `TrainingEnrollment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE `TrainingCertificate` (
  `id` CHAR(36) NOT NULL,
  `enrollmentId` CHAR(36) NOT NULL,
  `serialNo` VARCHAR(60) NOT NULL,
  `verifyHash` CHAR(64) NOT NULL,
  `issuedById` CHAR(36) NOT NULL,
  `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `TrainingCertificate_enrollmentId_key` (`enrollmentId`),
  UNIQUE INDEX `TrainingCertificate_serialNo_key` (`serialNo`),
  UNIQUE INDEX `TrainingCertificate_verifyHash_key` (`verifyHash`),
  CONSTRAINT `TrainingCertificate_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `TrainingEnrollment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
