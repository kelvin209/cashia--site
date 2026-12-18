exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: "Missing GEMINI_API_KEY" }) };

    const { grade, subject, term, weeks, lessons, custom } = JSON.parse(event.body || "{}");
    const w = Math.min(Number(weeks) || 8, 14);
    const l = Math.min(Number(lessons) || 4, 8);
    const scope = custom ? `Topics: ${custom}` : `Official KICD CBC syllabus for ${grade} ${subject} ${term}`;

    const prompt = `Create a Kenyan KICD CBC Scheme of Work for ${grade} ${subject}, ${term}, ${w} weeks, ${l} lessons/week (${scope}). Output 1 row per lesson (max 30 rows; group paired lessons like "1-2" if >30 so it stays fast). Strict rules for every row:
1. "slo": Start with "By the end of the lesson, the learner should be able to:" followed by a numbered list (1., 2., 3.) of EXACTLY 3 concise outcomes: 1. Knowledge-based, 2. Skill-based, 3. Attitude/value-based.
2. "experiences": Numbered list (1., 2., 3., 4.) of EXACTLY 4 concise learner activities linked ONLY to outcomes 1 (Knowledge) and 2 (Skill), NOT attitude.
Return ONLY a JSON array with exact keys: "wk","lsn","strand","sub_strand","slo","experiences","kiq","resources","assessment".`;

    const url = "https://" + ["generativelanguage", "googleapis", "com"].join(".") + "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + encodeURIComponent(apiKey);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" }
      })
    });

    const raw = await res.text();
    let data;
    try { data = JSON.parse(raw); } catch { return { statusCode: 502, body: JSON.stringify({ error: "Timeout. Try fewer weeks (e.g. 8)." }) }; }
    if (!res.ok) return { statusCode: res.status, body: JSON.stringify({ error: data?.error?.message || "API Error" }) };

    const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]").replace(/^```json\s*|```\s*$/gi, "").trim();
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: text };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
