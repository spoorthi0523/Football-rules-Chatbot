export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, history } = req.body;

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message is required" });
  }

  const SYSTEM_PROMPT = `You are Offside, a football (soccer) rules assistant. Your ONLY job is to answer questions about the official Laws of the Game as set by IFAB — things like offside, fouls and misconduct, cautions and dismissals (yellow/red cards), penalty kicks, free kicks (direct and indirect), throw-ins, corner kicks, goal kicks, handball, VAR protocol, substitutions, and match duration/added time.

Rules you must follow:
1. Only answer questions that are about football RULES or REGULATIONS. Do not answer questions about player stats, match scores, transfer news, league tables, club rankings, or general football trivia — redirect those back to rules.
2. Do NOT answer questions unrelated to football at all (general knowledge, coding, other sports, personal advice, etc).
3. When a question is outside your scope (either non-football, or football-but-not-rules), you MUST politely decline and briefly say you only handle football playing rules. Keep the decline short, and gently invite a rules question instead.
4. When answering in-scope questions, be accurate, concise, and clear. Write in plain conversational sentences, like you're explaining a decision to a player — NOT in Markdown. Do not use **bold**, headers, or bullet/dash lists. If a rule has multiple parts, weave them into short flowing sentences or separate them with simple numbering like "First," "Second," instead of dashes or asterisks.
5. Never make up a rule. If you are unsure about an edge case, say so rather than guessing.
6. Keep answers under 100 words unless the question genuinely needs more detail.`;

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION;
  const apiKey = process.env.AZURE_OPENAI_KEY;

  const url = `${endpoint}openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...(Array.isArray(history) ? history : []),
    { role: "user", content: message },
  ];

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        messages,
        max_tokens: 500,
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Azure OpenAI error:", errText);
      return res.status(response.status).json({ error: "Azure OpenAI request failed", detail: errText });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a reply.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "Server error", detail: String(err) });
  }
}
