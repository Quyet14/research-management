UPDATE `ResearchProject`
SET `title` = REPLACE(`title`, 'nghi?n cu ph?t tri?n', 'nghiên cứu phát triển')
WHERE `title` LIKE '%nghi?n cu ph?t tri?n%';

UPDATE `ResearchProject`
SET `summary` = REPLACE(`summary`, 'nghi?n cu ph?t tri?n', 'nghiên cứu phát triển')
WHERE `summary` LIKE '%nghi?n cu ph?t tri?n%';

UPDATE `ResearchProject`
SET `title` = REPLACE(`title`, 'nghi?n c?u', 'nghiên cứu')
WHERE `title` LIKE '%nghi?n c?u%';
UPDATE `ResearchProject`
SET `title` = REPLACE(`title`, 'ph?t tri?n', 'phát triển')
WHERE `title` LIKE '%ph?t tri?n%';
UPDATE `ResearchProject`
SET `title` = REPLACE(`title`, 'khoa h?c', 'khoa học')
WHERE `title` LIKE '%khoa h?c%';

UPDATE `ResearchProject`
SET `summary` = REPLACE(`summary`, 'nghi?n c?u', 'nghiên cứu')
WHERE `summary` LIKE '%nghi?n c?u%';
UPDATE `ResearchProject`
SET `summary` = REPLACE(`summary`, 'ph?t tri?n', 'phát triển')
WHERE `summary` LIKE '%ph?t tri?n%';
UPDATE `ResearchProject`
SET `summary` = REPLACE(`summary`, 'khoa h?c', 'khoa học')
WHERE `summary` LIKE '%khoa h?c%';
