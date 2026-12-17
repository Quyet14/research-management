-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: nckh
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('04bd90f1-1a7b-4a9f-9aa7-6ca94f2664ed','b36e33c9f74d49afa082d429809e5426b90d853cf10f882352fe07451b3980da','2026-12-11 05:59:09.700','0011_training_inbound',NULL,NULL,'2026-12-11 05:59:09.481',1),('073556d6-7cda-4d19-85c5-037554a94be1','4b77a3cc32fa86d2d8f17f992eee1eb49b4f658be9003f216e1cd5c099585e76','2026-12-11 03:44:02.990','0003_email_otp',NULL,NULL,'2026-12-11 03:44:02.913',1),('0a5b54b8-e2bf-484c-8c0c-db7e9568ee0a','8d731dcf2cb549d05002733e485411e53ff6d1f76573927fcf75a0976f7553f2',NULL,'0010_scoped_permission_grants','A migration failed to apply. New migrations cannot be applied before the error is recovered from. Read more about how to resolve migration issues in a production database: https://pris.ly/d/migrate-resolve\n\nMigration name: 0010_scoped_permission_grants\n\nDatabase error code: 1059\n\nDatabase error:\nIdentifier name \'UserPermissionGrant_userId_permission_revokedAt_validFrom_validUntil_idx\' is too long\n\nPlease check the query number 1 from the migration file.\n\n   0: sql_schema_connector::apply_migration::apply_script\n           with migration_name=\"0010_scoped_permission_grants\"\n             at schema-engine\\connectors\\sql-schema-connector\\src\\apply_migration.rs:113\n   1: schema_commands::commands::apply_migrations::Applying migration\n           with migration_name=\"0010_scoped_permission_grants\"\n             at schema-engine\\commands\\src\\commands\\apply_migrations.rs:95\n   2: schema_core::state::ApplyMigrations\n             at schema-engine\\core\\src\\state.rs:260','2026-12-11 05:43:12.699','2026-12-11 05:42:20.902',0),('0e133aa2-0028-4a0e-ab3c-6a28f3cb3479','8e12caa0cf308cabb6773f329ff7dae31912e46312b9433c81c90848eac1d687','2026-12-11 03:44:02.912','0002_session_idle_controls',NULL,NULL,'2026-12-11 03:44:02.834',1),('13d3bf2e-71da-4e91-85d8-3606d5d08791','b7dc08e7ada3ea79555ba382823cd7b16b285b080ba2a77a5c61e593dd3ac95a','2026-12-11 04:18:41.015','0008_shared_submissions',NULL,NULL,'2026-12-11 04:18:40.984',1),('148409a3-33bd-4047-8bf7-a5eb66c9e1d0','3476ed53f706ba9d31d0c933882b17f35dea6a534f1f4199b0105597c33566a3','2026-12-11 07:48:09.576','0020_research_councils',NULL,NULL,'2026-12-11 07:48:09.464',1),('151edbc1-bbe4-4682-acb1-7d1d370d7d59','4c17257187145b2c59c79da5cc08e62f70dc21f3c18bb9a34adb5dc76640b146','2026-12-11 07:43:50.760','0019_outreach_participants',NULL,NULL,'2026-12-11 07:43:50.722',1),('18cadd01-978e-413f-b11e-cea82e1b41d6','483eea95425b2241b5dba13502219072095156836785ef84f54b597569aed97a','2026-12-11 05:43:42.807','0010_scoped_permission_grants',NULL,NULL,'2026-12-11 05:43:42.777',1),('19a0d17d-c05a-4644-aed6-ce33f67aa483','53c74d0b60d0e95af3f754943a5c3794394eac8c7d128fbe8d552ab050538a02','2026-12-11 05:42:20.901','0010_idempotency_records',NULL,NULL,'2026-12-11 05:42:20.849',1),('25bd88ed-46ec-48bb-8d8e-1a04e9a81d9b','1a48accf768601829fd56decaffe26275722d893fd54dbd9013322a7aa957ada','2026-12-11 04:01:26.071','0006_project_progress_reports',NULL,NULL,'2026-12-11 04:01:26.034',1),('355df7a5-1c3b-456c-8d40-e41e88ad6424','e5865af34022c85803777cd53aec663638df1eaafa3a44182fba48736de2c495','2026-12-11 02:40:59.547','0001_init',NULL,NULL,'2026-12-11 02:40:59.074',1),('483dd11b-8cbc-4a74-a30b-f0de1449b418','b310a42da6c5fe54e357cdb9be4ac434b48fd7cac606ff7b0fdf100f4c6501c7','2026-12-11 07:38:26.814','0017_outreach_directory',NULL,NULL,'2026-12-11 07:38:26.706',1),('4e3ee1e3-d216-44aa-b282-f0900b0a06cc','eadfc477943f7347bc2b619767a8e0a07e65135a4e6e7ae44fe61ba8c6bc4ee8','2026-12-11 04:25:54.722','0009_submission_revision_relation',NULL,NULL,'2026-12-11 04:25:54.603',1),('57c1a834-cf1c-423e-8b64-dd069faebf84','af4a707eb209644e128d3c6021818021f879ff8d1514921330c8cea21aa94335','2026-12-11 07:54:08.905','0022_council_acknowledgement',NULL,NULL,'2026-12-11 07:54:08.874',1),('73b72892-4031-47d9-9841-4ad2366c5e23','e89c81851ab66c12521d309c4f0f7ff953f8e0bef9ecb1b3ad870154a6726dd9','2026-12-11 06:04:12.909','0012_training_outbound',NULL,NULL,'2026-12-11 06:04:12.827',1),('7c783f4d-141c-473c-9135-a069e145af38','1636796a407d67a975eb87a24331f7b17ad9028e1d3b9ae568d9023223087ebd','2026-12-11 03:56:51.668','0004_project_submissions',NULL,NULL,'2026-12-11 03:56:51.545',1),('829cc7d4-fbf1-4d97-9c7a-1504e0a65f82','809e86ebb30f504a56e01b4265966bda4984fbc559e39e89d225aa6fd51cbd47','2026-12-11 12:05:58.191','0025_acceptance_submissions',NULL,NULL,'2026-12-11 12:05:58.031',1),('88537575-7674-4a6b-9f95-374c43f1b67f','b218fc6326d2ecdc9f3b4a69de435a0535502f6968f0993db4147bf04d752c03','2026-12-11 04:18:40.982','0007_project_private_files',NULL,NULL,'2026-12-11 04:18:40.932',1),('8b1c1d3b-2ff4-4955-9e61-9402a34e1c31','5426edb83ee1d3bb465d2305bb73be49566beeb114289d106d8d524fae269afc','2026-12-11 07:54:08.919','0023_council_vote_policy',NULL,NULL,'2026-12-11 07:54:08.907',1),('8dc1ac6a-3147-4db8-b3b9-cba1dd8d571b','0ec4201a777ed92a66f461e5e4771cc731494594f8cd611f99b1f021c8794933','2026-12-11 07:33:24.370','0016_research_ethics',NULL,NULL,'2026-12-11 07:33:24.351',1),('90bc19e2-2390-4a65-b828-3c8c3188e2e7','4e6c2d8322e2e3d9c6629ee0cdaa6030180980e6b5cfa6a5dab727f95281ad7e','2026-12-14 02:11:47.800','0031_training_certificate_workflow',NULL,NULL,'2026-12-14 02:11:47.729',1),('92e65b9d-aeb4-439f-b2c0-a92478bf11cd','aeacf1fd7d52ece864d0e7ab1f28c8c999b9d74caf233f927ba7ce2419d466f1','2026-12-11 07:48:09.651','0021_outreach_certificates',NULL,NULL,'2026-12-11 07:48:09.579',1),('a1998576-cbc0-42d9-9093-26580393c1c6','7346b1baca755e3e9648776db44b0362341dc18095c2d63e1ff98b36b323f633','2026-12-11 07:23:43.802','0014_learner_role',NULL,NULL,'2026-12-11 07:23:43.758',1),('a66414dd-5832-473d-babb-75ed9f3bf3c9','512898db0db5e8a6c7d72d88f4cc62409f4bb36b25929c68cf80872ef037b62d','2026-12-11 06:18:42.812','0013_learner_account_requests',NULL,NULL,'2026-12-11 06:18:42.658',1),('bf16798b-0fce-4b59-86b1-5cabd30e6997','f4e68458c730a5843d4b3d6416ad58d96a438d90549c872bb5792e56ae5270ca','2026-12-11 11:58:21.890','0024_research_proposals',NULL,NULL,'2026-12-11 11:58:21.773',1),('bf7a5109-afb9-4c00-8226-0f6e9fed238b','a2f62429ab649151247320776663a7dc87bf26927bb3c6f8c16d82d0359327b4','2026-12-14 02:11:47.856','0032_secure_learner_account_activation',NULL,NULL,'2026-12-14 02:11:47.802',1),('bfd73736-ed75-4507-a4e9-e119240893ec','c0a5321125ab91db52f575743440dc2b54045b99e1db0644ff3e59f91e92e21a','2026-12-11 07:43:50.721','0018_outreach_programs',NULL,NULL,'2026-12-11 07:43:50.653',1),('c09f52a8-be00-4a4f-938d-e8b4b3ddc202','92ae789b2dbc3380eaed599fa91bd9c809b49479a31dae2fefcb611fb981df09','2026-12-14 02:18:26.070','0033_person_documents_outbound_requests',NULL,NULL,'2026-12-14 02:18:25.800',1),('c1894d22-24dd-4744-891c-080c1335b011','da25b29e15c339a6de7ec481547c9723ca3b794a472d92b004b5db73141bbb06','2026-12-12 12:56:24.448','0028_project_file_removal',NULL,NULL,'2026-12-12 12:56:24.404',1),('c330e3fb-6ec6-426e-a6f3-657fa13841ec','0714f3687ba69accc775783989a4f7b992115cdea6f7d4918d54ba8eff9757d3','2026-12-12 12:56:24.402','0027_recognition_completion',NULL,NULL,'2026-12-12 12:56:24.292',1),('cb56f12e-ca85-4cc0-8744-f5c49db086b8','764c3a7485772a8205727ee955f3327a5887376c0ca37a17fac3711db1ced946','2026-12-11 03:58:34.111','0005_return_request_history_relation',NULL,NULL,'2026-12-11 03:58:34.058',1),('e068eea3-3453-41c7-8a4e-3d37b5cfde6d','4502467947f83c9489b5657d15ad4b83a8ca420e9e772ab23c9d220e5721de4c','2026-12-14 01:29:07.304','0029_preserve_recognition_rating',NULL,NULL,'2026-12-14 01:29:07.196',1),('effcc88d-e517-4ec4-b666-4fdd2ac75a2b','1aedd3906656bdada5ff2a7d422ace09827940b23ddcf78a1c6aeb0219f3b0e0','2026-12-11 12:05:58.263','0026_acceptance_result',NULL,NULL,'2026-12-11 12:05:58.251',1),('f38b03ee-6aec-41a6-8399-ca923c9464c1','3247f28a43fa110ce1385ae68e2b17994d6300aca0067459ab43f22fd6b83a0b','2026-12-11 07:27:33.928','0015_research_plans',NULL,NULL,'2026-12-11 07:27:33.635',1),('f863c076-da41-4b83-823c-33472e994cde','7ccbfc01ed20829d7aa256deb913d75a52ee8e81336a9888c1bffab0225a89b7','2026-12-14 02:11:47.727','0030_outreach_program_details',NULL,NULL,'2026-12-14 02:11:47.595',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auditevent`
--

DROP TABLE IF EXISTS `auditevent`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `auditevent` (
  `id` char(36) NOT NULL,
  `actorId` char(36) DEFAULT NULL,
  `action` varchar(191) NOT NULL,
  `entityType` varchar(191) NOT NULL,
  `entityId` varchar(191) NOT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `ip` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `AuditEvent_entityType_entityId_createdAt_idx` (`entityType`,`entityId`,`createdAt`),
  KEY `AuditEvent_actorId_createdAt_idx` (`actorId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auditevent`
--

LOCK TABLES `auditevent` WRITE;
/*!40000 ALTER TABLE `auditevent` DISABLE KEYS */;
INSERT INTO `auditevent` VALUES ('018e267a-e323-433b-860d-971106a9067f','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login_failed','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 12:13:27.691'),('0b75d275-4c1e-4717-babb-9c4da569f829','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.approve_list','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','{\"from\":\"SUBMITTED\",\"to\":\"LIST_APPROVED\"}','127.0.0.1','2026-12-12 06:29:51.615'),('0ca119ab-df07-4280-b1d3-b41be0f1a725','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 06:20:19.197'),('0f3ea99f-3ae6-4a32-bb6f-0ab1328437a6','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login_failed','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 12:14:31.169'),('10ddcb8f-665b-4db9-8fc2-bca541542fe3','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','03fd640b-6b8b-4be9-88cb-2d6e27fad43e','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.approve\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:26:17.756'),('1541ce26-b494-471b-8fdc-a734b842156e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 12:37:43.756'),('16624b1f-1a59-4e8f-97aa-7bfba060d09a','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.ethics.record','ResearchProject','3dcca1f9-28da-4580-9155-44eeb8ea154a','{\"before\":null,\"after\":\"REQUIRED\"}','127.0.0.1','2026-12-11 08:13:24.659'),('1a815317-a085-4ed5-90b8-9631c5002135','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.submit','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','{\"from\":\"DRAFT\",\"to\":\"SUBMITTED\"}','127.0.0.1','2026-12-12 06:29:36.809'),('1c79cb4a-0306-4bba-bc7c-f4330e4657de','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','eefc9383-5d13-45d9-b62e-ee42252e2c00','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.plan.manage\",\"scopeType\":\"UNIT\",\"scopeId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"validUntil\":null}','127.0.0.1','2026-12-12 06:23:28.613'),('1e244026-ca53-433e-a165-f8d4c4bfc9b9','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','9bddd07d-ccdb-4d40-8afa-853546025de2','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.plan.approve\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:27:25.059'),('1e5e22de-0047-4a98-a37f-e8b82e9b4ad1','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 07:28:29.564'),('211657e0-7940-47d6-9412-d415bbfca5ff','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.add_member','ResearchProject','3dcca1f9-28da-4580-9155-44eeb8ea154a','{\"userId\":\"a57eba8b-b602-487c-995a-886be1ca7185\"}','127.0.0.1','2026-12-11 08:53:59.409'),('2243f108-1c73-49e5-b20a-421f9bf4b466','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','auth.login','User','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 04:04:39.503'),('238e76b3-05ed-412e-8043-82444d8545f2','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 12:53:00.775'),('241220aa-1876-4b09-9504-8426f7e9a6ce','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.upload','ProjectFile','f24fac89-a524-4a13-ad62-9191d3483e3e','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"size\":16384,\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 11:32:49.190'),('2685d62a-986a-4248-8cd1-038c7e491c42','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 03:48:39.071'),('29a262fb-e12e-452d-bedd-9779281433f5','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.upload','ProjectFile','a5685f63-a3af-48c2-a26a-2d0264b566f1','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"size\":18944,\"sha256\":\"62cd0fdb80236b0db0a5948bbad1b4e7e974379f7f38fc463273897a1e9319f8\"}','127.0.0.1','2026-12-12 11:41:26.143'),('2f369373-6c3f-43ca-9a8e-05eb6ea89259','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.update','ResearchProject','3dcca1f9-28da-4580-9155-44eeb8ea154a','{\"fields\":[\"title\",\"summary\",\"field\",\"budget\"]}','127.0.0.1','2026-12-11 08:53:51.381'),('32c729d0-abc7-4f43-abf3-23123248e071','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','8738defb-e67e-4d46-a8b5-a8cbae02878b','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.council.manage\",\"scopeType\":\"UNIT\",\"scopeId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"validUntil\":null}','127.0.0.1','2026-12-12 06:47:23.768'),('366f9e5a-4ea8-43a0-b58b-7f52964ae3c1','e5d370a9-6032-4379-a7ea-b7483946b316','auth.login','User','e5d370a9-6032-4379-a7ea-b7483946b316','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 06:11:10.074'),('3cc0a104-2ffa-44ef-ad8b-4e87f48589a4','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.publish','ResearchPlan','62faf791-9a5a-4e55-bb8f-2a9e18655cff','{\"from\":\"APPROVED\",\"to\":\"PUBLISHED\"}',NULL,'2026-12-12 06:29:27.380'),('3e7814ad-5615-4ad9-983a-9d8e134c7e59','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.upload','ProjectFile','73cb2b7b-7ee8-4d2f-b2b1-c151b2bbe800','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"size\":16384,\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 13:01:47.308'),('4216eecf-b715-4b09-9e2c-e9b09630d321','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.approve','ResearchPlan','af30bef4-9929-4866-bff7-bbea35db1e19','{\"from\":\"SUBMITTED\",\"to\":\"APPROVED\"}',NULL,'2026-12-12 06:27:35.104'),('45087bf4-3c21-4ab3-8fc2-f3741dcdd1fe','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','auth.login','User','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 03:49:03.877'),('49b1d77b-375d-4860-9821-e1eb5a338f51','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.remove','ProjectFile','a5685f63-a3af-48c2-a26a-2d0264b566f1','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"sha256\":\"62cd0fdb80236b0db0a5948bbad1b4e7e974379f7f38fc463273897a1e9319f8\"}','127.0.0.1','2026-12-12 12:57:38.364'),('4c434855-14c6-4bf1-8cc1-59775b4778d0','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'127.0.0.1','2026-12-11 02:42:27.238'),('515a31a4-bd35-483c-b2b6-6712f4d790cf','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.update','User','e5d370a9-6032-4379-a7ea-b7483946b316','{\"fields\":[\"isActive\"]}','127.0.0.1','2026-12-11 06:19:05.261'),('52ba3078-417a-4eac-be99-e499d2fc1f8a','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','8d03d13a-4b01-4f03-a3e8-17dfe3067604','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.create\",\"scopeType\":\"UNIT\",\"scopeId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"validUntil\":null}','127.0.0.1','2026-12-12 06:24:58.936'),('52e18dd1-9174-4c90-8b46-8135e06f62d7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.upload','ProjectFile','ce872ea9-a89d-4e99-b99f-3710bfbc1a2d','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"size\":16384,\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 12:41:03.881'),('557de373-a22a-4969-81c0-7e151bedd622','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','7b1c6612-1c88-48dc-a4aa-45a38541d969','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.create\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:25:15.425'),('55d4185d-00f7-4c2c-8a0a-cf9dfd0829c1','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','auth.login','User','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7',NULL,'127.0.0.1','2026-12-11 03:10:34.881'),('576aec2d-d6bd-43b1-9459-dec655da54db','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 06:13:23.644'),('5c28cb14-e35e-4546-8986-c7609e854fa2','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 07:45:18.226'),('5c879986-3a04-4342-abca-cd24df0dd1fb','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 12:06:57.558'),('5eefccf7-644c-45fd-8db7-1cdba163f26d','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.submit','ResearchPlan','af30bef4-9929-4866-bff7-bbea35db1e19','{\"from\":\"DRAFT\",\"to\":\"SUBMITTED\"}',NULL,'2026-12-12 06:27:33.227'),('5efe5772-af8b-40bf-a0c5-0676744d5a54','a57eba8b-b602-487c-995a-886be1ca7185','auth.login','User','a57eba8b-b602-487c-995a-886be1ca7185','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:52:53.377'),('6366b518-dc72-4c5b-8980-12d5a329ba6e',NULL,'training.account.request.create','LearnerAccountRequest','b4b69988-5229-4344-881b-672e22240216','{\"privacyAcknowledged\":true}',NULL,'2026-12-11 06:22:26.479'),('6529ac08-1f1b-476f-b346-16d4924c9eb0','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.remove','ProjectFile','ce872ea9-a89d-4e99-b99f-3710bfbc1a2d','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 12:57:34.802'),('654f8020-7cd8-4d88-ad96-ed07f193baae','74491f14-9dd6-42c0-a32d-d3cfef9fcc64','auth.login','User','74491f14-9dd6-42c0-a32d-d3cfef9fcc64',NULL,'127.0.0.1','2026-12-11 02:42:59.116'),('70d2155a-fc56-4303-9cc2-0a0cda421ddb','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 02:43:19.196'),('79ec0bd8-3991-484b-83e0-528f0ca478f3','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 06:46:06.548'),('7f89a0b9-21dd-40f9-8f61-99a4da7c34ad','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 12:15:21.299'),('805ef090-c861-46f2-8735-e96bbb7f5edf','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:11:53.507'),('80a75e09-fd13-46fa-9ac5-ad75b855b430','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-14 02:33:45.188'),('84c4778a-b861-4562-bc86-d1e2c815f4e2','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 06:17:40.240'),('855f6ce0-acc9-4bb4-bb4f-74dc753f9d8b','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 11:22:08.809'),('87375f31-cf32-43f0-bb0b-a9f47ee45aab','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:53:37.597'),('8bcd1a26-f83c-4389-889d-9afeb029ddd3','7c1d1ec4-9346-4ca3-812c-12a81d814729','auth.login','User','7c1d1ec4-9346-4ca3-812c-12a81d814729','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-14 02:38:50.763'),('8ff40795-dcbc-4e69-af48-019adf5ae9c9','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.remove','ProjectFile','73cb2b7b-7ee8-4d2f-b2b1-c151b2bbe800','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 13:01:50.189'),('8ffdb022-a84d-4bcf-837c-16edbdbfc360','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:43:32.660'),('91a79dc2-bafc-4349-a449-c2bd2e45d9d9','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 03:16:33.994'),('928ad269-ec99-4f92-a99a-f3418b1dc21c','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 11:22:35.021'),('932a3f35-7a75-4e91-b01c-091949772afc','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.update','User','e5d370a9-6032-4379-a7ea-b7483946b316','{\"fields\":[\"isActive\"]}','127.0.0.1','2026-12-11 06:19:06.283'),('9e115d03-41a1-44b0-9bca-b9e07af98663','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 06:03:59.859'),('a280b5bf-ea5a-4720-ba58-87a5fa284441','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.create','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671',NULL,'127.0.0.1','2026-12-12 06:28:26.502'),('a4205f6b-8521-4101-bfac-eea5f2cc6921','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','auth.login','User','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 05:56:38.700'),('a5dbeb85-7f71-46df-b920-056dd4f60246','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.create','ResearchPlan','af30bef4-9929-4866-bff7-bbea35db1e19',NULL,NULL,'2026-12-12 06:27:26.591'),('a9e0c021-88cd-47c1-868f-c2c49bcadb76','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.create','ResearchPlan','62faf791-9a5a-4e55-bb8f-2a9e18655cff',NULL,NULL,'2026-12-12 06:29:23.327'),('abd84015-0451-405f-b2e3-499e459eb6ad','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','f6396d08-7e97-4a58-9105-ec8062f155f3','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.manage\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:26:14.921'),('ae8adac3-e201-499a-a13c-ef0c5e22a0f6','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 02:41:20.877'),('af769ecc-e82b-40c6-b9da-1ec4fd93f912','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-14 01:48:43.308'),('b0dca683-77d6-4823-9a1c-0e5bff7a2d62','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.submit','ResearchPlan','62faf791-9a5a-4e55-bb8f-2a9e18655cff','{\"from\":\"DRAFT\",\"to\":\"SUBMITTED\"}',NULL,'2026-12-12 06:29:26.109'),('b17182ab-e2a1-4568-b377-5ca734d832cd','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 06:16:59.037'),('b75c43ae-5c66-4dab-bc8b-a3fb4287bf03','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 11:41:09.889'),('ba5fa5b7-afed-466f-aa41-b3ed92198ea4','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:44:43.489'),('baab867f-a741-447b-bdad-b812683bc386','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','5d085db3-cbbc-498e-9f11-f96c6a914d1a','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.ethics.manage\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:45:18.687'),('bb18eb4e-53f8-4389-bb1b-b4a1b5b055ad','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login_failed','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 12:14:12.458'),('bdfc0781-6296-43b6-bfbf-46aee1395778','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.create','ResearchProject','3dcca1f9-28da-4580-9155-44eeb8ea154a',NULL,'127.0.0.1','2026-12-11 07:53:32.954'),('bfc7937a-21a8-4534-b4aa-71ace1c7ede3','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.update','ResearchProject','3dcca1f9-28da-4580-9155-44eeb8ea154a','{\"fields\":[\"title\",\"summary\",\"field\",\"budget\"]}','127.0.0.1','2026-12-11 08:13:12.972'),('c21bae88-0d50-4f3b-a850-7dd42eb5bc93','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.ethics.record','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','{\"before\":\"REQUIRED\",\"after\":\"CLEARED\"}','127.0.0.1','2026-12-12 06:46:34.743'),('c84744a9-7679-4eff-9b23-561a0aaee1e7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','submission.receive','Submission','7f7c3189-f706-4702-8665-6a381f0164e3','{\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"receiptCode\":\"NCKH-2026-804DE032\"}','127.0.0.1','2026-12-12 06:29:42.853'),('ccf1b60a-2d69-4396-8f76-2bfd2eedb115','a57eba8b-b602-487c-995a-886be1ca7185','auth.login','User','a57eba8b-b602-487c-995a-886be1ca7185','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:54:52.389'),('ce7541f5-bd86-47c7-853a-44cfd76bb1ea','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','d92245ee-2b64-4c0b-8895-0bc85c0862b4','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.plan.manage\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:27:21.180'),('ceb0baf3-458e-4bd7-902f-3c5b54148eee','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.approve','ResearchPlan','62faf791-9a5a-4e55-bb8f-2a9e18655cff','{\"from\":\"SUBMITTED\",\"to\":\"APPROVED\"}',NULL,'2026-12-12 06:29:26.731'),('d1a222c3-68e9-4e9b-87f9-688c360295cb','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-12 12:29:19.145'),('d1db1034-76db-4bcf-9e1b-a7132e5864be','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','cd82b67b-1bf6-4201-812f-354729f91805','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.read_all\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:26:04.304'),('da16f908-0919-4008-9f17-53dda404e52d','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 07:28:57.491'),('da378234-d1c2-47d5-b2a4-3ad5e866520b','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.file.remove','ProjectFile','f24fac89-a524-4a13-ad62-9191d3483e3e','{\"projectId\":\"3dcca1f9-28da-4580-9155-44eeb8ea154a\",\"sha256\":\"0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e\"}','127.0.0.1','2026-12-12 12:57:41.252'),('dab9031b-e27c-485a-b058-86f9da457396','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.publish','ResearchPlan','af30bef4-9929-4866-bff7-bbea35db1e19','{\"from\":\"APPROVED\",\"to\":\"PUBLISHED\"}',NULL,'2026-12-12 06:27:36.717'),('e835273b-cdcc-461e-9aac-91448f225cd7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.ethics.record','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','{\"before\":null,\"after\":\"REQUIRED\"}','127.0.0.1','2026-12-12 06:30:17.820'),('e8c8a5a6-2e40-419f-8911-b4292c0ad687','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','8fb9a37a-af0a-4a4a-9d9b-70f600e1c6f7','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"research.plan.approve\",\"scopeType\":\"UNIT\",\"scopeId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"validUntil\":null}','127.0.0.1','2026-12-12 06:23:46.717'),('eb466eb3-7130-437b-b236-cb7ad12f1d9b','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5',NULL,'127.0.0.1','2026-12-11 02:54:14.324'),('ed79c527-c5fa-40a0-814c-fe4b497ebaf1','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'127.0.0.1','2026-12-11 02:53:10.617'),('f0ca310e-3d4a-4d8b-8c09-e092e9b90618','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-14 01:55:04.363'),('f628ce9d-6eda-4243-a05a-f528058cbbfa','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 12:14:51.237'),('f736e47f-1c0b-4250-ad67-6dedf7613ea4','621c5926-f5bc-49e0-b21e-fb6066dcac5e','auth.login','User','621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'127.0.0.1','2026-12-11 02:54:47.953'),('f97a9caa-f499-4bfe-b2f6-321b796cc787','a7e05967-af18-4a5d-ab4c-07b2c15932d5','auth.login','User','a7e05967-af18-4a5d-ab4c-07b2c15932d5','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-14 02:33:17.630'),('fa128488-8070-4524-9d9d-8e05b25d1984','a7e05967-af18-4a5d-ab4c-07b2c15932d5','user.permission.grant','UserPermissionGrant','89d2a14f-3ab4-46c5-9bdd-a1e155f37abb','{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"permission\":\"project.create\",\"scopeType\":\"HOSPITAL\",\"scopeId\":null,\"validUntil\":null}','127.0.0.1','2026-12-12 06:25:19.713'),('fae0a063-f9c9-46ac-abb3-c567869e50d9','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','auth.login','User','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','{\"emailOtpDisabled\":true}','127.0.0.1','2026-12-11 08:52:14.550'),('ff2e3e2a-68c2-4e58-96f8-3988426d6584','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.ethics.record','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','{\"before\":\"REQUIRED\",\"after\":\"REQUIRED\"}','127.0.0.1','2026-12-12 06:46:17.252');
/*!40000 ALTER TABLE `auditevent` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `audit_no_update` BEFORE UPDATE ON `AuditEvent`
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'AuditEvent is append-only' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `audit_no_delete` BEFORE DELETE ON `AuditEvent`
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'AuditEvent is append-only' */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `authchallenge`
--

DROP TABLE IF EXISTS `authchallenge`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `authchallenge` (
  `id` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `purpose` enum('LOGIN','VERIFY_EMAIL','ACTIVATION','RECOVERY','CHANGE_EMAIL') NOT NULL,
  `state` enum('OTP_SENT','VERIFIED','CONSUMED','EXPIRED','CANCELLED','LOCKED','DELIVERY_FAILED') NOT NULL DEFAULT 'OTP_SENT',
  `codeMac` char(64) NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `consumedAt` datetime(3) DEFAULT NULL,
  `attemptCount` int(11) NOT NULL DEFAULT 0,
  `resendCount` int(11) NOT NULL DEFAULT 0,
  `lastSentAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `AuthChallenge_userId_purpose_state_createdAt_idx` (`userId`,`purpose`,`state`,`createdAt`),
  KEY `AuthChallenge_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `AuthChallenge_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `authchallenge`
--

LOCK TABLES `authchallenge` WRITE;
/*!40000 ALTER TABLE `authchallenge` DISABLE KEYS */;
INSERT INTO `authchallenge` VALUES ('06bdc6f3-873b-4e7a-acec-c0f98d11346a','a7e05967-af18-4a5d-ab4c-07b2c15932d5','VERIFY_EMAIL','DELIVERY_FAILED','caba6711fad4e92b134b83bfd3aa8c666ac0f72b63bb332b82d2bee41d8da645','2026-12-11 03:50:49.315',NULL,0,0,'2026-12-11 03:45:49.315','2026-12-11 03:45:49.322'),('109f4211-d591-41db-bac0-3f32c4eece28','a7e05967-af18-4a5d-ab4c-07b2c15932d5','VERIFY_EMAIL','DELIVERY_FAILED','85ce625f97cbb9e16c6514aa5ae44cc2c8f925ba071b1cd0ca6af2e8279114cd','2026-12-11 03:50:49.651',NULL,0,0,'2026-12-11 03:45:49.651','2026-12-11 03:45:49.657'),('751f6e46-96bd-4b94-835a-259b1bef9dac','a7e05967-af18-4a5d-ab4c-07b2c15932d5','VERIFY_EMAIL','DELIVERY_FAILED','357eb13632de74529f765a54002efbe8da517c8182eb878daf0414c2fb08e6d6','2026-12-11 03:50:47.997',NULL,0,0,'2026-12-11 03:45:47.997','2026-12-11 03:45:48.041');
/*!40000 ALTER TABLE `authchallenge` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `councilassignment`
--

DROP TABLE IF EXISTS `councilassignment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `councilassignment` (
  `id` char(36) NOT NULL,
  `sessionId` char(36) NOT NULL,
  `reviewerId` char(36) NOT NULL,
  `duty` varchar(20) NOT NULL,
  `comment` text DEFAULT NULL,
  `votedAt` datetime(3) DEFAULT NULL,
  `acknowledgedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `CouncilAssignment_sessionId_reviewerId_key` (`sessionId`,`reviewerId`),
  KEY `CouncilAssignment_reviewerId_idx` (`reviewerId`),
  CONSTRAINT `CouncilAssignment_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `councilsession` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `councilassignment`
--

LOCK TABLES `councilassignment` WRITE;
/*!40000 ALTER TABLE `councilassignment` DISABLE KEYS */;
/*!40000 ALTER TABLE `councilassignment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `councilsession`
--

DROP TABLE IF EXISTS `councilsession`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `councilsession` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `kind` varchar(20) NOT NULL,
  `meetingAt` datetime(3) NOT NULL,
  `state` varchar(20) NOT NULL DEFAULT 'DRAFT',
  `decisionNo` varchar(100) NOT NULL,
  `signedReference` varchar(250) DEFAULT NULL,
  `conclusion` text DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `signatureVerifiedAt` datetime(3) DEFAULT NULL,
  `minimumVotes` int(11) DEFAULT NULL,
  `proposalId` char(36) DEFAULT NULL,
  `acceptanceSubmissionId` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `CouncilSession_projectId_kind_idx` (`projectId`,`kind`),
  KEY `CouncilSession_proposalId_fkey` (`proposalId`),
  KEY `CouncilSession_acceptanceSubmissionId_fkey` (`acceptanceSubmissionId`),
  CONSTRAINT `CouncilSession_acceptanceSubmissionId_fkey` FOREIGN KEY (`acceptanceSubmissionId`) REFERENCES `submission` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `CouncilSession_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `CouncilSession_proposalId_fkey` FOREIGN KEY (`proposalId`) REFERENCES `researchproposal` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `councilsession`
--

LOCK TABLES `councilsession` WRITE;
/*!40000 ALTER TABLE `councilsession` DISABLE KEYS */;
/*!40000 ALTER TABLE `councilsession` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idempotencyrecord`
--

DROP TABLE IF EXISTS `idempotencyrecord`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `idempotencyrecord` (
  `id` char(36) NOT NULL,
  `actorId` char(36) NOT NULL,
  `key` varchar(200) NOT NULL,
  `scope` varchar(255) NOT NULL,
  `requestHash` char(64) NOT NULL,
  `resourceType` varchar(60) NOT NULL,
  `resourceId` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IdempotencyRecord_actorId_key_key` (`actorId`,`key`),
  KEY `IdempotencyRecord_resourceType_resourceId_createdAt_idx` (`resourceType`,`resourceId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idempotencyrecord`
--

LOCK TABLES `idempotencyrecord` WRITE;
/*!40000 ALTER TABLE `idempotencyrecord` DISABLE KEYS */;
INSERT INTO `idempotencyrecord` VALUES ('22ad41fc-79e2-49d8-b316-3ab261c04688','621c5926-f5bc-49e0-b21e-fb6066dcac5e','b59c5991-8901-4b88-a2b6-4121a145fb3d','POST:/projects/8e6d4493-d1b1-496d-bd3d-37f5defe7671/actions','d2bda8c4e63edb159dd3b83bffec9b286dd035f3d3cfaa67420e79c5ac1abcfb','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','2026-12-12 06:29:51.598'),('c23e98bd-8870-414f-ba4f-6d17adcf0ef4','621c5926-f5bc-49e0-b21e-fb6066dcac5e','593f932e-7477-47e5-adee-be66fd2b2c29','POST:/projects/8e6d4493-d1b1-496d-bd3d-37f5defe7671/actions','3f6f7993a829a620e324dc5103e0f0da3487543eed1623441ec410cf04796532','ResearchProject','8e6d4493-d1b1-496d-bd3d-37f5defe7671','2026-12-12 06:29:36.758');
/*!40000 ALTER TABLE `idempotencyrecord` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `learneraccountrequest`
--

DROP TABLE IF EXISTS `learneraccountrequest`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `learneraccountrequest` (
  `id` char(36) NOT NULL,
  `requestNo` varchar(40) DEFAULT NULL,
  `fullName` varchar(200) NOT NULL,
  `email` varchar(254) NOT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `orgName` varchar(250) DEFAULT NULL,
  `trainingNeed` text DEFAULT NULL,
  `status` enum('DRAFT','SUBMITTED','REVIEW','RETURNED','APPROVED','REJECTED','PROVISIONED') NOT NULL DEFAULT 'DRAFT',
  `requestAccessHash` char(64) NOT NULL,
  `emailCodeMac` char(64) NOT NULL,
  `emailCodeExpiresAt` datetime(3) NOT NULL,
  `emailCodeAttempts` int(11) NOT NULL DEFAULT 0,
  `emailCodeResends` int(11) NOT NULL DEFAULT 0,
  `emailLastSentAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `emailVerifiedAt` datetime(3) DEFAULT NULL,
  `submittedAt` datetime(3) DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `reviewerId` char(36) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `reviewedAt` datetime(3) DEFAULT NULL,
  `provisionedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `accountId` char(36) DEFAULT NULL,
  `activationRequired` tinyint(1) NOT NULL DEFAULT 0,
  `personId` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `requestAccessHash` (`requestAccessHash`),
  UNIQUE KEY `requestNo` (`requestNo`),
  KEY `LearnerAccountRequest_status_createdAt_idx` (`status`,`createdAt`),
  KEY `LearnerAccountRequest_email_status_idx` (`email`,`status`),
  KEY `LearnerAccountRequest_accountId_idx` (`accountId`),
  KEY `LearnerAccountRequest_personId_idx` (`personId`),
  CONSTRAINT `LearnerAccountRequest_accountId_fkey` FOREIGN KEY (`accountId`) REFERENCES `user` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `LearnerAccountRequest_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `person` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `learneraccountrequest`
--

LOCK TABLES `learneraccountrequest` WRITE;
/*!40000 ALTER TABLE `learneraccountrequest` DISABLE KEYS */;
INSERT INTO `learneraccountrequest` VALUES ('b4b69988-5229-4344-881b-672e22240216',NULL,'Test','test@gmail.com',NULL,'NCKH','NCKH','DRAFT','5b99e80351008947ad31234986c803caa6c64ff27b1c2c1386bfddcb88dd7286','6ae82cce170cc68d95f28cf986fe26cd9b34930db65840a20a1cdea2504f3d0d','2026-12-11 06:27:26.415',0,0,'2026-12-11 06:22:26.432',NULL,NULL,1,NULL,NULL,NULL,NULL,'2026-12-11 06:22:26.432','2026-12-11 06:22:26.432',NULL,0,'a4db1cb4-f764-11f1-ac02-50ebf6e2a12b');
/*!40000 ALTER TABLE `learneraccountrequest` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `learneraccountrequesthistory`
--

DROP TABLE IF EXISTS `learneraccountrequesthistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `learneraccountrequesthistory` (
  `id` char(36) NOT NULL,
  `requestId` char(36) NOT NULL,
  `action` varchar(40) NOT NULL,
  `fromState` enum('DRAFT','SUBMITTED','REVIEW','RETURNED','APPROVED','REJECTED','PROVISIONED') NOT NULL,
  `toState` enum('DRAFT','SUBMITTED','REVIEW','RETURNED','APPROVED','REJECTED','PROVISIONED') NOT NULL,
  `actorId` char(36) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `LearnerAccountRequestHistory_requestId_createdAt_idx` (`requestId`,`createdAt`),
  CONSTRAINT `LearnerAccountRequestHistory_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `learneraccountrequest` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `learneraccountrequesthistory`
--

LOCK TABLES `learneraccountrequesthistory` WRITE;
/*!40000 ALTER TABLE `learneraccountrequesthistory` DISABLE KEYS */;
/*!40000 ALTER TABLE `learneraccountrequesthistory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification`
--

DROP TABLE IF EXISTS `notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notification` (
  `id` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `title` varchar(191) NOT NULL,
  `body` text NOT NULL,
  `link` varchar(191) DEFAULT NULL,
  `readAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `Notification_userId_readAt_createdAt_idx` (`userId`,`readAt`,`createdAt`),
  CONSTRAINT `Notification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification`
--

LOCK TABLES `notification` WRITE;
/*!40000 ALTER TABLE `notification` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orgunit`
--

DROP TABLE IF EXISTS `orgunit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orgunit` (
  `id` char(36) NOT NULL,
  `code` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `OrgUnit_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orgunit`
--

LOCK TABLES `orgunit` WRITE;
/*!40000 ALTER TABLE `orgunit` DISABLE KEYS */;
INSERT INTO `orgunit` VALUES ('5f8667f2-4d29-4ef3-9ab2-69ea931393e8','NGOAI','Khoa Ngoại','2026-12-11 02:41:02.033'),('985da320-b848-4add-976c-44ec308be822','NOI','Khoa Nội','2026-12-11 02:41:02.033'),('a5469461-0e37-4a5a-aa13-f52b436b2139','NCKH','Phòng Nghiên cứu khoa học','2026-12-11 02:41:02.033');
/*!40000 ALTER TABLE `orgunit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outboxevent`
--

DROP TABLE IF EXISTS `outboxevent`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outboxevent` (
  `id` char(36) NOT NULL,
  `type` varchar(191) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`payload`)),
  `status` enum('PENDING','PROCESSING','DONE','FAILED') NOT NULL DEFAULT 'PENDING',
  `attempts` int(11) NOT NULL DEFAULT 0,
  `availableAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `lockedAt` datetime(3) DEFAULT NULL,
  `lastError` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `processedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `OutboxEvent_status_availableAt_idx` (`status`,`availableAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outboxevent`
--

LOCK TABLES `outboxevent` WRITE;
/*!40000 ALTER TABLE `outboxevent` DISABLE KEYS */;
INSERT INTO `outboxevent` VALUES ('4c60f442-0fb0-4b3c-bd33-a146c085112f','submission.received','{\"submissionId\":\"7f7c3189-f706-4702-8665-6a381f0164e3\",\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"receiptCode\":\"NCKH-2026-804DE032\",\"actorId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\"}','PENDING',0,'2026-12-12 06:29:42.850',NULL,NULL,'2026-12-12 06:29:42.850',NULL),('95bb8d77-4c4a-43a6-bb62-835f9b1d4266','project.status_changed','{\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"code\":\"NCKH-2026-000002\",\"title\":\"nghiên cứu AIii\",\"action\":\"approve_list\",\"from\":\"SUBMITTED\",\"to\":\"LIST_APPROVED\",\"actorId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"reason\":null}','PENDING',0,'2026-12-12 06:29:51.614',NULL,NULL,'2026-12-12 06:29:51.614',NULL),('d4116169-9ff4-495b-8c58-a95a4b7375ba','project.status_changed','{\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"code\":\"NCKH-2026-000002\",\"title\":\"nghiên cứu AIii\",\"action\":\"submit\",\"from\":\"DRAFT\",\"to\":\"SUBMITTED\",\"actorId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"reason\":null}','PENDING',0,'2026-12-12 06:29:36.787',NULL,NULL,'2026-12-12 06:29:36.787',NULL);
/*!40000 ALTER TABLE `outboxevent` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachbudgetline`
--

DROP TABLE IF EXISTS `outreachbudgetline`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachbudgetline` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `category` varchar(120) NOT NULL,
  `description` varchar(500) NOT NULL,
  `plannedAmount` decimal(18,2) NOT NULL,
  `actualAmount` decimal(18,2) DEFAULT NULL,
  `referenceNo` varchar(100) DEFAULT NULL,
  `enteredById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `OutreachBudgetLine_programId_category_idx` (`programId`,`category`),
  CONSTRAINT `OutreachBudgetLine_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `outreachprogram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachbudgetline`
--

LOCK TABLES `outreachbudgetline` WRITE;
/*!40000 ALTER TABLE `outreachbudgetline` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachbudgetline` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachdemand`
--

DROP TABLE IF EXISTS `outreachdemand`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachdemand` (
  `id` char(36) NOT NULL,
  `organizationId` char(36) NOT NULL,
  `provinceCode` varchar(40) NOT NULL,
  `year` int(11) NOT NULL,
  `topic` varchar(250) NOT NULL,
  `objectives` text NOT NULL,
  `expectedCount` int(11) NOT NULL,
  `durationHours` int(11) NOT NULL,
  `budget` decimal(18,2) DEFAULT NULL,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `status` enum('SUBMITTED','APPROVED','REJECTED') NOT NULL DEFAULT 'SUBMITTED',
  `reviewNote` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `OutreachDemand_organizationId_year_idx` (`organizationId`,`year`),
  KEY `OutreachDemand_year_provinceCode_idx` (`year`,`provinceCode`),
  CONSTRAINT `OutreachDemand_organizationId_fkey` FOREIGN KEY (`organizationId`) REFERENCES `outreachorganization` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachdemand`
--

LOCK TABLES `outreachdemand` WRITE;
/*!40000 ALTER TABLE `outreachdemand` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachdemand` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachmaterial`
--

DROP TABLE IF EXISTS `outreachmaterial`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachmaterial` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `sessionId` char(36) DEFAULT NULL,
  `title` varchar(250) NOT NULL,
  `description` text DEFAULT NULL,
  `url` varchar(2048) NOT NULL,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `OutreachMaterial_programId_sessionId_idx` (`programId`,`sessionId`),
  KEY `OutreachMaterial_sessionId_fkey` (`sessionId`),
  CONSTRAINT `OutreachMaterial_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `outreachprogram` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `OutreachMaterial_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `outreachsession` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachmaterial`
--

LOCK TABLES `outreachmaterial` WRITE;
/*!40000 ALTER TABLE `outreachmaterial` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachmaterial` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachorganization`
--

DROP TABLE IF EXISTS `outreachorganization`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachorganization` (
  `id` char(36) NOT NULL,
  `provinceId` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `name` varchar(250) NOT NULL,
  `contact` varchar(250) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `OutreachOrganization_code_key` (`code`),
  KEY `OutreachOrganization_provinceId_idx` (`provinceId`),
  CONSTRAINT `OutreachOrganization_provinceId_fkey` FOREIGN KEY (`provinceId`) REFERENCES `outreachprovince` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachorganization`
--

LOCK TABLES `outreachorganization` WRITE;
/*!40000 ALTER TABLE `outreachorganization` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachorganization` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachparticipant`
--

DROP TABLE IF EXISTS `outreachparticipant`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachparticipant` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `personCode` varchar(60) NOT NULL,
  `fullName` varchar(200) NOT NULL,
  `attendance` varchar(12) DEFAULT NULL,
  `result` varchar(12) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `certificateNo` varchar(60) DEFAULT NULL,
  `certificateIssuedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `OutreachParticipant_programId_personCode_key` (`programId`,`personCode`),
  UNIQUE KEY `OutreachParticipant_certificateNo_key` (`certificateNo`),
  CONSTRAINT `OutreachParticipant_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `outreachprogram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachparticipant`
--

LOCK TABLES `outreachparticipant` WRITE;
/*!40000 ALTER TABLE `outreachparticipant` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachparticipant` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachprogram`
--

DROP TABLE IF EXISTS `outreachprogram`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachprogram` (
  `id` char(36) NOT NULL,
  `demandId` char(36) NOT NULL,
  `title` varchar(250) NOT NULL,
  `venue` varchar(250) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `capacity` int(11) NOT NULL,
  `publishedAt` datetime(3) DEFAULT NULL,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `OutreachProgram_demandId_startsAt_idx` (`demandId`,`startsAt`),
  CONSTRAINT `OutreachProgram_demandId_fkey` FOREIGN KEY (`demandId`) REFERENCES `outreachdemand` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachprogram`
--

LOCK TABLES `outreachprogram` WRITE;
/*!40000 ALTER TABLE `outreachprogram` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachprogram` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachprovince`
--

DROP TABLE IF EXISTS `outreachprovince`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachprovince` (
  `id` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `name` varchar(200) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `OutreachProvince_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachprovince`
--

LOCK TABLES `outreachprovince` WRITE;
/*!40000 ALTER TABLE `outreachprovince` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachprovince` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachsession`
--

DROP TABLE IF EXISTS `outreachsession`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachsession` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `title` varchar(250) NOT NULL,
  `topic` text NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `venue` varchar(250) DEFAULT NULL,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `OutreachSession_programId_startsAt_idx` (`programId`,`startsAt`),
  CONSTRAINT `OutreachSession_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `outreachprogram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachsession`
--

LOCK TABLES `outreachsession` WRITE;
/*!40000 ALTER TABLE `outreachsession` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachsession` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachsessionspeaker`
--

DROP TABLE IF EXISTS `outreachsessionspeaker`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachsessionspeaker` (
  `sessionId` char(36) NOT NULL,
  `speakerId` char(36) NOT NULL,
  PRIMARY KEY (`sessionId`,`speakerId`),
  KEY `OutreachSessionSpeaker_speakerId_idx` (`speakerId`),
  CONSTRAINT `OutreachSessionSpeaker_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `outreachsession` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `OutreachSessionSpeaker_speakerId_fkey` FOREIGN KEY (`speakerId`) REFERENCES `outreachspeaker` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachsessionspeaker`
--

LOCK TABLES `outreachsessionspeaker` WRITE;
/*!40000 ALTER TABLE `outreachsessionspeaker` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachsessionspeaker` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outreachspeaker`
--

DROP TABLE IF EXISTS `outreachspeaker`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `outreachspeaker` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `fullName` varchar(200) NOT NULL,
  `jobTitle` varchar(200) DEFAULT NULL,
  `organization` varchar(250) DEFAULT NULL,
  `email` varchar(254) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `OutreachSpeaker_programId_fullName_idx` (`programId`,`fullName`),
  CONSTRAINT `OutreachSpeaker_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `outreachprogram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outreachspeaker`
--

LOCK TABLES `outreachspeaker` WRITE;
/*!40000 ALTER TABLE `outreachspeaker` DISABLE KEYS */;
/*!40000 ALTER TABLE `outreachspeaker` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `person`
--

DROP TABLE IF EXISTS `person`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `person` (
  `id` char(36) NOT NULL,
  `personCode` varchar(60) NOT NULL,
  `employeeCode` varchar(60) DEFAULT NULL,
  `fullName` varchar(200) NOT NULL,
  `email` varchar(254) DEFAULT NULL,
  `phone` varchar(40) DEFAULT NULL,
  `orgUnitId` char(36) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Person_personCode_key` (`personCode`),
  UNIQUE KEY `Person_employeeCode_key` (`employeeCode`),
  UNIQUE KEY `Person_email_key` (`email`),
  KEY `Person_fullName_idx` (`fullName`),
  KEY `Person_orgUnitId_idx` (`orgUnitId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `person`
--

LOCK TABLES `person` WRITE;
/*!40000 ALTER TABLE `person` DISABLE KEYS */;
INSERT INTO `person` VALUES ('a4db1cb4-f764-11f1-ac02-50ebf6e2a12b','HV-B4B6998852294344881B672E22240216',NULL,'Test','test@gmail.com',NULL,NULL,'2026-12-11 06:22:26.432','2026-12-11 06:22:26.432');
/*!40000 ALTER TABLE `person` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectcodecounter`
--

DROP TABLE IF EXISTS `projectcodecounter`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectcodecounter` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectcodecounter`
--

LOCK TABLES `projectcodecounter` WRITE;
/*!40000 ALTER TABLE `projectcodecounter` DISABLE KEYS */;
INSERT INTO `projectcodecounter` VALUES (1),(2);
/*!40000 ALTER TABLE `projectcodecounter` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectfile`
--

DROP TABLE IF EXISTS `projectfile`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectfile` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `storageKey` char(36) NOT NULL,
  `originalName` varchar(255) NOT NULL,
  `mimeType` varchar(120) NOT NULL,
  `size` int(11) NOT NULL,
  `sha256` char(64) NOT NULL,
  `scanStatus` enum('CLEAN','INFECTED') NOT NULL,
  `uploadedById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `removedAt` datetime(3) DEFAULT NULL,
  `removedById` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProjectFile_storageKey_key` (`storageKey`),
  KEY `ProjectFile_projectId_createdAt_idx` (`projectId`,`createdAt`),
  KEY `ProjectFile_projectId_removedAt_idx` (`projectId`,`removedAt`),
  CONSTRAINT `ProjectFile_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectfile`
--

LOCK TABLES `projectfile` WRITE;
/*!40000 ALTER TABLE `projectfile` DISABLE KEYS */;
INSERT INTO `projectfile` VALUES ('73cb2b7b-7ee8-4d2f-b2b1-c151b2bbe800','3dcca1f9-28da-4580-9155-44eeb8ea154a','5ea88390-fcc3-4dfe-80fd-c1b7f32ca8de','Giấy đề nghị.doc','application/msword',16384,'0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e','CLEAN','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 13:01:47.289','2026-12-12 13:01:50.174','621c5926-f5bc-49e0-b21e-fb6066dcac5e'),('a5685f63-a3af-48c2-a26a-2d0264b566f1','3dcca1f9-28da-4580-9155-44eeb8ea154a','a6842dbe-ecba-4540-8d88-165fd924f94d','Đơn đề nghị của cá nhân.doc','application/msword',18944,'62cd0fdb80236b0db0a5948bbad1b4e7e974379f7f38fc463273897a1e9319f8','CLEAN','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 11:41:26.136','2026-12-12 12:57:38.353','621c5926-f5bc-49e0-b21e-fb6066dcac5e'),('ce872ea9-a89d-4e99-b99f-3710bfbc1a2d','3dcca1f9-28da-4580-9155-44eeb8ea154a','ed6cbd3b-531f-4102-94bc-18137cdf946c','Giấy đề nghị.doc','application/msword',16384,'0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e','CLEAN','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 12:41:03.873','2026-12-12 12:57:34.792','621c5926-f5bc-49e0-b21e-fb6066dcac5e'),('f24fac89-a524-4a13-ad62-9191d3483e3e','3dcca1f9-28da-4580-9155-44eeb8ea154a','44edfd3e-b2e3-4bc2-a196-1e8ef626b034','Giáº¥y Äá» nghá».doc','application/msword',16384,'0439c5f02d2bf235b43c419c5bc86bbd191c7da46fc5931dc5e260df31979f0e','CLEAN','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 11:32:49.166','2026-12-12 12:57:41.250','621c5926-f5bc-49e0-b21e-fb6066dcac5e');
/*!40000 ALTER TABLE `projectfile` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectmember`
--

DROP TABLE IF EXISTS `projectmember`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectmember` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `role` enum('PI','MEMBER') NOT NULL,
  `piProjectId` char(36) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProjectMember_projectId_userId_key` (`projectId`,`userId`),
  UNIQUE KEY `ProjectMember_piProjectId_key` (`piProjectId`),
  KEY `ProjectMember_userId_idx` (`userId`),
  CONSTRAINT `ProjectMember_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `ProjectMember_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `project_member_pi_pointer_matches_role` CHECK (`role` = 'PI' and `piProjectId` is not null or `role` = 'MEMBER' and `piProjectId` is null)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectmember`
--

LOCK TABLES `projectmember` WRITE;
/*!40000 ALTER TABLE `projectmember` DISABLE KEYS */;
INSERT INTO `projectmember` VALUES ('08306529-fad5-4c9d-8e02-2294b42796ef','3dcca1f9-28da-4580-9155-44eeb8ea154a','621c5926-f5bc-49e0-b21e-fb6066dcac5e','PI','3dcca1f9-28da-4580-9155-44eeb8ea154a','2026-12-11 07:53:32.936'),('3ab44327-6d8e-4992-ba90-562500288cd9','8e6d4493-d1b1-496d-bd3d-37f5defe7671','621c5926-f5bc-49e0-b21e-fb6066dcac5e','PI','8e6d4493-d1b1-496d-bd3d-37f5defe7671','2026-12-12 06:28:26.493'),('64b6600d-031e-4cca-91ea-935cc1ff69fb','3dcca1f9-28da-4580-9155-44eeb8ea154a','a57eba8b-b602-487c-995a-886be1ca7185','MEMBER',NULL,'2026-12-11 08:53:59.398');
/*!40000 ALTER TABLE `projectmember` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectprogressreport`
--

DROP TABLE IF EXISTS `projectprogressreport`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectprogressreport` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `period` varchar(80) NOT NULL,
  `percentComplete` int(11) NOT NULL,
  `achievements` text NOT NULL,
  `issues` text DEFAULT NULL,
  `nextPeriodPlan` text NOT NULL,
  `submittedById` char(36) NOT NULL,
  `submittedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProjectProgressReport_projectId_period_key` (`projectId`,`period`),
  KEY `ProjectProgressReport_projectId_submittedAt_idx` (`projectId`,`submittedAt`),
  CONSTRAINT `ProjectProgressReport_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectprogressreport`
--

LOCK TABLES `projectprogressreport` WRITE;
/*!40000 ALTER TABLE `projectprogressreport` DISABLE KEYS */;
/*!40000 ALTER TABLE `projectprogressreport` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectreturnrequest`
--

DROP TABLE IF EXISTS `projectreturnrequest`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectreturnrequest` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `workflowHistoryId` char(36) NOT NULL,
  `items` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`items`)),
  `returnedById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProjectReturnRequest_workflowHistoryId_key` (`workflowHistoryId`),
  KEY `ProjectReturnRequest_projectId_createdAt_idx` (`projectId`,`createdAt`),
  CONSTRAINT `ProjectReturnRequest_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `ProjectReturnRequest_workflowHistoryId_fkey` FOREIGN KEY (`workflowHistoryId`) REFERENCES `workflowhistory` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectreturnrequest`
--

LOCK TABLES `projectreturnrequest` WRITE;
/*!40000 ALTER TABLE `projectreturnrequest` DISABLE KEYS */;
/*!40000 ALTER TABLE `projectreturnrequest` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projectsubmissionversion`
--

DROP TABLE IF EXISTS `projectsubmissionversion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `projectsubmissionversion` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `version` int(11) NOT NULL,
  `snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`snapshot`)),
  `submittedById` char(36) NOT NULL,
  `submittedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProjectSubmissionVersion_projectId_version_key` (`projectId`,`version`),
  KEY `ProjectSubmissionVersion_projectId_submittedAt_idx` (`projectId`,`submittedAt`),
  CONSTRAINT `ProjectSubmissionVersion_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projectsubmissionversion`
--

LOCK TABLES `projectsubmissionversion` WRITE;
/*!40000 ALTER TABLE `projectsubmissionversion` DISABLE KEYS */;
INSERT INTO `projectsubmissionversion` VALUES ('9bec8da5-8a0a-4849-8c23-aee00d6372b0','8e6d4493-d1b1-496d-bd3d-37f5defe7671',1,'{\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"code\":\"NCKH-2026-000002\",\"title\":\"nghiên cứu AIii\",\"summary\":\"nghiên cứu khoa học\",\"field\":\"AI\",\"budget\":\"30000000\",\"orgUnitId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"statusAtSubmission\":\"DRAFT\",\"projectVersion\":1,\"members\":[{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"role\":\"PI\"}]}','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:29:36.779');
/*!40000 ALTER TABLE `projectsubmissionversion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `researchplan`
--

DROP TABLE IF EXISTS `researchplan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `researchplan` (
  `id` char(36) NOT NULL,
  `year` int(11) NOT NULL,
  `revision` int(11) NOT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `direction` text NOT NULL,
  `opensAt` datetime(3) NOT NULL,
  `closesAt` datetime(3) NOT NULL,
  `targetCount` int(11) NOT NULL,
  `budget` decimal(18,2) NOT NULL,
  `state` enum('DRAFT','SUBMITTED','APPROVED','PUBLISHED','SUPERSEDED') NOT NULL DEFAULT 'DRAFT',
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ResearchPlan_year_revision_key` (`year`,`revision`),
  KEY `ResearchPlan_state_year_idx` (`state`,`year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `researchplan`
--

LOCK TABLES `researchplan` WRITE;
/*!40000 ALTER TABLE `researchplan` DISABLE KEYS */;
INSERT INTO `researchplan` VALUES ('62faf791-9a5a-4e55-bb8f-2a9e18655cff',2026,2,4,'nghiên cứu phát triển','2026-12-10 06:29:00.000','2026-12-13 06:29:00.000',3,40000000.00,'PUBLISHED','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:29:23.324','2026-12-12 06:29:27.370'),('af30bef4-9929-4866-bff7-bbea35db1e19',2026,1,5,'nghien cuu AI','2026-12-10 06:25:00.000','2026-12-12 06:25:00.000',3,40000000.00,'SUPERSEDED','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:27:26.581','2026-12-12 06:29:27.378');
/*!40000 ALTER TABLE `researchplan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `researchproject`
--

DROP TABLE IF EXISTS `researchproject`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `researchproject` (
  `id` char(36) NOT NULL,
  `code` varchar(191) NOT NULL,
  `title` varchar(300) NOT NULL,
  `summary` text NOT NULL,
  `field` varchar(191) DEFAULT NULL,
  `budget` decimal(18,2) DEFAULT NULL,
  `orgUnitId` char(36) NOT NULL,
  `status` enum('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTANCE_PENDING','ACCEPTANCE_REVIEW','ACCEPTED','RECOGNIZED','ARCHIVED','NOT_ACCEPTED','CANCELLED','TERMINATED') NOT NULL DEFAULT 'DRAFT',
  `rating` enum('AVERAGE','GOOD','VERY_GOOD','EXCELLENT') DEFAULT NULL,
  `lastReason` varchar(191) DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `createdById` char(36) NOT NULL,
  `submittedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `researchPlanId` char(36) DEFAULT NULL,
  `ethicsStatus` varchar(20) DEFAULT NULL,
  `ethicsRecord` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`ethicsRecord`)),
  `acceptanceResult` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`acceptanceResult`)),
  PRIMARY KEY (`id`),
  UNIQUE KEY `ResearchProject_code_key` (`code`),
  KEY `ResearchProject_status_updatedAt_idx` (`status`,`updatedAt`),
  KEY `ResearchProject_orgUnitId_status_idx` (`orgUnitId`,`status`),
  KEY `ResearchProject_createdById_idx` (`createdById`),
  KEY `ResearchProject_researchPlanId_idx` (`researchPlanId`),
  CONSTRAINT `ResearchProject_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `orgunit` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `ResearchProject_researchPlanId_fkey` FOREIGN KEY (`researchPlanId`) REFERENCES `researchplan` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `project_rating_after_acceptance` CHECK (`status` in ('ACCEPTED','RECOGNIZED','ARCHIVED') and `rating` is not null or `status` not in ('ACCEPTED','RECOGNIZED','ARCHIVED') and `rating` is null)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `researchproject`
--

LOCK TABLES `researchproject` WRITE;
/*!40000 ALTER TABLE `researchproject` DISABLE KEYS */;
INSERT INTO `researchproject` VALUES ('3dcca1f9-28da-4580-9155-44eeb8ea154a','NCKH-2026-000001','nghiên cứu AI','tự động hóa nghiên cứu','a',1234567.00,'a5469461-0e37-4a5a-aa13-f52b436b2139','DRAFT',NULL,NULL,9,'621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'2026-12-11 07:53:32.936','2026-12-12 13:01:50.163',NULL,'REQUIRED','{\"dossierCode\":\"11\",\"notes\":\"sdcsacas\",\"recordedById\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"recordedAt\":\"2026-12-11T08:13:24.652Z\"}',NULL),('8e6d4493-d1b1-496d-bd3d-37f5defe7671','NCKH-2026-000002','nghiên cứu AIii','nghiên cứu khoa học','AI',30000000.00,'a5469461-0e37-4a5a-aa13-f52b436b2139','LIST_APPROVED',NULL,NULL,6,'621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:29:36.762','2026-12-12 06:28:26.493','2026-12-12 06:46:34.741','62faf791-9a5a-4e55-bb8f-2a9e18655cff','CLEARED','{\"dossierCode\":\"11\",\"decisionNo\":\"1\",\"decisionDate\":\"2026-12-11T00:00:00.000Z\",\"notes\":\"thông qua\",\"recordedById\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"recordedAt\":\"2026-12-12T06:46:34.739Z\"}',NULL);
/*!40000 ALTER TABLE `researchproject` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `researchproposal`
--

DROP TABLE IF EXISTS `researchproposal`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `researchproposal` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `revision` int(11) NOT NULL,
  `snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`snapshot`)),
  `submittedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `submittedBy` char(36) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ResearchProposal_projectId_revision_key` (`projectId`,`revision`),
  CONSTRAINT `ResearchProposal_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `researchproposal`
--

LOCK TABLES `researchproposal` WRITE;
/*!40000 ALTER TABLE `researchproposal` DISABLE KEYS */;
/*!40000 ALTER TABLE `researchproposal` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `session`
--

DROP TABLE IF EXISTS `session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `session` (
  `id` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `familyId` char(36) NOT NULL,
  `tokenHash` varchar(191) NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `revokedAt` datetime(3) DEFAULT NULL,
  `userAgent` varchar(191) DEFAULT NULL,
  `ip` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `lastSeenAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Session_tokenHash_key` (`tokenHash`),
  KEY `Session_userId_idx` (`userId`),
  KEY `Session_familyId_idx` (`familyId`),
  KEY `Session_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `session`
--

LOCK TABLES `session` WRITE;
/*!40000 ALTER TABLE `session` DISABLE KEYS */;
INSERT INTO `session` VALUES ('02508679-1647-4a37-b680-922e4e01c3e7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','a2d71b0b-20fc-49e4-9ff1-5aa5fbf2358d','df0ea6d2dd859fad43a22e278f2337c880e64006ff4fe6059bc068b8219edbb3','2026-12-11 14:13:23.615','2026-12-11 06:19:55.743','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 06:13:23.618','2026-12-11 06:18:29.862'),('0829d8ab-cf94-45e4-914f-59b76238b8d3','a7e05967-af18-4a5d-ab4c-07b2c15932d5','3cbd3a23-ad32-48c9-80b2-4f1388dce0fc','be0f4398d28c5689081b766da058aa4b0e51383539bdbd5e7f69fc8cd27c7ddd','2026-12-25 02:41:20.860','2026-12-11 02:42:19.576','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:41:20.863','2026-12-11 02:41:20.863'),('08eee7b1-ce66-4710-acf2-d9de703a443e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','890be312-2d36-451b-bcc8-b84f111dd261','a40c3cf0f08137debb4958187c61ec7f4cb442ac01c7492385f06a1f83964728','2026-12-12 20:37:43.717',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 12:53:10.749','2026-12-12 12:53:10.749'),('0bba2ea5-e3ba-4b69-b454-4a914ab78510','621c5926-f5bc-49e0-b21e-fb6066dcac5e','22c9fbe4-5771-49a6-a3c1-e8bf2f334a9c','8d17998b6efa49e47348194001fa86e36295cf0572a65ebe4fc605cca15077a0','2026-12-12 14:17:40.233','2026-12-12 06:45:20.392','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 06:17:40.235','2026-12-12 06:28:51.701'),('0dba64a8-568c-4665-8962-ff4e0d3d9c39','621c5926-f5bc-49e0-b21e-fb6066dcac5e','424e177b-ba75-4c9b-8ae8-82c79f18c8c9','650d7a832a14bf47908d7e86671dfbdc2153b585111f16dd5674832e475c976f','2026-12-11 20:15:21.288',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 12:15:21.289','2026-12-11 12:15:21.289'),('1b2f82d1-cbf7-402a-a345-beb970ebe8ff','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','b225fd10-7050-43b1-a78e-25736fafc25d','a3204179d2641462686d49119c64567662e0fb97f6e94794241b8961fdd8ef26','2026-12-25 03:10:34.871',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 03:10:34.873','2026-12-11 03:10:34.873'),('1be61add-ab04-4e3b-9e1d-743d0a576467','621c5926-f5bc-49e0-b21e-fb6066dcac5e','99955d4f-42c1-4697-baf2-8e87830bca05','b9bdb0c890ad1611810ef705b3cd86f12d549081f57970d5b8ddb61b16a880b7','2026-12-25 02:54:47.945','2026-12-11 03:10:07.502','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 02:54:47.947','2026-12-11 02:54:47.947'),('1d1e4eaf-5795-4744-8512-67bb4d508af6','621c5926-f5bc-49e0-b21e-fb6066dcac5e','3f1e8f0c-33c6-4a9b-bfb1-62852d98fcb7','2a89509d9557c62f5bc7e9fa10e923993c7a6b7d939a56ea2f318085a69a3617','2026-12-12 20:53:00.742',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 12:53:00.744','2026-12-12 13:00:48.735'),('1ecea061-d543-4cfa-abad-dcc02b088749','a7e05967-af18-4a5d-ab4c-07b2c15932d5','efb9dd0c-1831-4301-9920-17222647a03b','039d490013779c8b72bcb915c60b72c56a1f43efa0d9367c66ff4051d490956f','2026-12-11 20:14:51.206',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 12:14:51.209','2026-12-11 12:19:52.221'),('22c31685-1b69-40b9-8f36-4a6fff4b53a4','a7e05967-af18-4a5d-ab4c-07b2c15932d5','0d0f8d55-fa6b-4bad-a2f3-536c888d2418','a48e5078ad08f16743bbe24ba48ecc81a2c69d0fb40ff3b7cc3c7429c718c4c9','2026-12-11 11:48:39.042','2026-12-11 04:04:03.295','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:48:39.043','2026-12-11 04:00:19.960'),('24bf1859-78c8-483d-80f4-ad6b05248fbc','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','0ac5c1b0-7e9a-4b6b-a284-9e6e1e79189e','508860e87729a0dead3ea8edd0880bf64ef0927afe1b8f67df7298bb13b08fc0','2026-12-11 12:04:39.494','2026-12-11 04:31:27.350','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 04:20:40.747','2026-12-11 04:26:35.824'),('27400e63-9dc0-4728-808b-e930285b18e4','a7e05967-af18-4a5d-ab4c-07b2c15932d5','80e103ec-54de-4331-8856-12f5088faf69','8b62b14ca401cbe3c673c6cff927f340cd86a62f87a1fd1dedd756352a1d7cda','2026-12-25 03:09:20.268',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:09:20.271','2026-12-11 03:09:20.271'),('2b1d0ffc-3cde-44d2-8ba9-e48496fe09b1','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','95c5427f-bf40-481e-81c3-d581ef40935f','9363e3e1b4030d800a943b11140e5af03056d50c91771f0f041f7ae6feacf457','2026-12-11 11:49:03.870','2026-12-11 04:04:22.908','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 03:49:03.872','2026-12-11 03:59:17.006'),('2bf96400-6dc9-4296-813e-1e7442d64671','a7e05967-af18-4a5d-ab4c-07b2c15932d5','0d0f8d55-fa6b-4bad-a2f3-536c888d2418','d2393e0113d0bd827060bd1e616c07c68135520f79a9fde7ec279a3c429503ca','2026-12-11 11:48:39.042',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 04:36:59.826','2026-12-11 04:36:59.826'),('2f39102e-6f84-45d6-970f-2b68b742018f','a7e05967-af18-4a5d-ab4c-07b2c15932d5','890be312-2d36-451b-bcc8-b84f111dd261','1519706c7f4f888646bbf5e8d8798b99e0b034454d89405f6d2a034d048af7cf','2026-12-12 20:37:43.717','2026-12-12 12:53:10.732','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 12:37:43.718','2026-12-12 12:48:48.292'),('30047005-722e-457f-8631-2c4da77ce64d','621c5926-f5bc-49e0-b21e-fb6066dcac5e','b69e6b9f-e917-4484-ae47-710371199896','5dafe95ae353d93a4b18cf52f89653dcfe4081fa91448e5cae255e27178082bf','2026-12-11 16:43:32.650','2026-12-11 08:52:06.829','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:43:32.651','2026-12-11 08:51:10.389'),('31fdf85e-e8a3-47b1-91d1-2d6795ace015','a7e05967-af18-4a5d-ab4c-07b2c15932d5','73e4ea9c-ff6c-415e-b1e0-1d83ca28b75f','808f0367f08bffa0622e8a35241fa5e97b5fa1cc24aeb466cdaecdbb122ad2a9','2026-12-25 02:43:19.188','2026-12-11 02:52:05.785','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:43:19.189','2026-12-11 02:43:19.189'),('33e8dbf3-1587-49bd-ae46-8005b14333b6','621c5926-f5bc-49e0-b21e-fb6066dcac5e','258633f8-fd5f-45f6-95a8-eb5761dfe8da','5d533d5c7705c8f7119fdac362dbad9112604d587101858597b433d5fe4ca815','2026-12-11 16:11:53.422',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:43:15.330','2026-12-11 08:43:15.330'),('362dd6d7-91b7-4e62-8e57-0a388b9440a3','621c5926-f5bc-49e0-b21e-fb6066dcac5e','99955d4f-42c1-4697-baf2-8e87830bca05','8cddd3afc9e89c4b5da58aadbabe33afe8ec8930e5399e1207e2e0eecb4efcfc','2026-12-25 03:10:07.509',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 03:10:07.510','2026-12-11 03:10:07.510'),('3e9d3e51-4b2c-4455-9a41-8f72b4ef6e7e','621c5926-f5bc-49e0-b21e-fb6066dcac5e','8395adbf-4f3c-4d83-86a9-783bba7739b1','c58339e5674bb5ad19b7d6834cb1e845c7e72033d1bac3a8eb7cc497c0da9c4a','2026-12-12 20:29:18.938','2026-12-12 12:44:20.514','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 12:29:18.939','2026-12-12 12:39:50.062'),('41854254-2fdd-4335-be7e-e32a1110e012','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','4b71e430-40dc-45bd-9166-13aad0c0b43a','a03b00f387871f60a1c84405fcafab564a39991d5baebadcb5cf6498e54aed7e','2026-12-11 13:56:38.658','2026-12-11 06:11:04.186','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 05:56:38.664','2026-12-11 06:10:38.778'),('4daf4b44-003e-4e83-8723-ff12cef57b70','a7e05967-af18-4a5d-ab4c-07b2c15932d5','f5869b93-3d8f-4fdd-b767-018b32848dbc','d547d9395ed17f51a3c6d0ff4c8dcbad2b5b08addd9d4c89c560e112a967fd1e','2026-12-11 16:44:43.461','2026-12-11 09:00:19.303','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 08:44:43.463','2026-12-11 08:56:28.193'),('4df3b7bb-a990-4f82-a763-52ef777c8a8b','621c5926-f5bc-49e0-b21e-fb6066dcac5e','0290932c-c858-4e99-8daf-bd9e7ee184b3','4deecaf4b6463c0a294e171b559e02986a951d073af197ccb1d2cd9074a1036a','2026-12-12 19:22:34.906','2026-12-12 11:40:01.820','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 11:22:34.908','2026-12-12 11:34:46.006'),('4e308470-d2d2-49a9-8953-1b3c892bc476','74491f14-9dd6-42c0-a32d-d3cfef9fcc64','a50a12b2-cd3c-40b7-8f2a-daa495398170','1a0ab10a3549ad2b45cd312cb0f48d2a949e2fdfea3e639ca46369c2af98f1aa','2026-12-25 02:42:59.107','2026-12-11 02:43:07.699','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:42:59.108','2026-12-11 02:42:59.108'),('50350872-5588-48b0-98b0-dff6bb7fa1c6','621c5926-f5bc-49e0-b21e-fb6066dcac5e','932b9fa5-9148-4eb1-83f4-adb0435e61fa','3704576ce62bcf7d9b8d41ad8ae3783573609738cc71ef450470f587465c6626','2026-12-11 14:20:19.172','2026-12-11 06:22:05.048','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 06:20:19.176','2026-12-11 06:20:19.176'),('518b0d50-bc99-4b61-b17a-bbcc1a6f771e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','21e4d306-d4b6-4af5-af2b-7fb37db3bb7f','c07139b0fe0d35f06cc86ef2da8d33d8f70925181ff3e7508ab8641353008443','2026-12-12 19:22:08.732',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 11:40:49.278','2026-12-12 11:40:49.278'),('539ad7c4-592f-4f66-a4ff-5dc83f00e67b','621c5926-f5bc-49e0-b21e-fb6066dcac5e','3171eb60-03f7-4708-a3bd-03da6644290e','f7d66b37202bf082c8d99d2484107c6e3ebf54702996b3c27ee92c48238f0aa9','2026-12-11 15:28:29.409',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:07:53.545','2026-12-11 08:07:53.545'),('53c591dc-f488-44b4-84a1-c4ad56f41be0','621c5926-f5bc-49e0-b21e-fb6066dcac5e','0bb78bff-6f04-4cae-9f07-f957e6f31a32','cfd82264f9b8551ea53115b8ce18f99887a05ad180399b9c2fc7b5273cdabf9d','2026-12-12 14:46:06.543',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 06:46:06.544','2026-12-12 06:46:06.544'),('59c6099c-a58f-4e4a-bb5e-586421c51350','621c5926-f5bc-49e0-b21e-fb6066dcac5e','258633f8-fd5f-45f6-95a8-eb5761dfe8da','f75076781a1882db129581cb1be7579d5279ca2604a9ee2d2249a30c00193fdd','2026-12-11 16:11:53.422','2026-12-11 08:43:15.303','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:11:53.427','2026-12-11 08:17:13.609'),('5e7b2457-ce25-4202-9dfa-db546731af12','a7e05967-af18-4a5d-ab4c-07b2c15932d5','02cb8ee3-6277-4790-801b-e919ed96e881','240efb73963d3ef6614d2011c04b6ddc9306ba44a264b8b036b53ddd4aaa9964','2026-12-14 10:33:17.609',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-14 02:33:17.612','2026-12-14 02:38:35.753'),('6021551b-30fd-4d5c-bdf7-94d2606250a8','621c5926-f5bc-49e0-b21e-fb6066dcac5e','c1b9f854-5c24-49ce-8e79-e314b1967c87','6a674169b2c851847b03bbe9e882ea7267740dfc5f48f2fc2630fc5ad7acfbd9','2026-12-12 19:41:09.881',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 12:28:32.160','2026-12-12 12:28:32.160'),('602a7e2b-01e6-4a1b-8be2-fcb0a8d7f3b4','621c5926-f5bc-49e0-b21e-fb6066dcac5e','d47bffff-31ab-4d14-af8d-7d5fac6f871e','dc0c7e692da651a8530a75b181ac60da65595fa2d51d0f5ae3d5c2b4661f8975','2026-12-14 09:55:04.322',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-14 01:55:04.324','2026-12-14 02:05:50.214'),('670337e3-a268-4b3f-8117-e869e1774677','a7e05967-af18-4a5d-ab4c-07b2c15932d5','32489eb7-777a-4438-9232-ba05d4f1abfc','198be23d9127f2fca015b418ea4669b19caea64d339d584c59ed5bd3eb9e76cb','2026-12-12 14:16:59.020','2026-12-12 06:47:36.858','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-12 06:32:26.662','2026-12-12 06:45:03.924'),('6b192de2-b2f3-44bf-b9eb-d949fe81e935','a7e05967-af18-4a5d-ab4c-07b2c15932d5','ff43ca96-1af3-4aca-bfde-ff7cc96300cd','4ee7c7370067d0508c265af4171c8ab5419f0619210e0da1e53869f771773b32','2026-12-14 09:48:43.203',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-14 01:48:43.209','2026-12-14 01:59:54.434'),('6c189692-36d4-4091-aeed-8d8b5f397623','a7e05967-af18-4a5d-ab4c-07b2c15932d5','206e34cc-6221-48c2-b4af-4823a575df41','32ff46f8a00c36b052cc1cfadae73278a7cd6922dfb2cffa47a2df084ec7dddb','2026-12-11 14:03:59.835',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 06:19:05.164','2026-12-11 06:19:05.164'),('7bbe1143-6229-4b07-bf9d-efcb5630ee2e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','4dde59c3-d563-4ec8-8086-77407d0ae031','84261aece7c941de98b554a1473b52c5227bc7a4ccd3e8b54743ac1039be76a3','2026-12-11 15:28:57.472',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 07:45:03.063','2026-12-11 07:45:03.063'),('7d80fa1c-d088-43a5-8cfe-f876745c7e5f','a7e05967-af18-4a5d-ab4c-07b2c15932d5','80e103ec-54de-4331-8856-12f5088faf69','981399f56ed0783bad85ed9411838e1130dac1b537d8fff474f7590fe0fe63c2','2026-12-25 02:54:14.314','2026-12-11 03:09:20.226','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:54:14.316','2026-12-11 02:54:14.316'),('7f867793-d608-4021-b409-08980021b4eb','621c5926-f5bc-49e0-b21e-fb6066dcac5e','f28b735f-1d97-47d1-b67b-9375597625f4','9a2bbf0021319be6c6cb30f18ea0a0866c1ed1815a49c9e312eca900b0e89bec','2026-12-11 16:53:37.588','2026-12-11 08:54:41.946','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:53:37.590','2026-12-11 08:53:37.590'),('807b1d51-dd6d-4f22-9dfd-4afaa13cfc62','a7e05967-af18-4a5d-ab4c-07b2c15932d5','9463af39-e931-4de8-87b0-1a077a8e7544','3de2ad995e41b03a95726fb05c74ff98cba67f76430cf480a07d9199534480eb','2026-12-25 03:16:33.943','2026-12-11 03:22:27.968','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:21:57.858','2026-12-11 03:21:57.858'),('83300e08-f306-4437-b066-9ef6e49b2647','a7e05967-af18-4a5d-ab4c-07b2c15932d5','a2dd7c84-d858-46bc-9b07-a6b8968cfe5b','e0843d5af5b16eedbaaf6a6d583eaa00d2505336a418fcf3e62bb5dcc5a9341d','2026-12-11 15:45:18.218',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 08:07:49.876','2026-12-11 08:07:49.876'),('8c278fa2-a0d3-458b-88fa-9c9e705da35c','621c5926-f5bc-49e0-b21e-fb6066dcac5e','22c9fbe4-5771-49a6-a3c1-e8bf2f334a9c','fefe9dfb1cc5c53b9a7fee354c6f9da17e18c6a2ed840c4a85c52aa810a969c2','2026-12-12 14:17:40.233',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 06:45:20.407','2026-12-12 06:45:20.407'),('93f88ce5-992c-46af-b2bd-859661598480','621c5926-f5bc-49e0-b21e-fb6066dcac5e','3171eb60-03f7-4708-a3bd-03da6644290e','7d1850829307337fb38c5edba127b661b11ca7788507b5b5ff78baceca968a28','2026-12-11 15:28:29.409','2026-12-11 08:07:53.535','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 07:43:51.022','2026-12-11 07:56:54.183'),('9aab12af-27a2-423d-98c9-5740084f7cf7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','c1b9f854-5c24-49ce-8e79-e314b1967c87','2b316bd643c1ab9808484270f13ccca7571952bd47e045eea525f52014e23309','2026-12-12 19:41:09.881','2026-12-12 11:56:25.967','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 11:41:09.882','2026-12-12 11:55:25.783'),('9dafa01f-f0d9-4021-b669-5d414a113d60','a57eba8b-b602-487c-995a-886be1ca7185','2ebde1bb-dfde-40d1-9d4f-2875780923fe','75412bd0dcc701c5e18f7149f31d491d726376223cf2e7d6a6d6d1b69dadee26','2026-12-11 16:54:52.380','2026-12-11 09:51:43.196','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:54:52.381','2026-12-11 09:00:03.123'),('9de2ce8b-6e44-4e2a-852f-659e124074a0','621c5926-f5bc-49e0-b21e-fb6066dcac5e','3171eb60-03f7-4708-a3bd-03da6644290e','9a87ba6e7b3f770b97de7ce32d81a6974139ef048bccd6953f27b42faa754a19','2026-12-11 15:28:29.409','2026-12-11 07:43:51.010','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 07:28:29.426','2026-12-11 07:39:28.462'),('9e0dda9c-3bc8-4f3b-b422-71e1acf44369','a7e05967-af18-4a5d-ab4c-07b2c15932d5','a2dd7c84-d858-46bc-9b07-a6b8968cfe5b','fbeb43974a9285f28e2bf3835781596a6c57a58e5ce4d98bb2472f1bdfff4e2b','2026-12-11 15:45:18.218','2026-12-11 08:07:49.851','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 07:45:18.220','2026-12-11 07:53:58.299'),('9fba4e4a-42ab-409a-81e2-d4d1e9886413','621c5926-f5bc-49e0-b21e-fb6066dcac5e','c1b9f854-5c24-49ce-8e79-e314b1967c87','e76803f77b3eb408c2ca1e38fd19638bd4a1842940514497e83de9160ccdfdaf','2026-12-12 19:41:09.881','2026-12-12 12:11:39.689','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 11:56:25.994','2026-12-12 12:06:01.427'),('a1e8bdab-587b-47db-8d1c-a901b467e1fd','621c5926-f5bc-49e0-b21e-fb6066dcac5e','c1b9f854-5c24-49ce-8e79-e314b1967c87','bcd688823f90c082639ebdd1aab033c583468bc0dd42957ce76f7a9523767bc8','2026-12-12 19:41:09.881','2026-12-12 12:28:32.143','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 12:11:39.719','2026-12-12 12:20:47.693'),('a6d18fab-dd27-4f42-a56d-ce559f5789a2','a7e05967-af18-4a5d-ab4c-07b2c15932d5','21e4d306-d4b6-4af5-af2b-7fb37db3bb7f','23d28d95472342568f6e391de0f59f673cf9cfe0bd0d1ab7013b994cb0093959','2026-12-12 19:22:08.732','2026-12-12 11:40:49.272','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 11:22:08.746','2026-12-12 11:32:59.425'),('aabab4c2-90c0-4ce8-99c2-8fabf6c72656','621c5926-f5bc-49e0-b21e-fb6066dcac5e','7cddf169-7866-488e-8010-00198fcf80b7','82c0bbd70419a9492af98fca86458ee684e84d3ec6995bb9ad24f1a3180f0f5d','2026-12-25 02:42:27.228','2026-12-11 02:42:49.035','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:42:27.230','2026-12-11 02:42:27.230'),('b6641ed8-e316-44fe-9e97-08820da66f23','a7e05967-af18-4a5d-ab4c-07b2c15932d5','9463af39-e931-4de8-87b0-1a077a8e7544','913fc7e8538d110ce60c0e2120e39e649002dc05acc40ef71a9d859f6e697b5b','2026-12-25 03:16:33.943',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:22:58.304','2026-12-11 03:22:58.304'),('bdae62e8-1de4-4550-a354-4fd7ffb3081e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','0d0f8d55-fa6b-4bad-a2f3-536c888d2418','7c54d6cd25f79c1aba51e6bfcf49a98b44d68b8c18e70dc339d5750f46d6b26e','2026-12-11 11:48:39.042','2026-12-11 04:19:31.931','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 04:04:03.310','2026-12-11 04:14:42.634'),('bf28a016-7a4d-4414-ade5-4575cc9e62d7','a7e05967-af18-4a5d-ab4c-07b2c15932d5','f5869b93-3d8f-4fdd-b767-018b32848dbc','089ca734397008636745869246cf7ac09258537d8f5580be0e59bb6a4151073f','2026-12-11 16:44:43.461','2026-12-11 09:51:41.212','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 09:00:19.313','2026-12-11 09:05:19.447'),('c0c74645-5d6b-4f03-887b-9a0e7164b796','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','0ac5c1b0-7e9a-4b6b-a284-9e6e1e79189e','9dade3c80a3cecfc0f50d7a8bf74f0e63be19f2a45b36e87ed50ff24b9972824','2026-12-11 12:04:39.494',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 04:31:27.402','2026-12-11 04:31:27.402'),('c23a925d-c573-4bf6-9866-07c543afb959','a7e05967-af18-4a5d-ab4c-07b2c15932d5','4dde59c3-d563-4ec8-8086-77407d0ae031','ad7f503e8131e2b984e1b541ea4b09af81a66ebdf57c489268264339b1daa86f','2026-12-11 15:28:57.472','2026-12-11 07:45:03.045','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 07:28:57.474','2026-12-11 07:33:58.098'),('cb5fa302-a97f-44c4-b2ba-e6534d5aa54d','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','0ac5c1b0-7e9a-4b6b-a284-9e6e1e79189e','523210ee4eeefe4df61208d16c88aa05fe84b194c2cfae80dfd86255fab6e913','2026-12-11 12:04:39.494','2026-12-11 04:20:40.721','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 04:04:39.496','2026-12-11 04:18:11.023'),('cf2d49fb-f9d4-4162-84f5-2b5156b7bfdf','a7e05967-af18-4a5d-ab4c-07b2c15932d5','9463af39-e931-4de8-87b0-1a077a8e7544','c6fa17ca378da92aa6f6a651d654e029ee8364d85b673950947034a6a7771937','2026-12-25 03:16:33.943','2026-12-11 03:21:57.837','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:16:33.949','2026-12-11 03:16:33.949'),('d2107b05-99b9-477a-8a30-348d4273c91f','a7e05967-af18-4a5d-ab4c-07b2c15932d5','9463af39-e931-4de8-87b0-1a077a8e7544','f17de9aa1171a060c3fc6a7a052b678933925faa852cc5bad2dd56028465ec7f','2026-12-25 03:16:33.943','2026-12-11 03:22:58.210','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 03:22:27.973','2026-12-11 03:22:27.973'),('d41f3a5d-13d3-4a87-9c39-68effe38e58c','7c1d1ec4-9346-4ca3-812c-12a81d814729','70072e77-bb2a-41a5-9f7a-65a53df99eb5','5a5c08b481d1d3fe47123ebc02c1eebeae15bd39964c5b5354b1aaee1fd9d4b8','2026-12-14 10:38:50.754',NULL,'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.22621.2428','127.0.0.1','2026-12-14 02:38:50.755','2026-12-14 02:38:50.755'),('d74a3ef4-a94c-41e7-bc4b-046165061f45','621c5926-f5bc-49e0-b21e-fb6066dcac5e','5255dfda-56cf-43c9-81f5-42bb671fb462','d061911accf99188095b7b2f8ed1bfb5dd1a64e8f480041a60da83bab5e0f711','2026-12-25 02:53:10.591','2026-12-11 02:54:01.231','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 02:53:10.593','2026-12-11 02:53:10.593'),('d88f1ac9-33b8-4c26-b791-a286e328e465','a7e05967-af18-4a5d-ab4c-07b2c15932d5','0d0f8d55-fa6b-4bad-a2f3-536c888d2418','3eb607fca704b3e47cc5bd873ac11d67e205b10eadb072fd8fe1711c0f5a8e9a','2026-12-11 11:48:39.042','2026-12-11 04:36:59.795','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 04:19:31.943','2026-12-11 04:24:38.632'),('da724057-36ed-4b07-953d-9940905cafbc','a7e05967-af18-4a5d-ab4c-07b2c15932d5','32489eb7-777a-4438-9232-ba05d4f1abfc','521c7df5327f8afc6794172dbbfa05b17ffec6ecd4f334d5fa84180bcd676066','2026-12-12 14:16:59.020',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-12 06:47:36.866','2026-12-12 06:47:36.866'),('e4af8b43-9f77-4a2f-a013-742f9cb889b2','a57eba8b-b602-487c-995a-886be1ca7185','79a50f45-cc65-4a15-a620-1003498cce61','c57662797231b449938efa4e314e97980a25e657426384bb0082e0af5665667f','2026-12-11 16:52:53.366','2026-12-11 08:53:20.263','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:52:53.367','2026-12-11 08:52:53.367'),('e5359667-8b9a-4499-8587-91d96b36de60','621c5926-f5bc-49e0-b21e-fb6066dcac5e','0290932c-c858-4e99-8daf-bd9e7ee184b3','9e5d5e9e5da4a8fc2a46c4adbbe64d0d340428e149c5eeedcb006941fbf74951','2026-12-12 19:22:34.906',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 11:40:01.831','2026-12-12 11:40:01.831'),('ec038181-9537-4923-86d7-2690115743e7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','8395adbf-4f3c-4d83-86a9-783bba7739b1','0f6f800b5e1346443c3ddf1d24ed13c7baa0c8648ccc74c4fe8be15313de05e5','2026-12-12 20:29:18.938','2026-12-12 12:52:49.835','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-12 12:44:20.535','2026-12-12 12:49:22.708'),('f1317ac7-842e-4ac7-afde-331df796961e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','32489eb7-777a-4438-9232-ba05d4f1abfc','4cc1075d0e582c33f68049ead2b27df6ca8da19f717374eb62166a51450d528e','2026-12-12 14:16:59.020','2026-12-12 06:32:26.656','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-12 06:16:59.021','2026-12-12 06:30:56.525'),('f1b23583-462e-404f-9569-da943ae07902','a7e05967-af18-4a5d-ab4c-07b2c15932d5','206e34cc-6221-48c2-b4af-4823a575df41','a6f0d138ddf856575237196dbe7d63abc9c17055426660e39b51a21a2daa7323','2026-12-11 14:03:59.835','2026-12-11 06:19:05.156','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0','127.0.0.1','2026-12-11 06:03:59.837','2026-12-11 06:16:43.062'),('f1c9146c-a202-4a43-8fa3-016ccf0cd9ef','e5d370a9-6032-4379-a7ea-b7483946b316','038673cf-bbf6-4960-9130-a877402e6ac6','1e7a9fa9e8ac69f4c804956a9334527db287e9a8bbf6c077d18f8d8b89b145a0','2026-12-11 14:11:10.038','2026-12-11 06:13:17.671','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 06:11:10.040','2026-12-11 06:11:10.040'),('f4022757-72bb-4e27-b810-c6e24e9f850c','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','95c5427f-bf40-481e-81c3-d581ef40935f','0fa6902c9571034da11bf30f29367a26336c73f52405f779e1b8fa9de495696d','2026-12-11 11:49:03.870',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 04:04:22.920','2026-12-11 04:04:22.920'),('f451fc92-e80c-4443-953c-53a87f9226e1','a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','c27e4acb-f530-481a-bc8e-efd9b195366d','241497f6d81fdf692a1e4234d41e2ad14c0d12acff15e1bfa792c9d136b16ab4','2026-12-11 16:52:14.536','2026-12-11 08:52:32.126','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-11 08:52:14.537','2026-12-11 08:52:14.537'),('f677d55b-c632-42a8-8814-184fe1216a0d','621c5926-f5bc-49e0-b21e-fb6066dcac5e','7ec9fd08-37ef-49fb-ab41-3f61942a4865','87d2e2dc3f6b42ef386500ce7e24cf7cf91746a72b6c18766ad139a94ed979dd','2026-12-14 10:33:45.180',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','127.0.0.1','2026-12-14 02:33:45.182','2026-12-14 02:41:07.336'),('f77e64db-f451-4630-af1b-83572bb12783','a7e05967-af18-4a5d-ab4c-07b2c15932d5','758403ac-a60b-4100-84b6-3c828605f906','b3a9fc3b800eed431d11673d3514ae584b514bc7e48979a8be4a13c2d7aedbb6','2026-12-12 20:06:57.528',NULL,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 12:21:59.173','2026-12-12 12:32:13.362'),('fd47ef23-7048-4d19-8bb5-eaab1973821e','a7e05967-af18-4a5d-ab4c-07b2c15932d5','758403ac-a60b-4100-84b6-3c828605f906','6ce89d6976c87b8def52aa1621c12f54da342b51531acfd498d3edcae8fd9433','2026-12-12 20:06:57.528','2026-12-12 12:21:59.125','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0','127.0.0.1','2026-12-12 12:06:57.530','2026-12-12 12:19:37.274');
/*!40000 ALTER TABLE `session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `submission`
--

DROP TABLE IF EXISTS `submission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `submission` (
  `id` char(36) NOT NULL,
  `ownerType` varchar(60) NOT NULL,
  `ownerId` char(36) NOT NULL,
  `stageCode` varchar(80) NOT NULL,
  `versionNo` int(11) NOT NULL,
  `state` enum('SUBMITTED','RECEIVED','RETURNED','REJECTED','WITHDRAWN') NOT NULL DEFAULT 'SUBMITTED',
  `snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`snapshot`)),
  `documentIds` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`documentIds`)),
  `receiptCode` varchar(40) DEFAULT NULL,
  `submittedById` char(36) NOT NULL,
  `submittedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `receivedById` char(36) DEFAULT NULL,
  `receivedAt` datetime(3) DEFAULT NULL,
  `previousSubmissionId` char(36) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `returnReason` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Submission_ownerType_ownerId_stageCode_versionNo_key` (`ownerType`,`ownerId`,`stageCode`,`versionNo`),
  UNIQUE KEY `Submission_receiptCode_key` (`receiptCode`),
  KEY `Submission_ownerType_ownerId_stageCode_submittedAt_idx` (`ownerType`,`ownerId`,`stageCode`,`submittedAt`),
  KEY `Submission_state_submittedAt_idx` (`state`,`submittedAt`),
  KEY `Submission_previousSubmissionId_fkey` (`previousSubmissionId`),
  CONSTRAINT `Submission_previousSubmissionId_fkey` FOREIGN KEY (`previousSubmissionId`) REFERENCES `submission` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `submission`
--

LOCK TABLES `submission` WRITE;
/*!40000 ALTER TABLE `submission` DISABLE KEYS */;
INSERT INTO `submission` VALUES ('7f7c3189-f706-4702-8665-6a381f0164e3','RESEARCH_PROJECT','8e6d4493-d1b1-496d-bd3d-37f5defe7671','PROJECT_REGISTRATION',1,'RECEIVED','{\"projectId\":\"8e6d4493-d1b1-496d-bd3d-37f5defe7671\",\"code\":\"NCKH-2026-000002\",\"title\":\"nghiên cứu AIii\",\"summary\":\"nghiên cứu khoa học\",\"field\":\"AI\",\"budget\":\"30000000\",\"orgUnitId\":\"a5469461-0e37-4a5a-aa13-f52b436b2139\",\"statusAtSubmission\":\"DRAFT\",\"projectVersion\":1,\"members\":[{\"userId\":\"621c5926-f5bc-49e0-b21e-fb6066dcac5e\",\"role\":\"PI\"}]}','[]','NCKH-2026-804DE032','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:29:36.783','621c5926-f5bc-49e0-b21e-fb6066dcac5e','2026-12-12 06:29:42.845',NULL,'2026-12-12 06:29:36.783',NULL);
/*!40000 ALTER TABLE `submission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingattendance`
--

DROP TABLE IF EXISTS `trainingattendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingattendance` (
  `id` char(36) NOT NULL,
  `sessionId` char(36) NOT NULL,
  `enrollmentId` char(36) NOT NULL,
  `status` enum('PRESENT','ABSENT','EXCUSED') NOT NULL,
  `recordedById` char(36) NOT NULL,
  `recordedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingAttendance_sessionId_enrollmentId_key` (`sessionId`,`enrollmentId`),
  KEY `TrainingAttendance_enrollmentId_status_idx` (`enrollmentId`,`status`),
  CONSTRAINT `TrainingAttendance_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `trainingenrollment` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `TrainingAttendance_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `trainingclasssession` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingattendance`
--

LOCK TABLES `trainingattendance` WRITE;
/*!40000 ALTER TABLE `trainingattendance` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingattendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingcertificate`
--

DROP TABLE IF EXISTS `trainingcertificate`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingcertificate` (
  `id` char(36) NOT NULL,
  `enrollmentId` char(36) NOT NULL,
  `serialNo` varchar(60) DEFAULT NULL,
  `verifyHash` char(64) DEFAULT NULL,
  `issuedById` char(36) DEFAULT NULL,
  `issuedAt` datetime(3) DEFAULT NULL,
  `status` enum('DRAFT','SIGN_PENDING','SIGNED','ISSUED','PUBLISHED','RETURNED','SIGN_FAILED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `signedAt` datetime(3) DEFAULT NULL,
  `createdById` char(36) DEFAULT NULL,
  `signedById` char(36) DEFAULT NULL,
  `signedDocumentKey` varchar(100) DEFAULT NULL,
  `signedDocumentSha256` char(64) DEFAULT NULL,
  `returnedReason` text DEFAULT NULL,
  `publishedAt` datetime(3) DEFAULT NULL,
  `publishedById` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingCertificate_enrollmentId_key` (`enrollmentId`),
  UNIQUE KEY `TrainingCertificate_serialNo_key` (`serialNo`),
  UNIQUE KEY `TrainingCertificate_verifyHash_key` (`verifyHash`),
  UNIQUE KEY `TrainingCertificate_signedDocumentKey_key` (`signedDocumentKey`),
  CONSTRAINT `TrainingCertificate_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `trainingenrollment` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingcertificate`
--

LOCK TABLES `trainingcertificate` WRITE;
/*!40000 ALTER TABLE `trainingcertificate` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingcertificate` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingcertificatedelivery`
--

DROP TABLE IF EXISTS `trainingcertificatedelivery`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingcertificatedelivery` (
  `id` char(36) NOT NULL,
  `certificateId` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `status` enum('SENT','READ','DOWNLOADED') NOT NULL DEFAULT 'SENT',
  `sentAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `readAt` datetime(3) DEFAULT NULL,
  `downloadedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingCertificateDelivery_certificateId_userId_key` (`certificateId`,`userId`),
  KEY `TrainingCertificateDelivery_userId_status_sentAt_idx` (`userId`,`status`,`sentAt`),
  CONSTRAINT `TrainingCertificateDelivery_certificateId_fkey` FOREIGN KEY (`certificateId`) REFERENCES `trainingcertificate` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `TrainingCertificateDelivery_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingcertificatedelivery`
--

LOCK TABLES `trainingcertificatedelivery` WRITE;
/*!40000 ALTER TABLE `trainingcertificatedelivery` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingcertificatedelivery` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingclass`
--

DROP TABLE IF EXISTS `trainingclass`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingclass` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `title` varchar(250) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `venue` varchar(255) DEFAULT NULL,
  `capacity` int(11) DEFAULT NULL,
  `enrolledCount` int(11) NOT NULL DEFAULT 0,
  `status` enum('DRAFT','OPEN','CLOSED','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingClass_programId_code_key` (`programId`,`code`),
  KEY `TrainingClass_programId_status_startsAt_idx` (`programId`,`status`,`startsAt`),
  CONSTRAINT `TrainingClass_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `trainingprogram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingclass`
--

LOCK TABLES `trainingclass` WRITE;
/*!40000 ALTER TABLE `trainingclass` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingclass` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingclasssession`
--

DROP TABLE IF EXISTS `trainingclasssession`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingclasssession` (
  `id` char(36) NOT NULL,
  `classId` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `topic` varchar(250) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingClassSession_classId_code_key` (`classId`,`code`),
  KEY `TrainingClassSession_classId_startsAt_idx` (`classId`,`startsAt`),
  CONSTRAINT `TrainingClassSession_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `trainingclass` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingclasssession`
--

LOCK TABLES `trainingclasssession` WRITE;
/*!40000 ALTER TABLE `trainingclasssession` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingclasssession` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingdocument`
--

DROP TABLE IF EXISTS `trainingdocument`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingdocument` (
  `id` char(36) NOT NULL,
  `documentType` enum('ADMISSION','ASSIGNMENT','RESULT_CONFIRMATION','ADJUSTMENT','COMPLETION_CERTIFICATE') NOT NULL,
  `serialNo` varchar(60) DEFAULT NULL,
  `title` varchar(250) NOT NULL,
  `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`content`)),
  `enrollmentId` char(36) DEFAULT NULL,
  `planId` char(36) DEFAULT NULL,
  `requestId` char(36) DEFAULT NULL,
  `status` enum('DRAFT','SIGN_PENDING','SIGNED','ISSUED','PUBLISHED','RETURNED','SIGN_FAILED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `createdById` char(36) NOT NULL,
  `signedById` char(36) DEFAULT NULL,
  `signedAt` datetime(3) DEFAULT NULL,
  `signedDocumentKey` varchar(100) DEFAULT NULL,
  `signedDocumentSha256` char(64) DEFAULT NULL,
  `issuedById` char(36) DEFAULT NULL,
  `issuedAt` datetime(3) DEFAULT NULL,
  `publishedById` char(36) DEFAULT NULL,
  `publishedAt` datetime(3) DEFAULT NULL,
  `signFailureReason` text DEFAULT NULL,
  `returnedReason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingDocument_serialNo_key` (`serialNo`),
  UNIQUE KEY `TrainingDocument_signedDocumentKey_key` (`signedDocumentKey`),
  KEY `TrainingDocument_documentType_status_createdAt_idx` (`documentType`,`status`,`createdAt`),
  KEY `TrainingDocument_enrollmentId_idx` (`enrollmentId`),
  KEY `TrainingDocument_planId_idx` (`planId`),
  KEY `TrainingDocument_requestId_idx` (`requestId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingdocument`
--

LOCK TABLES `trainingdocument` WRITE;
/*!40000 ALTER TABLE `trainingdocument` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingdocument` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingdocumentdelivery`
--

DROP TABLE IF EXISTS `trainingdocumentdelivery`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingdocumentdelivery` (
  `id` char(36) NOT NULL,
  `documentId` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `status` enum('SENT','READ','DOWNLOADED') NOT NULL DEFAULT 'SENT',
  `sentAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `readAt` datetime(3) DEFAULT NULL,
  `downloadedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingDocumentDelivery_documentId_userId_key` (`documentId`,`userId`),
  KEY `TrainingDocumentDelivery_userId_status_sentAt_idx` (`userId`,`status`,`sentAt`),
  CONSTRAINT `TrainingDocumentDelivery_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `trainingdocument` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `TrainingDocumentDelivery_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingdocumentdelivery`
--

LOCK TABLES `trainingdocumentdelivery` WRITE;
/*!40000 ALTER TABLE `trainingdocumentdelivery` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingdocumentdelivery` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingenrollment`
--

DROP TABLE IF EXISTS `trainingenrollment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingenrollment` (
  `id` char(36) NOT NULL,
  `programId` char(36) NOT NULL,
  `classId` char(36) DEFAULT NULL,
  `userId` char(36) NOT NULL,
  `status` enum('SUBMITTED','RECEIVED','RETURNED','REJECTED','APPROVED','ENROLLED','IN_TRAINING','EVALUATION','COMPLETED','NOT_COMPLETED','CERTIFIED','WITHDRAWN') NOT NULL DEFAULT 'SUBMITTED',
  `version` int(11) NOT NULL DEFAULT 1,
  `reason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingEnrollment_programId_userId_key` (`programId`,`userId`),
  KEY `TrainingEnrollment_classId_status_createdAt_idx` (`classId`,`status`,`createdAt`),
  KEY `TrainingEnrollment_userId_status_createdAt_idx` (`userId`,`status`,`createdAt`),
  CONSTRAINT `TrainingEnrollment_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `trainingclass` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `TrainingEnrollment_programId_fkey` FOREIGN KEY (`programId`) REFERENCES `trainingprogram` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `TrainingEnrollment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingenrollment`
--

LOCK TABLES `trainingenrollment` WRITE;
/*!40000 ALTER TABLE `trainingenrollment` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingenrollment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingenrollmenthistory`
--

DROP TABLE IF EXISTS `trainingenrollmenthistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingenrollmenthistory` (
  `id` char(36) NOT NULL,
  `enrollmentId` char(36) NOT NULL,
  `action` varchar(40) NOT NULL,
  `fromStatus` enum('SUBMITTED','RECEIVED','RETURNED','REJECTED','APPROVED','ENROLLED','IN_TRAINING','EVALUATION','COMPLETED','NOT_COMPLETED','CERTIFIED','WITHDRAWN') NOT NULL,
  `toStatus` enum('SUBMITTED','RECEIVED','RETURNED','REJECTED','APPROVED','ENROLLED','IN_TRAINING','EVALUATION','COMPLETED','NOT_COMPLETED','CERTIFIED','WITHDRAWN') NOT NULL,
  `actorId` char(36) NOT NULL,
  `reason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `TrainingEnrollmentHistory_enrollmentId_createdAt_idx` (`enrollmentId`,`createdAt`),
  CONSTRAINT `TrainingEnrollmentHistory_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `trainingenrollment` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingenrollmenthistory`
--

LOCK TABLES `trainingenrollmenthistory` WRITE;
/*!40000 ALTER TABLE `trainingenrollmenthistory` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingenrollmenthistory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingevaluation`
--

DROP TABLE IF EXISTS `trainingevaluation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingevaluation` (
  `id` char(36) NOT NULL,
  `enrollmentId` char(36) NOT NULL,
  `score` int(11) NOT NULL,
  `attendancePercent` int(11) NOT NULL,
  `passed` tinyint(1) NOT NULL,
  `comments` text DEFAULT NULL,
  `evaluatedById` char(36) NOT NULL,
  `evaluatedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingEvaluation_enrollmentId_key` (`enrollmentId`),
  CONSTRAINT `TrainingEvaluation_enrollmentId_fkey` FOREIGN KEY (`enrollmentId`) REFERENCES `trainingenrollment` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingevaluation`
--

LOCK TABLES `trainingevaluation` WRITE;
/*!40000 ALTER TABLE `trainingevaluation` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingevaluation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingoutboundnominee`
--

DROP TABLE IF EXISTS `trainingoutboundnominee`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingoutboundnominee` (
  `id` char(36) NOT NULL,
  `planId` char(36) NOT NULL,
  `fullName` varchar(200) NOT NULL,
  `email` varchar(254) DEFAULT NULL,
  `employeeCode` varchar(60) DEFAULT NULL,
  `jobTitle` varchar(200) DEFAULT NULL,
  `status` enum('NOMINATED','APPROVED','REJECTED','ATTENDED','PASSED','FAILED','FOLLOW_UP_DONE') NOT NULL DEFAULT 'NOMINATED',
  `result` text DEFAULT NULL,
  `followUp` text DEFAULT NULL,
  `followUpDueAt` datetime(3) DEFAULT NULL,
  `version` int(11) NOT NULL DEFAULT 1,
  `nominatedById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingOutboundNominee_plan_employee_key` (`planId`,`employeeCode`),
  KEY `TrainingOutboundNominee_plan_status_idx` (`planId`,`status`),
  KEY `TrainingOutboundNominee_email_idx` (`email`),
  CONSTRAINT `TrainingOutboundNominee_plan_fkey` FOREIGN KEY (`planId`) REFERENCES `trainingoutboundplan` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingoutboundnominee`
--

LOCK TABLES `trainingoutboundnominee` WRITE;
/*!40000 ALTER TABLE `trainingoutboundnominee` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingoutboundnominee` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingoutboundplan`
--

DROP TABLE IF EXISTS `trainingoutboundplan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingoutboundplan` (
  `id` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `title` varchar(250) NOT NULL,
  `provider` varchar(250) NOT NULL,
  `description` text NOT NULL,
  `orgUnitId` char(36) NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `budget` decimal(18,2) DEFAULT NULL,
  `status` enum('DRAFT','SUBMITTED','APPROVED','IN_PROGRESS','COMPLETED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingOutboundPlan_code_key` (`code`),
  KEY `TrainingOutboundPlan_org_status_starts_idx` (`orgUnitId`,`status`,`startsAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingoutboundplan`
--

LOCK TABLES `trainingoutboundplan` WRITE;
/*!40000 ALTER TABLE `trainingoutboundplan` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingoutboundplan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingoutboundrequest`
--

DROP TABLE IF EXISTS `trainingoutboundrequest`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingoutboundrequest` (
  `id` char(36) NOT NULL,
  `requestNo` varchar(40) NOT NULL,
  `requesterId` char(36) NOT NULL,
  `orgUnitId` char(36) NOT NULL,
  `planId` char(36) DEFAULT NULL,
  `title` varchar(250) NOT NULL,
  `provider` varchar(250) NOT NULL,
  `description` text NOT NULL,
  `startsAt` datetime(3) NOT NULL,
  `endsAt` datetime(3) NOT NULL,
  `budgetEstimate` decimal(18,2) DEFAULT NULL,
  `evidence` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`evidence`)),
  `status` enum('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `reason` text DEFAULT NULL,
  `unitReviewedById` char(36) DEFAULT NULL,
  `unitReviewedAt` datetime(3) DEFAULT NULL,
  `officerReceivedById` char(36) DEFAULT NULL,
  `officerReceivedAt` datetime(3) DEFAULT NULL,
  `adjustmentRequested` text DEFAULT NULL,
  `result` text DEFAULT NULL,
  `followUp` text DEFAULT NULL,
  `followUpDueAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingOutboundRequest_requestNo_key` (`requestNo`),
  KEY `TrainingOutboundRequest_requesterId_status_createdAt_idx` (`requesterId`,`status`,`createdAt`),
  KEY `TrainingOutboundRequest_orgUnitId_status_createdAt_idx` (`orgUnitId`,`status`,`createdAt`),
  KEY `TrainingOutboundRequest_planId_idx` (`planId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingoutboundrequest`
--

LOCK TABLES `trainingoutboundrequest` WRITE;
/*!40000 ALTER TABLE `trainingoutboundrequest` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingoutboundrequest` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingoutboundrequesthistory`
--

DROP TABLE IF EXISTS `trainingoutboundrequesthistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingoutboundrequesthistory` (
  `id` char(36) NOT NULL,
  `requestId` char(36) NOT NULL,
  `action` varchar(40) NOT NULL,
  `fromState` enum('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL,
  `toState` enum('DRAFT','SUBMITTED','UNIT_RETURNED','UNIT_APPROVED','OFFICER_RECEIVED','OFFICER_REJECTED','APPROVED','IN_PROGRESS','COMPLETION_PENDING','COMPLETED','CANCELLED') NOT NULL,
  `actorId` char(36) NOT NULL,
  `reason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `TrainingOutboundRequestHistory_requestId_createdAt_idx` (`requestId`,`createdAt`),
  CONSTRAINT `TrainingOutboundRequestHistory_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `trainingoutboundrequest` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingoutboundrequesthistory`
--

LOCK TABLES `trainingoutboundrequesthistory` WRITE;
/*!40000 ALTER TABLE `trainingoutboundrequesthistory` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingoutboundrequesthistory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trainingprogram`
--

DROP TABLE IF EXISTS `trainingprogram`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trainingprogram` (
  `id` char(36) NOT NULL,
  `code` varchar(40) NOT NULL,
  `title` varchar(250) NOT NULL,
  `description` text NOT NULL,
  `orgUnitId` char(36) NOT NULL,
  `registrationTarget` enum('PROGRAM','CLASS') NOT NULL,
  `registrationOpensAt` datetime(3) DEFAULT NULL,
  `registrationClosesAt` datetime(3) DEFAULT NULL,
  `capacity` int(11) DEFAULT NULL,
  `enrolledCount` int(11) NOT NULL DEFAULT 0,
  `minimumAttendancePercent` int(11) DEFAULT NULL,
  `passingScore` int(11) DEFAULT NULL,
  `status` enum('DRAFT','PUBLISHED','CLOSED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  `version` int(11) NOT NULL DEFAULT 1,
  `createdById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `TrainingProgram_code_key` (`code`),
  KEY `TrainingProgram_orgUnitId_status_updatedAt_idx` (`orgUnitId`,`status`,`updatedAt`),
  KEY `TrainingProgram_registration_window_idx` (`status`,`registrationOpensAt`,`registrationClosesAt`),
  CONSTRAINT `TrainingProgram_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `orgunit` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trainingprogram`
--

LOCK TABLES `trainingprogram` WRITE;
/*!40000 ALTER TABLE `trainingprogram` DISABLE KEYS */;
/*!40000 ALTER TABLE `trainingprogram` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `user` (
  `id` char(36) NOT NULL,
  `email` varchar(254) NOT NULL,
  `passwordHash` varchar(191) NOT NULL,
  `fullName` varchar(191) NOT NULL,
  `role` enum('ADMIN_TECH','MANAGER','OFFICER_NCKH','UNIT_HEAD','STAFF','LEARNER') NOT NULL DEFAULT 'STAFF',
  `orgUnitId` char(36) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `failedLogins` int(11) NOT NULL DEFAULT 0,
  `lockedUntil` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `emailVerifiedAt` datetime(3) DEFAULT NULL,
  `mustChangePassword` tinyint(1) NOT NULL DEFAULT 0,
  `initialPasswordExpiresAt` datetime(3) DEFAULT NULL,
  `personId` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_email_key` (`email`),
  KEY `User_role_idx` (`role`),
  KEY `User_orgUnitId_idx` (`orgUnitId`),
  KEY `User_personId_idx` (`personId`),
  CONSTRAINT `User_orgUnitId_fkey` FOREIGN KEY (`orgUnitId`) REFERENCES `orgunit` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `User_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `person` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES ('57e897c0-33e3-4828-b506-5aa48e992984','admin@example.vn','$argon2id$v=19$m=19456,t=2,p=1$NsEVlja/SmL1yBscxpCM3g$HHWi7laLBuUV7hMJmBhDGHpiFB2j1aj9a4DA2AUk1jY','Quản trị hệ thống','ADMIN_TECH',NULL,1,0,NULL,'2026-12-14 02:36:50.787','2026-12-14 02:36:50.787',NULL,0,NULL,NULL),('621c5926-f5bc-49e0-b21e-fb6066dcac5e','canbo.nckh@example.vn','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Cán bộ phòng NCKH','OFFICER_NCKH','a5469461-0e37-4a5a-aa13-f52b436b2139',1,0,NULL,'2026-12-11 02:41:02.089','2026-12-14 02:36:50.798',NULL,0,NULL,NULL),('74491f14-9dd6-42c0-a32d-d3cfef9fcc64','bacsi.noi@example.vn','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Bác sĩ khoa Nội','STAFF','985da320-b848-4add-976c-44ec308be822',1,0,NULL,'2026-12-11 02:41:02.096','2026-12-14 02:36:50.805',NULL,0,NULL,NULL),('7c1d1ec4-9346-4ca3-812c-12a81d814729','lanhdao@example.vn','$argon2id$v=19$m=19456,t=2,p=1$NsEVlja/SmL1yBscxpCM3g$HHWi7laLBuUV7hMJmBhDGHpiFB2j1aj9a4DA2AUk1jY','Lãnh đạo viện','MANAGER','a5469461-0e37-4a5a-aa13-f52b436b2139',1,0,NULL,'2026-12-14 02:36:50.791','2026-12-14 02:36:50.791',NULL,0,NULL,NULL),('a57eba8b-b602-487c-995a-886be1ca7185','truongkhoa.noi@example.vn','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Trưởng khoa Nội','UNIT_HEAD','985da320-b848-4add-976c-44ec308be822',1,0,NULL,'2026-12-11 02:41:02.093','2026-12-14 02:36:50.801',NULL,0,NULL,NULL),('a77f00fe-658c-44b1-9bc6-2ac2bd0624f7','lanhdao@gmail.com','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Lãnh đạo viện','MANAGER','a5469461-0e37-4a5a-aa13-f52b436b2139',1,0,NULL,'2026-12-11 02:41:02.082','2026-12-11 02:41:02.082',NULL,0,NULL,NULL),('a7e05967-af18-4a5d-ab4c-07b2c15932d5','admin@gmail.com','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Quản trị hệ thống','ADMIN_TECH',NULL,1,0,NULL,'2026-12-11 02:41:02.074','2026-12-11 12:14:51.197',NULL,0,NULL,NULL),('e5d370a9-6032-4379-a7ea-b7483946b316','bacsi.ngoai@example.vn','$argon2id$v=19$m=19456,t=2,p=1$kxHwYjfVXMDKFAoOwTfpgQ$E7Jn/dOCufiudHwAy4v7E5/tx9izyyfdTFKZjOP2/qs','Bác sĩ khoa Ngoại','STAFF','5f8667f2-4d29-4ef3-9ab2-69ea931393e8',1,0,NULL,'2026-12-11 02:41:02.100','2026-12-14 02:36:50.808',NULL,0,NULL,NULL);
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `userpermissiongrant`
--

DROP TABLE IF EXISTS `userpermissiongrant`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `userpermissiongrant` (
  `id` char(36) NOT NULL,
  `userId` char(36) NOT NULL,
  `permission` varchar(120) NOT NULL,
  `scopeType` enum('HOSPITAL','UNIT','PROJECT','CLASS','ORG','SELF') NOT NULL,
  `scopeId` char(36) DEFAULT NULL,
  `validFrom` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `validUntil` datetime(3) DEFAULT NULL,
  `revokedAt` datetime(3) DEFAULT NULL,
  `grantedById` char(36) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `UserPermissionGrant_user_valid_idx` (`userId`,`permission`,`revokedAt`,`validFrom`,`validUntil`),
  KEY `UserPermissionGrant_scopeType_scopeId_idx` (`scopeType`,`scopeId`),
  CONSTRAINT `UserPermissionGrant_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `userpermissiongrant`
--

LOCK TABLES `userpermissiongrant` WRITE;
/*!40000 ALTER TABLE `userpermissiongrant` DISABLE KEYS */;
INSERT INTO `userpermissiongrant` VALUES ('03fd640b-6b8b-4be9-88cb-2d6e27fad43e','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.approve','HOSPITAL',NULL,'2026-12-12 06:26:17.750',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:26:17.750'),('5d085db3-cbbc-498e-9f11-f96c6a914d1a','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.ethics.manage','HOSPITAL',NULL,'2026-12-12 06:45:18.677',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:45:18.680'),('7b1c6612-1c88-48dc-a4aa-45a38541d969','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.create','HOSPITAL',NULL,'2026-12-12 06:25:15.418',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:25:15.419'),('8738defb-e67e-4d46-a8b5-a8cbae02878b','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.council.manage','UNIT','a5469461-0e37-4a5a-aa13-f52b436b2139','2026-12-12 06:47:23.763',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:47:23.765'),('89d2a14f-3ab4-46c5-9bdd-a1e155f37abb','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.create','HOSPITAL',NULL,'2026-12-12 06:25:19.709',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:25:19.710'),('8d03d13a-4b01-4f03-a3e8-17dfe3067604','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.create','UNIT','a5469461-0e37-4a5a-aa13-f52b436b2139','2026-12-12 06:24:58.930',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:24:58.931'),('8fb9a37a-af0a-4a4a-9d9b-70f600e1c6f7','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.approve','UNIT','a5469461-0e37-4a5a-aa13-f52b436b2139','2026-12-12 06:23:46.712',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:23:46.713'),('9bddd07d-ccdb-4d40-8afa-853546025de2','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.approve','HOSPITAL',NULL,'2026-12-12 06:27:25.054',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:27:25.056'),('cd82b67b-1bf6-4201-812f-354729f91805','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.read_all','HOSPITAL',NULL,'2026-12-12 06:26:04.291',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:26:04.292'),('d92245ee-2b64-4c0b-8895-0bc85c0862b4','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.manage','HOSPITAL',NULL,'2026-12-12 06:27:21.175',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:27:21.177'),('eefc9383-5d13-45d9-b62e-ee42252e2c00','621c5926-f5bc-49e0-b21e-fb6066dcac5e','research.plan.manage','UNIT','a5469461-0e37-4a5a-aa13-f52b436b2139','2026-12-12 06:23:28.599',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:23:28.600'),('f6396d08-7e97-4a58-9105-ec8062f155f3','621c5926-f5bc-49e0-b21e-fb6066dcac5e','project.manage','HOSPITAL',NULL,'2026-12-12 06:26:14.912',NULL,NULL,'a7e05967-af18-4a5d-ab4c-07b2c15932d5','2026-12-12 06:26:14.913');
/*!40000 ALTER TABLE `userpermissiongrant` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `workflowhistory`
--

DROP TABLE IF EXISTS `workflowhistory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `workflowhistory` (
  `id` char(36) NOT NULL,
  `projectId` char(36) NOT NULL,
  `action` varchar(191) NOT NULL,
  `fromStatus` enum('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','NOT_ACCEPTED') NOT NULL,
  `toStatus` enum('DRAFT','SUBMITTED','RETURNED','REJECTED','WITHDRAWN','LIST_APPROVED','APPROVED','IN_PROGRESS','ACCEPTED','NOT_ACCEPTED') NOT NULL,
  `actorId` char(36) NOT NULL,
  `reason` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `WorkflowHistory_projectId_createdAt_idx` (`projectId`,`createdAt`),
  CONSTRAINT `WorkflowHistory_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `researchproject` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `workflowhistory`
--

LOCK TABLES `workflowhistory` WRITE;
/*!40000 ALTER TABLE `workflowhistory` DISABLE KEYS */;
INSERT INTO `workflowhistory` VALUES ('051feb26-9caa-4464-8efb-2942492bd466','8e6d4493-d1b1-496d-bd3d-37f5defe7671','submit','DRAFT','SUBMITTED','621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'2026-12-12 06:29:36.766'),('349382d5-41d2-44e1-ae5f-ae2b3d821a74','8e6d4493-d1b1-496d-bd3d-37f5defe7671','approve_list','SUBMITTED','LIST_APPROVED','621c5926-f5bc-49e0-b21e-fb6066dcac5e',NULL,'2026-12-12 06:29:51.607');
/*!40000 ALTER TABLE `workflowhistory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'nckh'
--

--
-- Dumping routines for database 'nckh'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-14  9:41:57
