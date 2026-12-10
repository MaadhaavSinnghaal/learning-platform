USE learning_platform;

CREATE TABLE IF NOT EXISTS quiz_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id INT NOT NULL,
  question VARCHAR(255) NOT NULL,
  option_a VARCHAR(150) NOT NULL,
  option_b VARCHAR(150) NOT NULL,
  option_c VARCHAR(150) NOT NULL,
  option_d VARCHAR(150) NOT NULL,
  correct_option CHAR(1) NOT NULL,
  UNIQUE KEY unique_question (lesson_id, question),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  lesson_id INT NOT NULL,
  score INT NOT NULL,
  total INT NOT NULL,
  taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

INSERT IGNORE INTO quiz_questions (lesson_id, question, option_a, option_b, option_c, option_d, correct_option) VALUES
((SELECT id FROM lessons WHERE title = 'What is a variable?'), 'What does a variable do?', 'Stores a value under a name', 'Draws graphics', 'Deletes files', 'Connects to the internet', 'A'),
((SELECT id FROM lessons WHERE title = 'What is a variable?'), 'In age = 20, what is the value stored?', 'age', '20', '=', 'variable', 'B'),
((SELECT id FROM lessons WHERE title = 'Making decisions with if'), 'When does an if block run?', 'Always', 'Only when its condition is true', 'Never', 'Only at the start of the program', 'B'),
((SELECT id FROM lessons WHERE title = 'Making decisions with if'), 'What does else do?', 'Runs when the condition is false', 'Repeats code', 'Defines a function', 'Stores a value', 'A'),
((SELECT id FROM lessons WHERE title = 'Repeating work with loops'), 'What is the main purpose of a loop?', 'Repeat code', 'Store text', 'Print errors', 'Rename files', 'A'),
((SELECT id FROM lessons WHERE title = 'Repeating work with loops'), 'Which loop is usually used for a set number of repeats?', 'if loop', 'for loop', 'else loop', 'return loop', 'B'),
((SELECT id FROM lessons WHERE title = 'Functions'), 'What is a function?', 'A named block of code you can reuse', 'A type of variable', 'A broken program', 'A file name', 'A'),
((SELECT id FROM lessons WHERE title = 'Functions'), 'What are the inputs to a function called?', 'Loops', 'Parameters', 'Comments', 'Errors', 'B'),
((SELECT id FROM lessons WHERE title = 'Arrays and lists'), 'What is the position of the first item in most lists?', '1', '10', '0', '-1', 'C'),
((SELECT id FROM lessons WHERE title = 'Arrays and lists'), 'What do you combine with lists to process every item?', 'Loops', 'Passwords', 'Colors', 'Images', 'A');