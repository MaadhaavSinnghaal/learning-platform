CREATE DATABASE IF NOT EXISTS learning_platform;
USE learning_platform;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  course VARCHAR(100),
  completed_lessons INT DEFAULT 0,
  quiz_average DECIMAL(5,2) DEFAULT 0,
  learning_progress INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE USER IF NOT EXISTS 'appuser'@'localhost' IDENTIFIED BY 'sql123';
GRANT ALL PRIVILEGES ON learning_platform.* TO 'appuser'@'localhost';
FLUSH PRIVILEGES;