const { askAI } = require("./ai");

const MIN_SECONDS_BETWEEN_RUNS = 20;
let lastRunAt = 0;

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function extractJson(text) {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI did not return JSON");
  return JSON.parse(cleaned.slice(start, end + 1));
}

// Checks the AI output. Returns { valid: [...], problems: [...] }
function validateLessons(raw, takenTitles) {
  const valid = [];
  const problems = [];
  const lessons = Array.isArray(raw && raw.lessons) ? raw.lessons : [];
  if (lessons.length === 0) {
    return { valid, problems: ["The AI returned no lessons"] };
  }

  const seen = new Set(takenTitles.map((t) => t.toLowerCase()));

  lessons.forEach((lesson, index) => {
    const label = `Lesson ${index + 1}`;
    const title = String(lesson.title || "").trim();
    const description = String(lesson.description || "").trim();
    const content = String(lesson.content || "").trim();
    const questions = Array.isArray(lesson.questions) ? lesson.questions : [];

    if (title.length < 3 || title.length > 150) {
      return problems.push(`${label}: title missing or too long`);
    }
    if (seen.has(title.toLowerCase())) {
      return problems.push(`${label}: the title "${title}" already exists`);
    }
    if (description.length < 1 || description.length > 255) {
      return problems.push(`${label}: description missing or too long`);
    }
    const words = wordCount(content);
    if (words < 60 || words > 400) {
      return problems.push(`${label}: content has ${words} words (needs 60 to 400)`);
    }
    if (questions.length < 3 || questions.length > 6) {
      return problems.push(`${label}: needs 3 to 6 questions, got ${questions.length}`);
    }

    const cleanQuestions = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i] || {};
      const text = String(q.question || "").trim();
      const options = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()) : [];
      const correct = String(q.correct || "").trim().toUpperCase();

      if (text.length < 5 || text.length > 255) {
        return problems.push(`${label}, question ${i + 1}: text missing or too long`);
      }
      if (options.length !== 4 || options.some((o) => o.length < 1 || o.length > 150)) {
        return problems.push(`${label}, question ${i + 1}: needs exactly 4 options of up to 150 characters`);
      }
      if (new Set(options.map((o) => o.toLowerCase())).size !== 4) {
        return problems.push(`${label}, question ${i + 1}: two options are identical`);
      }
      if (!["A", "B", "C", "D"].includes(correct)) {
        return problems.push(`${label}, question ${i + 1}: correct answer must be A, B, C or D`);
      }
      cleanQuestions.push({ question: text, options, correct });
    }

    seen.add(title.toLowerCase());
    valid.push({ title, description, content, questions: cleanQuestions });
  });

  return { valid, problems };
}

function readPayload(value) {
  return typeof value === "string" ? JSON.parse(value) : value;
}

async function logRun(pool, status, message) {
  try {
    await pool.query(
      "INSERT INTO automation_logs (job, status, message) VALUES (?, ?, ?)",
      ["content_generation", status, String(message).slice(0, 250)]
    );
  } catch (err) {
    console.error("Could not write automation log:", err.message);
  }
}

function registerAdminRoutes(app, pool, requireAuth) {
  async function requireAdmin(req, res, next) {
    try {
      const [rows] = await pool.query("SELECT role FROM users WHERE id = ?", [req.userId]);
      if (!rows[0] || rows[0].role !== "admin") {
        return res.status(403).json({ error: "Admins only" });
      }
      next();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  }

  const guard = [requireAuth, requireAdmin];

  app.get("/api/admin/topics", guard, async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT t.id, t.title, s.name AS subject
         FROM topics t JOIN subjects s ON s.id = t.subject_id
         ORDER BY s.id, t.sort_order, t.id`
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.post("/api/admin/generate", guard, async (req, res) => {
    try {
      const topicId = Number(req.body.topicId);
      const count = Math.min(2, Math.max(1, Number(req.body.count) || 1));
      const focus = String(req.body.focus || "").trim().slice(0, 200);

      const waitMs = MIN_SECONDS_BETWEEN_RUNS * 1000 - (Date.now() - lastRunAt);
      if (waitMs > 0) {
        return res.status(429).json({
          error: `Please wait ${Math.ceil(waitMs / 1000)} seconds before generating again.`,
        });
      }

      const [topics] = await pool.query(
        `SELECT t.id, t.title, t.description, s.name AS subject
         FROM topics t JOIN subjects s ON s.id = t.subject_id WHERE t.id = ?`,
        [topicId]
      );
      if (topics.length === 0) return res.status(404).json({ error: "Topic not found" });
      const topic = topics[0];

      const [existing] = await pool.query("SELECT title FROM lessons WHERE topic_id = ?", [topicId]);
      const [allTitles] = await pool.query(
        "SELECT title FROM lessons UNION SELECT title FROM content_drafts WHERE status = 'pending'"
      );
      const topicTitles = existing.map((r) => r.title);
      const takenTitles = allTitles.map((r) => r.title);

      lastRunAt = Date.now();

      const systemPrompt =
        "You write beginner-friendly course content as strict JSON. " +
        "Reply with one JSON object only: no markdown, no code fences, no commentary.";

      const userPrompt =
        `Write ${count} new lesson(s) for a learning platform.\n` +
        `Subject: ${topic.subject}\n` +
        `Topic: ${topic.title}${topic.description ? " (" + topic.description + ")" : ""}\n` +
        `Audience: first-year college students with no prior experience.\n` +
        (focus ? `Focus: ${focus}\n` : "") +
        (topicTitles.length ? `Lessons that already exist in this topic (do not repeat): ${topicTitles.join("; ")}\n` : "") +
        `\nReturn JSON in exactly this shape:\n` +
        `{"lessons":[{"title":"...","description":"...","content":"...","questions":[{"question":"...","options":["...","...","...","..."],"correct":"A"}]}]}\n\n` +
        `Rules:\n` +
        `- Every title must start with "${topic.subject}: " and be unique.\n` +
        `- description: one sentence under 120 characters.\n` +
        `- content: plain text only, 120 to 200 words, no markdown, no bullet symbols. Explain the idea simply, include one small example in plain words, and end with a one-sentence takeaway.\n` +
        `- Each lesson has exactly 4 multiple-choice questions, each with exactly 4 different options of under 120 characters.\n` +
        `- "correct" is the letter A, B, C or D of the right option. Exactly one option is clearly right. Spread the correct letters across A, B, C and D. Never use "all of the above".\n` +
        `- Questions must be answerable from the lesson content.`;

      let raw;
      try {
        const text = await askAI(systemPrompt, userPrompt, { json: true, maxTokens: 4000, temperature: 0.6 });
        raw = extractJson(text);
      } catch (err) {
        await logRun(pool, "failed", `${topic.subject} / ${topic.title}: ${err.message}`);
        return res.status(502).json({ error: "The AI could not produce usable content. Try again." });
      }

      const { valid, problems } = validateLessons(raw, takenTitles);

      for (const lesson of valid) {
        await pool.query(
          "INSERT INTO content_drafts (topic_id, title, payload) VALUES (?, ?, ?)",
          [topicId, lesson.title, JSON.stringify(lesson)]
        );
      }

      await logRun(
        pool,
        valid.length > 0 ? "success" : "failed",
        `${topic.subject} / ${topic.title}: ${valid.length} draft(s), ${problems.length} rejected`
      );

      res.json({ created: valid.length, problems });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.get("/api/admin/drafts", guard, async (req, res) => {
    try {
      const [rows] = await pool.query(
        `SELECT d.id, d.title, d.payload, d.created_at, t.title AS topic, s.name AS subject
         FROM content_drafts d
         JOIN topics t ON t.id = d.topic_id
         JOIN subjects s ON s.id = t.subject_id
         WHERE d.status = 'pending'
         ORDER BY d.id DESC`
      );
      res.json(rows.map((r) => ({ ...r, payload: readPayload(r.payload) })));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.post("/api/admin/drafts/:id/approve", guard, async (req, res) => {
    const connection = await pool.getConnection();
    try {
      const [drafts] = await connection.query(
        "SELECT id, topic_id, payload FROM content_drafts WHERE id = ? AND status = 'pending'",
        [req.params.id]
      );
      if (drafts.length === 0) {
        return res.status(404).json({ error: "Draft not found or already reviewed" });
      }
      const draft = drafts[0];
      const lesson = readPayload(draft.payload);

      await connection.beginTransaction();

      const [order] = await connection.query(
        "SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM lessons WHERE topic_id = ?",
        [draft.topic_id]
      );

      const [inserted] = await connection.query(
        "INSERT INTO lessons (topic_id, title, description, content, sort_order) VALUES (?, ?, ?, ?, ?)",
        [draft.topic_id, lesson.title, lesson.description, lesson.content, order[0].next]
      );

      for (const q of lesson.questions) {
        await connection.query(
          `INSERT IGNORE INTO quiz_questions
             (lesson_id, question, option_a, option_b, option_c, option_d, correct_option)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [inserted.insertId, q.question, q.options[0], q.options[1], q.options[2], q.options[3], q.correct]
        );
      }

      await connection.query(
        "UPDATE content_drafts SET status = 'approved', reviewed_at = NOW() WHERE id = ?",
        [draft.id]
      );

      await connection.commit();
      res.json({ ok: true, lessonId: inserted.insertId });
    } catch (err) {
      await connection.rollback().catch(() => {});
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ error: "A lesson with this title already exists. Reject this draft." });
      }
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    } finally {
      connection.release();
    }
  });

  app.post("/api/admin/drafts/:id/reject", guard, async (req, res) => {
    try {
      const [result] = await pool.query(
        "UPDATE content_drafts SET status = 'rejected', reviewed_at = NOW() WHERE id = ? AND status = 'pending'",
        [req.params.id]
      );
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Draft not found or already reviewed" });
      }
      res.json({ ok: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });

  app.get("/api/admin/logs", guard, async (req, res) => {
    try {
      const [rows] = await pool.query(
        "SELECT id, job, status, message, created_at FROM automation_logs ORDER BY id DESC LIMIT 15"
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Something went wrong" });
    }
  });
}

module.exports = registerAdminRoutes;
module.exports.validateLessons = validateLessons;
module.exports.extractJson = extractJson;