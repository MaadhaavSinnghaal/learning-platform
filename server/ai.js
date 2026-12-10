const Groq = require("groq-sdk");

async function askAI(systemPrompt, userPrompt, options = {}) {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const request = {
    model: process.env.GROQ_MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: options.temperature ?? 0.7,
    max_completion_tokens: options.maxTokens ?? 1024,
  };

  if (options.json) {
    request.response_format = { type: "json_object" };
  }

  const completion = await groq.chat.completions.create(request);

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) throw new Error("AI returned an empty answer");
  return text;
}

module.exports = { askAI };