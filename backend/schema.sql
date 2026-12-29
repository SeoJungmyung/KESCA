-- KESCA MySQL Schema (PHP + MySQL / MariaDB)
-- Run once on your MySQL database before using the API.

CREATE DATABASE IF NOT EXISTS kesca
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kesca;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'business', 'inspector', 'visitor', 'educator') NOT NULL DEFAULT 'visitor',
  name VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  owner_price_label VARCHAR(100) NOT NULL DEFAULT 'Free',
  employee_price_label VARCHAR(100) NOT NULL DEFAULT 'Inquire',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enrollments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  applicant_type ENUM('owner', 'employee') NOT NULL DEFAULT 'owner',
  status ENUM('enrolled', 'pending', 'completed') NOT NULL DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enrollments_user (user_id),
  CONSTRAINT fk_enrollments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_nodes (
  id VARCHAR(64) NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  parent_id VARCHAR(64) NULL,
  title VARCHAR(255) NOT NULL,
  node_type ENUM('section', 'content', 'quiz') NOT NULL DEFAULT 'section',
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_course_nodes_course (course_id, sort_order),
  KEY idx_course_nodes_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Note: no FK cascade on node_id so deleted nodes keep their content history orphaned
CREATE TABLE IF NOT EXISTS node_contents (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  node_id VARCHAR(64) NOT NULL,
  body LONGTEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,
  created_by VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_current TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_node_contents_node (node_id, is_current, version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gallery_images (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  image_path VARCHAR(500) NOT NULL,
  image_type ENUM('general', 'before', 'after') NOT NULL DEFAULT 'general',
  pair_id VARCHAR(64) NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gallery_status_visible (status, is_visible, sort_order, id),
  KEY idx_gallery_user (user_id),
  KEY idx_gallery_pair (pair_id),
  CONSTRAINT fk_gallery_images_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET NAMES utf8mb4;
-- =====================================================================
-- Seed: Commercial Cooking Operations course structure & Part 1 A-D content
-- =====================================================================
INSERT IGNORE INTO course_nodes (id, course_id, parent_id, title, node_type, sort_order) VALUES
('cc-part-1', 'commercial-cooking-operations', NULL, 'Part 1: Inspection Foundations, Fire Hazards & Scheduling', 'section', 0),
('cc-part-1-a', 'commercial-cooking-operations', 'cc-part-1', 'PART ONE A — COURSE INTRODUCTION AND PURPOSE', 'content', 0),
('cc-part-1-b', 'commercial-cooking-operations', 'cc-part-1', 'PART ONE B — UNDERSTANDING INSPECTION GOALS AND TASKS', 'content', 1),
('cc-part-1-c', 'commercial-cooking-operations', 'cc-part-1', 'PART ONE C — IDENTIFYING FIRE HAZARDS FOR INSPECTION', 'content', 2),
('cc-part-1-d', 'commercial-cooking-operations', 'cc-part-1', 'PART ONE D — SCHEDULING INSPECTIONS', 'content', 3),
('cc-part-2', 'commercial-cooking-operations', NULL, 'Part 2: System-Specific Inspections', 'section', 1),
('cc-part-3', 'commercial-cooking-operations', NULL, 'Part 3: Enforcement, Review & Evaluation', 'section', 2);

INSERT INTO node_contents (node_id, body, version, created_by, is_current)
SELECT 'cc-part-1-a', '<h3>Course Outline — General</h3><p>This course is developed for building owners, restaurant owners, exhaust cleaning contractors, fire, and health and building inspectors to provide the basic information for the effective inspection of ventilation control systems associated with commercial cooking establishments.</p><h3>Background</h3><p>Experience has indicated that very few systems are clean or are cleaned to a standard that effectively reduces the risks to health and safety. It is the intention of KESCA to develop industry standards to provide the best practice of work for the benefit of the related industry.</p><h3>Objectives &amp; Prerequisites</h3><p>The main objective is to educate affected industries and the general public on the importance of preventative maintenance and indoor air quality in relation to health and safety. Recommended reading includes NFPA 96, Fire Code, Building Code, and ASHRAE Manuals.</p>', 1, 'seed', 1
WHERE NOT EXISTS (SELECT 1 FROM node_contents WHERE node_id = 'cc-part-1-a');

INSERT INTO node_contents (node_id, body, version, created_by, is_current)
SELECT 'cc-part-1-b', '<h3>Establishing Inspection Requirements and Goals</h3><p>Restaurant facility professionals are charged with protecting their spaces from potential fire with the minimum fire safety requirement laid out in the NFPA 96 Standard. Goals of an inspection include reducing fire risk, ensuring a higher standard of cleanliness, promoting the payback ratio, and assisting KESCA with monitoring the industry through licensing and certification.</p><h3>NFPA 96 Standard Inspection Tasks</h3><ul><li>11.4.1: Exhaust systems with grease-laden deposits must be cleaned by a properly trained, qualified, and certified company.</li><li>11.4.2: Hoods, grease removal devices, fans, ducts and other appurtenances shall be cleaned to bare metal.</li><li>4.3.1 / 11.4.9: Access openings at sides/top and changes of direction; all access panels replaced.</li></ul>', 1, 'seed', 1
WHERE NOT EXISTS (SELECT 1 FROM node_contents WHERE node_id = 'cc-part-1-b');

INSERT INTO node_contents (node_id, body, version, created_by, is_current)
SELECT 'cc-part-1-c', '<h3>Fire Hazards to Inspect</h3><p>Inspect access doors, main duct leakage, grease buildup behind/under equipment, ceiling spaces, rooftop grease near exhaust fans, fire suppression linkages, lighting fixtures, drip trays, filters, and refrigeration coils.</p><h3>Fire Extinguishing Equipment (NFPA 96 Chapter 10)</h3><p>Automatic fire-extinguishing systems (UL 300) as primary protection and portable K-class extinguishers (NFPA 10) as secondary backup, with automatic fuel shutoff and accessible manual activation (42–48 in. above floor).</p><h3>Exhaust Duct Systems (NFPA 96 Chapter 7)</h3><p>Ducts must not pass through fire walls, must lead directly to the exterior, and must have no dips or traps. Access panels must be labeled: ACCESS PANEL — DO NOT OBSTRUCT.</p>', 1, 'seed', 1
WHERE NOT EXISTS (SELECT 1 FROM node_contents WHERE node_id = 'cc-part-1-c');

INSERT INTO node_contents (node_id, body, version, created_by, is_current)
SELECT 'cc-part-1-d', '<h3>Timing</h3><p>Avoid inspections during peak restaurant hours. The best times to schedule inspections are between 9:30–11:15 am or 2:00–4:15 pm.</p><h3>Inspection Frequency Requirements (NFPA 96 Chapter 11, Section 11.3)</h3><ul><li><strong>Solid Fuel Cooking Operations:</strong> Monthly</li><li><strong>High Volume Cooking Operations:</strong> Quarterly</li><li><strong>Moderate Volume Cooking Operations:</strong> Semiannually</li><li><strong>Low Volume Cooking Operations:</strong> Annually</li></ul>', 1, 'seed', 1
WHERE NOT EXISTS (SELECT 1 FROM node_contents WHERE node_id = 'cc-part-1-d');

-- =====================================================================
-- How to create an Admin user directly in MySQL:
-- 1. Generate a password hash using PHP CLI:
--    php -r "echo password_hash('YourStrongPasswordHere', PASSWORD_DEFAULT) . PHP_EOL;"
-- 2. Replace <PASTE_HASH_HERE> below and run the INSERT statement:
-- =====================================================================
-- INSERT INTO users (email, password_hash, role, name)
-- VALUES (
--   'admin@kesca.ca',
--   '<PASTE_HASH_HERE>',
--   'admin',
--   'Rob Sweet'
-- );
