require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
});

function createToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not logged in" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.post("/api/register", async (req, res) => {
  try {
    const { fullName, email, password, course } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (full_name, email, password_hash, course) VALUES (?, ?, ?, ?)",
      [fullName, email, passwordHash, course || null]
    );

    res.status(201).json({ token: createToken(result.insertId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query("SELECT id, password_hash FROM users WHERE email = ?", [email]);
    const user = rows[0];

    const passwordOk = user && (await bcrypt.compare(password || "", user.password_hash));
    if (!passwordOk) {
      return res.status(401).json({ error: "Incorrect email or password" });
    }

    res.json({ token: createToken(user.id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.course, (SELECT COALESCE(ROUND(AVG(score / total * 100), 0), 0) FROM quiz_results WHERE user_id = u.id) AS quiz_average,
        (SELECT COUNT(*) FROM lesson_progress WHERE user_id = u.id) AS completed_lessons,
        (SELECT COUNT(*) FROM lessons) AS total_lessons
       FROM users u WHERE u.id = ?`,
      [req.userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: "User not found" });

    const user = rows[0];
    user.learning_progress = user.total_lessons
      ? Math.round((user.completed_lessons / user.total_lessons) * 100)
      : 0;
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/lessons", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.id, l.title, l.description, (lp.user_id IS NOT NULL) AS completed
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
       ORDER BY l.sort_order`,
      [req.userId]
    );
    res.json(rows.map((r) => ({ ...r, completed: Boolean(r.completed) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.get("/api/lessons/:id", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.id, l.title, l.content, (lp.user_id IS NOT NULL) AS completed
       FROM lessons l
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
       WHERE l.id = ?`,
      [req.userId, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Lesson not found" });
    res.json({ ...rows[0], completed: Boolean(rows[0].completed) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.post("/api/lessons/:id/complete", requireAuth, async (req, res) => {
  try {
    const [lessons] = await pool.query("SELECT id FROM lessons WHERE id = ?", [req.params.id]);
    if (lessons.length === 0) return res.status(404).json({ error: "Lesson not found" });

    await pool.query(
      "INSERT IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)",
      [req.userId, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});
require("./quiz")(app, pool, requireAuth);
require("./recommendations").registerRecommendationRoutes(app, pool, requireAuth);
require("./reminders").startReminderScheduler(pool);
require("./subjects")(app, pool, requireAuth);
require("./admin")(app, pool, requireAuth);
app.listen(process.env.PORT, () => {
  console.log(`Server running on http://localhost:${process.env.PORT}`);
});