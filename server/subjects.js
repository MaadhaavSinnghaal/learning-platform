module.exports = function registerSubjectRoutes(app, pool, requireAuth) {
  app.get("/api/subjects", requireAuth, async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT s.id, s.name AS title, s.description,
                COUNT(DISTINCT t.id) AS topic_count,
                COUNT(DISTINCT l.id) AS total_lessons,
                COUNT(DISTINCT lp.lesson_id) AS completed_lessons
         FROM subjects s
         LEFT JOIN topics t ON t.subject_id = s.id
         LEFT JOIN lessons l ON l.topic_id = t.id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
         GROUP BY s.id, s.name, s.description
         ORDER BY s.id`,
        [req.userId]
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.get("/api/subjects/:id", requireAuth, async (req, res) => {
    try {
      const [subjects] = await pool.query(
        "SELECT id, name AS title, description FROM subjects WHERE id = ?",
        [req.params.id]
      );
      if (subjects.length === 0) {
        return res.status(404).json({ error: "Subject not found" });
      }

      const [rows] = await pool.query(
        `SELECT t.id AS topic_id, t.title AS topic_title, t.description AS topic_description,
                l.id AS lesson_id, l.title AS lesson_title, l.description AS lesson_description,
                (lp.user_id IS NOT NULL) AS completed
         FROM topics t
         LEFT JOIN lessons l ON l.topic_id = t.id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
         WHERE t.subject_id = ?
         ORDER BY t.sort_order, t.id, l.sort_order, l.id`,
        [req.userId, req.params.id]
      );

      const topics = [];
      const byId = new Map();
      for (const row of rows) {
        if (!byId.has(row.topic_id)) {
          const topic = {
            id: row.topic_id,
            title: row.topic_title,
            description: row.topic_description,
            lessons: [],
          };
          byId.set(row.topic_id, topic);
          topics.push(topic);
        }
        if (row.lesson_id) {
          byId.get(row.topic_id).lessons.push({
            id: row.lesson_id,
            title: row.lesson_title,
            description: row.lesson_description,
            completed: Boolean(row.completed),
          });
        }
      }

      res.json({ ...subjects[0], topics });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });
};