-- MariaDB (XAMPP) and MySQL use different syntax to remove a CHECK.
SET @drop_rating_check = IF(LOCATE('MariaDB', VERSION()) > 0,
  'ALTER TABLE ResearchProject DROP CONSTRAINT project_rating_only_when_accepted',
  'ALTER TABLE ResearchProject DROP CHECK project_rating_only_when_accepted');
PREPARE drop_rating FROM @drop_rating_check;
EXECUTE drop_rating;
DEALLOCATE PREPARE drop_rating;

ALTER TABLE ResearchProject ADD CONSTRAINT project_rating_after_acceptance CHECK (
  (status IN ('ACCEPTED','RECOGNIZED','ARCHIVED') AND rating IS NOT NULL)
  OR (status NOT IN ('ACCEPTED','RECOGNIZED','ARCHIVED') AND rating IS NULL)
);
