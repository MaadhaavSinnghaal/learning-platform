USE learning_platform;

INSERT IGNORE INTO topics (subject_id, title, description, sort_order) VALUES
-- Programming Basics
((SELECT id FROM subjects WHERE name = 'Programming Basics'), 'Getting started', 'Variables and decisions', 1),
((SELECT id FROM subjects WHERE name = 'Programming Basics'), 'Loops, functions and data', 'Repeat, reuse and organise', 2),
-- Python
((SELECT id FROM subjects WHERE name = 'Python'), 'Python basics', 'Syntax, variables and input', 1),
((SELECT id FROM subjects WHERE name = 'Python'), 'Data types and control flow', 'Lists, dictionaries, loops and conditions', 2),
((SELECT id FROM subjects WHERE name = 'Python'), 'Functions and libraries', 'Reuse code and use modules', 3),
-- JavaScript
((SELECT id FROM subjects WHERE name = 'JavaScript'), 'Language core', 'Values, functions and objects', 1),
((SELECT id FROM subjects WHERE name = 'JavaScript'), 'Working with the DOM', 'Read and change web pages', 2),
((SELECT id FROM subjects WHERE name = 'JavaScript'), 'Modern JavaScript', 'ES features, modules and async code', 3),
-- HTML & CSS
((SELECT id FROM subjects WHERE name = 'HTML & CSS'), 'HTML structure', 'Elements, forms and semantics', 1),
((SELECT id FROM subjects WHERE name = 'HTML & CSS'), 'CSS styling', 'Selectors, colour and typography', 2),
((SELECT id FROM subjects WHERE name = 'HTML & CSS'), 'Layout', 'Flexbox, grid and responsive design', 3),
-- SQL & Databases
((SELECT id FROM subjects WHERE name = 'SQL & Databases'), 'Database basics', 'Tables, rows and keys', 1),
((SELECT id FROM subjects WHERE name = 'SQL & Databases'), 'Writing queries', 'SELECT, filtering and sorting', 2),
((SELECT id FROM subjects WHERE name = 'SQL & Databases'), 'Joins and design', 'Combining tables and good schema design', 3),
-- Data Structures
((SELECT id FROM subjects WHERE name = 'Data Structures'), 'Linear structures', 'Arrays and linked lists', 1),
((SELECT id FROM subjects WHERE name = 'Data Structures'), 'Stacks and queues', 'Last-in and first-in ordering', 2),
((SELECT id FROM subjects WHERE name = 'Data Structures'), 'Trees and graphs', 'Hierarchies and networks', 3);

UPDATE lessons
SET topic_id = (
  SELECT t.id FROM topics t JOIN subjects s ON s.id = t.subject_id
  WHERE s.name = 'Programming Basics' AND t.title = 'Getting started'
)
WHERE title IN ('What is a variable?', 'Making decisions with if');

UPDATE lessons
SET topic_id = (
  SELECT t.id FROM topics t JOIN subjects s ON s.id = t.subject_id
  WHERE s.name = 'Programming Basics' AND t.title = 'Loops, functions and data'
)
WHERE title IN ('Repeating work with loops', 'Functions', 'Arrays and lists');