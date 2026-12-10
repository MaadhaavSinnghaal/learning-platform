const nodemailer = require("nodemailer");
const cron = require("node-cron");

const INACTIVE_DAYS = Number(process.env.REMINDER_INACTIVE_DAYS ?? 3);
const COOLDOWN_DAYS = 3;

let transporterPromise = null;

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (process.env.SMTP_HOST) {
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
      }
      // No SMTP settings: use a free fake inbox for testing
      const account = await nodemailer.createTestAccount();
      return nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: { user: account.user, pass: account.pass },
      });
    })().catch((err) => {
      transporterPromise = null;
      throw err;
    });
  }
  return transporterPromise;
}

async function logRun(pool, status, message) {
  try {
    await pool.query(
      "INSERT INTO automation_logs (job, status, message) VALUES (?, ?, ?)",
      ["reminder", status, String(message).slice(0, 250)]
    );
  } catch (err) {
    console.error("Could not write automation log:", err.message);
  }
}

async function runReminderJob(pool) {
  const [students] = await pool.query(
    `SELECT u.id, u.full_name, u.email,
       (SELECT content FROM recommendations WHERE user_id = u.id ORDER BY id DESC LIMIT 1) AS tip
     FROM users u
     WHERE GREATEST(
         u.created_at,
         COALESCE((SELECT MAX(taken_at) FROM quiz_results WHERE user_id = u.id), u.created_at),
         COALESCE((SELECT MAX(completed_at) FROM lesson_progress WHERE user_id = u.id), u.created_at)
       ) <= (NOW() - INTERVAL ? DAY)
       AND (u.last_reminder_at IS NULL OR u.last_reminder_at <= (NOW() - INTERVAL ? DAY))
       AND (SELECT COUNT(*) FROM lesson_progress WHERE user_id = u.id) < (SELECT COUNT(*) FROM lessons)`,
    [INACTIVE_DAYS, COOLDOWN_DAYS]
  );

  if (students.length === 0) {
    await logRun(pool, "success", "No students needed a reminder");
    return { sent: 0, previews: [] };
  }

  let transporter;
  try {
    transporter = await getTransporter();
  } catch (err) {
    await logRun(pool, "failed", `Email setup failed: ${err.message}`);
    throw err;
  }

  let sent = 0;
  const previews = [];

  for (const student of students) {
    try {
      const firstName = student.full_name.split(" ")[0];
      const body =
        `Hi ${firstName},\n\n` +
        `We have not seen you on the learning platform for a few days. ` +
        `A short study session today keeps your progress moving.\n\n` +
        (student.tip ? `Your latest study tip: ${student.tip}\n\n` : "") +
        `Log in and pick up your next lesson.\n`;

      const info = await transporter.sendMail({
        from: '"Learning Platform" <no-reply@learning-platform.local>',
        to: student.email,
        subject: "Time for a quick revision session",
        text: body,
      });

      await pool.query("UPDATE users SET last_reminder_at = NOW() WHERE id = ?", [student.id]);
      sent++;

      const preview = nodemailer.getTestMessageUrl(info);
      if (preview) previews.push(preview);
    } catch (err) {
      await logRun(pool, "failed", `User ${student.id}: ${err.message}`);
    }
  }

  await logRun(pool, "success", `Sent ${sent} reminder(s)`);
  return { sent, previews };
}

function startReminderScheduler(pool) {
  // Every day at 9:00 AM, India time. Change the timezone if you like.
  cron.schedule(
    "0 9 * * *",
    () => {
      runReminderJob(pool).catch((err) => console.error("Reminder job failed:", err.message));
    },
    { timezone: "Asia/Kolkata" }
  );
  console.log("Reminder scheduler active (daily at 9:00 AM IST)");
}

module.exports = { runReminderJob, startReminderScheduler };