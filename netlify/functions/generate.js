exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: "Missing GEMINI_API_KEY" }) };

    const { grade, subject, term, weeks, lessons, custom } = JSON.parse(event.body || "{}");
    const w = Math.min(Number(weeks) || 8, 14);
    const l = Math.min(Number(lessons) || 4, 8);
    const scope = custom ? `Topics: ${custom}` : `Official KICD CBC syllabus for ${grade} ${subject} ${term}`;
    const prompt = `Create a concise Kenyan KICD CBC Scheme of Work for ${grade} ${subject}, ${term}, ${w} weeks, ${l} lessons/week (${scope}). Output 1 compact row per lesson (max 36 rows total; combine paired lessons like "1-2" if >36). Keep every field brief (under 12 words). Return ONLY a JSON array with keys: "wk","lsn","strand","sub_strand","slo","experiences","kiq","resources","assessment".`;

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
    try { data = JSON.parse(raw); } catch { return { statusCode: 502, body: JSON.stringify({ error: "Server busy. Try fewer weeks (e.g. 8)." }) }; }
    if (!res.ok) return { statusCode: res.status, body: JSON.stringify({ error: data?.error?.message || "API Error" }) };

    const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]").replace(/^```json\s*|```\s*$/gi, "").trim();
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: text };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
