-- CyberArmor MySQL Init Script
-- Runs once on first container start

CREATE DATABASE IF NOT EXISTS cyberarmor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE cyberarmor;

-- Performance tweaks for Django
SET GLOBAL innodb_buffer_pool_size = 256 * 1024 * 1024;  -- 256MB
SET GLOBAL max_connections = 200;

-- Django will create all tables via migrations.
-- This file just ensures the DB exists and sets charset.
SELECT 'CyberArmor MySQL database initialized.' AS status;
