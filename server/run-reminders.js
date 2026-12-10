require("dotenv").config();
const mysql = require("mysql2/promise");
const { runReminderJob } = require("./reminders");

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: true,
  });

  const result = await runReminderJob(pool);
  console.log(`Reminders sent: ${result.sent}`);
  result.previews.forEach((url) => console.log("Preview:", url));
  await pool.end();
}

main().catch((err) => {
  console.error("Reminder test failed:", err.message);
  process.exit(1);
});