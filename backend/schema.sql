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
  role ENUM('admin', 'business', 'inspector', 'educator', 'visitor') NOT NULL DEFAULT 'visitor',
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
  status ENUM('enrolled', 'pending', 'completed') NOT NULL DEFAULT 'enrolled',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enrollments_user (user_id),
  CONSTRAINT fk_enrollments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

