const { generateRecommendation } = require("./recommendations");

module.exports = function registerQuizRoutes(app, pool, requireAuth) {
  app.get("/api/lessons/:id/quiz", requireAuth, async (req, res) => {
    try {
      const [questions] = await pool.query(
        `SELECT id, question, option_a, option_b, option_c, option_d
         FROM quiz_questions WHERE lesson_id = ? ORDER BY id`,
        [req.params.id]
      );
      res.json(questions);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.post("/api/lessons/:id/quiz", requireAuth, async (req, res) => {
    try {
      const answers = req.body.answers || {};
      const [questions] = await pool.query(
        "SELECT id, correct_option FROM quiz_questions WHERE lesson_id = ?",
        [req.params.id]
      );
      if (questions.length === 0) {
        return res.status(404).json({ error: "No quiz for this lesson" });
      }

      let score = 0;
      const correct = {};
      for (const q of questions) {
        correct[q.id] = q.correct_option;
        if (answers[q.id] === q.correct_option) score++;
      }

      await pool.query(
        "INSERT INTO quiz_results (user_id, lesson_id, score, total) VALUES (?, ?, ?, ?)",
        [req.userId, req.params.id, score, questions.length]
      );

      // Automation: make a study tip in the background (the student does not wait for it)
      generateRecommendation(pool, req.userId).catch((err) =>
        console.error("Recommendation failed:", err.message)
      );

      res.json({ score, total: questions.length, correct });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });
};