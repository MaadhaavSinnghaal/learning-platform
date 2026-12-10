const { askAI } = require("./ai");

const COOLDOWN_SECONDS = 30;

async function logRun(pool, status, message) {
  try {
    await pool.query(
      "INSERT INTO automation_logs (job, status, message) VALUES (?, ?, ?)",
      ["recommendation", status, String(message).slice(0, 250)]
    );
  } catch (err) {
    console.error("Could not write automation log:", err.message);
  }
}

async function generateRecommendation(pool, userId) {
  const [recent] = await pool.query(
    "SELECT id FROM recommendations WHERE user_id = ? AND created_at > (NOW() - INTERVAL ? SECOND) LIMIT 1",
    [userId, COOLDOWN_SECONDS]
  );
  if (recent.length > 0) return { skipped: "cooldown" };

  const [results] = await pool.query(
    `SELECT l.title, COUNT(*) AS attempts, ROUND(AVG(r.score / r.total * 100)) AS avg_percent
     FROM quiz_results r JOIN lessons l ON l.id = r.lesson_id
     WHERE r.user_id = ?
     GROUP BY l.id, l.title
     ORDER BY MAX(r.taken_at) DESC
     LIMIT 8`,
    [userId]
  );
  if (results.length === 0) return { skipped: "no_results" };

  const [progressRows] = await pool.query(
    `SELECT (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ?) AS done,
            (SELECT COUNT(*) FROM lessons) AS total`,
    [userId]
  );
  const progress = progressRows[0];

  const quizLines = results
    .map((r) => `- ${r.title}: ${r.avg_percent}% average over ${r.attempts} attempt(s)`)
    .join("\n");

  const systemPrompt =
    "You are a friendly study coach for a beginner programming course. " +
    "Write 2 to 3 short sentences of personal advice. Name the weakest lesson if there is one, " +
    "suggest one concrete next step, and be encouraging. Plain text only, no markdown, under 60 words.";

  const userPrompt =
    `Lessons completed: ${progress.done} of ${progress.total}.\n` +
    `Recent quiz results:\n${quizLines}`;

  try {
    const content = await askAI(systemPrompt, userPrompt);
    await pool.query("INSERT INTO recommendations (user_id, content) VALUES (?, ?)", [userId, content]);
    await logRun(pool, "success", `Tip generated for user ${userId}`);
    return { content };
  } catch (err) {
    await logRun(pool, "failed", err.message);
    throw err;
  }
}

function registerRecommendationRoutes(app, pool, requireAuth) {
  app.get("/api/recommendation", requireAuth, async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT content, created_at FROM recommendations WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        [req.userId]
      );
      res.json(rows[0] || null);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.post("/api/recommendation/refresh", requireAuth, async (req, res) => {
    try {
      const out = await generateRecommendation(pool, req.userId);
      if (out.skipped === "cooldown") {
        return res.status(429).json({ error: "Please wait a few seconds before asking again." });
      }
      if (out.skipped === "no_results") {
        return res.status(400).json({ error: "Take a quiz first so there are scores to work with." });
      }
      res.json({ content: out.content });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "The AI could not make a tip right now. Try again soon." });
    }
  });
}

module.exports = { generateRecommendation, registerRecommendationRoutes };