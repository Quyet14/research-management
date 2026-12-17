UPDATE `OrgUnit`
SET `name` = CASE `code`
  WHEN 'NCKH' THEN 'Phòng Nghiên cứu khoa học'
  WHEN 'NOI' THEN 'Khoa Nội'
  WHEN 'NGOAI' THEN 'Khoa Ngoại'
  ELSE `name`
END
WHERE `code` IN ('NCKH', 'NOI', 'NGOAI');

UPDATE `User`
SET `fullName` = CASE `email`
  WHEN 'admin@example.vn' THEN 'Quản trị hệ thống'
  WHEN 'lanhdao@example.vn' THEN 'Lãnh đạo viện'
  WHEN 'lanhdao@gmail.com' THEN 'Lãnh đạo viện'
  WHEN 'canbo.nckh@example.vn' THEN 'Cán bộ phòng NCKH'
  WHEN 'truongkhoa.noi@example.vn' THEN 'Trưởng khoa Nội'
  WHEN 'bacsi.noi@example.vn' THEN 'Bác sĩ khoa Nội'
  WHEN 'bacsi.ngoai@example.vn' THEN 'Bác sĩ khoa Ngoại'
  WHEN 'admin@gmail.com' THEN 'Quản trị hệ thống'
  ELSE `fullName`
END
WHERE `email` IN (
  'admin@example.vn','lanhdao@example.vn','lanhdao@gmail.com',
  'canbo.nckh@example.vn','truongkhoa.noi@example.vn',
  'bacsi.noi@example.vn','bacsi.ngoai@example.vn','admin@gmail.com'
);

UPDATE `Person`
SET `fullName` = CASE
  WHEN `email` = 'lanhdao@example.vn' THEN 'Lãnh đạo viện'
  WHEN `email` = 'admin@example.vn' THEN 'Quản trị hệ thống'
  WHEN `email` = 'canbo.nckh@example.vn' THEN 'Cán bộ phòng NCKH'
  WHEN `email` = 'truongkhoa.noi@example.vn' THEN 'Trưởng khoa Nội'
  WHEN `email` = 'bacsi.noi@example.vn' THEN 'Bác sĩ khoa Nội'
  WHEN `email` = 'bacsi.ngoai@example.vn' THEN 'Bác sĩ khoa Ngoại'
  ELSE `fullName`
END
WHERE `email` IN (
  'lanhdao@example.vn','admin@example.vn','canbo.nckh@example.vn',
  'truongkhoa.noi@example.vn','bacsi.noi@example.vn','bacsi.ngoai@example.vn'
);

UPDATE `ResearchProject`
SET
  `title` = CASE `code`
    WHEN 'NCKH-2026-000001' THEN 'nghiên cứu AI'
    WHEN 'NCKH-2026-000002' THEN 'nghiên cứu AIii'
    ELSE `title`
  END,
  `summary` = CASE `code`
    WHEN 'NCKH-2026-000001' THEN 'tự động hóa nghiên cứu'
    WHEN 'NCKH-2026-000002' THEN 'nghiên cứu khoa học'
    ELSE `summary`
  END
WHERE `code` IN ('NCKH-2026-000001','NCKH-2026-000002');
