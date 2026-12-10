require("dotenv").config();
const Groq = require("groq-sdk");

async function main() {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const completion = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL,
    messages: [
      { role: "user", content: "In one sentence, explain what a loop is in programming." },
    ],
  });

  console.log(completion.choices[0].message.content);
}

main().catch((err) => {
  console.error("Groq error:", err.message);
});