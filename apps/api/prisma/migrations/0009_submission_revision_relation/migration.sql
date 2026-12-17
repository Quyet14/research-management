ALTER TABLE `Submission`
  ADD CONSTRAINT `Submission_previousSubmissionId_fkey`
  FOREIGN KEY (`previousSubmissionId`) REFERENCES `Submission`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
