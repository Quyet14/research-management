CREATE TABLE `OidcLoginRequest` (
  `id` CHAR(36) NOT NULL,
  `issuer` VARCHAR(500) NOT NULL,
  `stateHash` CHAR(64) NOT NULL,
  `nonceHash` CHAR(64) NOT NULL,
  `nonce` VARCHAR(128) NOT NULL,
  `codeVerifier` VARCHAR(128) NOT NULL,
  `codeVerifierHash` CHAR(64) NOT NULL,
  `redirectUri` VARCHAR(500) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `consumedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `OidcLoginRequest_stateHash_key` (`stateHash`),
  INDEX `OidcLoginRequest_expiresAt_consumedAt_idx` (`expiresAt`,`consumedAt`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
