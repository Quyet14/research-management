CREATE TABLE OutreachProvince (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(200) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE INDEX OutreachProvince_code_key (code)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE OutreachOrganization (
  id CHAR(36) NOT NULL PRIMARY KEY,
  provinceId CHAR(36) NOT NULL,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(250) NOT NULL,
  contact VARCHAR(250) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE INDEX OutreachOrganization_code_key (code),
  INDEX OutreachOrganization_provinceId_idx (provinceId),
  CONSTRAINT OutreachOrganization_provinceId_fkey FOREIGN KEY (provinceId) REFERENCES OutreachProvince(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

CREATE TABLE OutreachDemand (
  id CHAR(36) NOT NULL PRIMARY KEY,
  organizationId CHAR(36) NOT NULL,
  provinceCode VARCHAR(40) NOT NULL,
  year INTEGER NOT NULL,
  topic VARCHAR(250) NOT NULL,
  objectives TEXT NOT NULL,
  expectedCount INTEGER NOT NULL,
  durationHours INTEGER NOT NULL,
  budget DECIMAL(18,2) NULL,
  createdById CHAR(36) NOT NULL,
  createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX OutreachDemand_organizationId_year_idx (organizationId, year),
  INDEX OutreachDemand_year_provinceCode_idx (year, provinceCode),
  CONSTRAINT OutreachDemand_organizationId_fkey FOREIGN KEY (organizationId) REFERENCES OutreachOrganization(id) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;
