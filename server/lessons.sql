USE learning_platform;

CREATE TABLE IF NOT EXISTS lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(255),
  content TEXT NOT NULL,
  sort_order INT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id INT NOT NULL,
  lesson_id INT NOT NULL,
  completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, lesson_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

INSERT IGNORE INTO lessons (title, description, content, sort_order) VALUES
('What is a variable?', 'Storing values in your program', 'A variable is a named box that holds a value. You can read it, change it, and use it later. For example, age = 20 stores the number 20 under the name age. Good variable names describe what they hold.', 1),
('Making decisions with if', 'Running code only when a condition is true', 'An if statement runs a block of code only when a condition is true. You can add else to run something different when it is false. Conditions use comparisons such as greater than, less than and equal to.', 2),
('Repeating work with loops', 'for and while loops', 'A loop repeats code. A for loop runs a set number of times, and a while loop runs as long as a condition stays true. Loops save you from writing the same line again and again.', 3),
('Functions', 'Reusable blocks of code', 'A function is a named block of code you can call whenever you need it. It can take inputs called parameters and give back a result. Functions keep programs organised and avoid repetition.', 4),
('Arrays and lists', 'Storing many values together', 'An array or list holds many values in order. You reach each item by its position, which starts at 0. Combine lists with loops to process every item.', 5);