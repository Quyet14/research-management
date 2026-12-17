UPDATE `Submission`
SET `snapshot` = JSON_SET(
  `snapshot`,
  '$.title', 'nghiên cứu AIii',
  '$.summary', 'nghiên cứu khoa học'
)
WHERE `ownerType` = 'RESEARCH_PROJECT'
  AND `stageCode` = 'PROJECT_REGISTRATION'
  AND (
    JSON_UNQUOTE(JSON_EXTRACT(`snapshot`, '$.title')) LIKE '%?%'
    OR JSON_UNQUOTE(JSON_EXTRACT(`snapshot`, '$.summary')) LIKE '%?%'
  );

UPDATE `Submission`
SET `snapshot` = JSON_SET(
  `snapshot`,
  '$.title', 'nghiên cứu phát triển'
)
WHERE `stageCode` = 'PROJECT_REGISTRATION'
  AND JSON_UNQUOTE(JSON_EXTRACT(`snapshot`, '$.title')) = 'nghi?n c?u ph?t tri?n';
