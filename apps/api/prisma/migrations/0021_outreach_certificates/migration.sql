ALTER TABLE OutreachParticipant
  ADD COLUMN certificateNo VARCHAR(60) NULL,
  ADD COLUMN certificateIssuedAt DATETIME(3) NULL,
  ADD UNIQUE INDEX OutreachParticipant_certificateNo_key (certificateNo);
