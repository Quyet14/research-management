UPDATE `ResearchPlan`
SET `direction` = 'nghiên cứu phát triển'
WHERE `direction` = 'nghi?n c?u ph?t tri?n';

UPDATE `ResearchPlan`
SET `direction` = 'nghiên cứu AI'
WHERE `direction` = 'nghien cuu AI';

UPDATE `ProjectSubmissionVersion`
SET `snapshot` = JSON_SET(
  `snapshot`,
  '$.title', 'nghiên cứu AIii',
  '$.summary', 'nghiên cứu khoa học'
)
WHERE JSON_UNQUOTE(JSON_EXTRACT(`snapshot`, '$.title')) = 'nghi?n c?u AIii'
   OR JSON_UNQUOTE(JSON_EXTRACT(`snapshot`, '$.summary')) = 'nghi?n c?u khoa h?c';

