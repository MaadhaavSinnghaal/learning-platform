USE learning_platform;

CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL DEFAULT ''
);

INSERT IGNORE INTO subjects (name, description) VALUES
  ('Programming Basics', 'Variables, conditions, loops, functions and arrays'),
  ('Python', 'Syntax, data types, functions and common libraries'),
  ('JavaScript', 'Core language, DOM and modern ES features'),
  ('HTML & CSS', 'Page structure, styling and layout'),
  ('SQL & Databases', 'Queries, joins, keys and design basics'),
  ('Data Structures', 'Arrays, lists, stacks, queues, trees and graphs');

ALTER TABLE quiz_questions
  ADD COLUMN subject_id INT NULL,
  MODIFY lesson_id INT NULL,
  ADD CONSTRAINT fk_questions_subject
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE;

UPDATE quiz_questions
  SET subject_id = (SELECT id FROM subjects WHERE name = 'Programming Basics')
  WHERE subject_id IS NULL;

ALTER TABLE quiz_questions
  ADD UNIQUE KEY unique_subject_question (subject_id, question);