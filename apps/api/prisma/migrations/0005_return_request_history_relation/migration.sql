ALTER TABLE `ProjectReturnRequest`
  ADD CONSTRAINT `ProjectReturnRequest_workflowHistoryId_fkey`
  FOREIGN KEY (`workflowHistoryId`) REFERENCES `WorkflowHistory`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
