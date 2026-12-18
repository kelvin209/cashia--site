exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: "Missing GEMINI_API_KEY" }) };

    const { grade, subject, term, weeks, lessons, custom } = JSON.parse(event.body || "{}");
    const scope = custom ? `Focus on: ${custom}` : `Official KICD CBC syllabus for ${grade} ${subject} ${term}`;
    const prompt = `Generate a Kenyan KICD CBC Scheme of Work for ${grade}, ${subject}, ${term}, ${weeks || 8} weeks, ${lessons || 4} lessons/week. ${scope}. Return ONLY a JSON array of objects with exact keys: "wk", "lsn", "strand", "sub_strand", "slo", "experiences", "kiq", "resources", "assessment".`;

    const base = "https://" + ["generativelanguage", "googleapis", "com"].join(".") + "/v1beta/";
    const keyParam = "?key=" + encodeURIComponent(apiKey);
    const models = ["models/gemini-3.5-flash-lite", "models/gemini-3.5-flash"];

    let lastErr = "API Error";
    for (const m of models) {
      const res = await fetch(base + m + ":generateContent" + keyParam, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, responseMimeType: "application/json" }
        })
      });
      const data = await res.json();
      if (res.ok) {
        const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]").replace(/^```json\s*|```\s*$/gi, "").trim();
        return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: text };
      }
      lastErr = data?.error?.message || lastErr;
    }

    return { statusCode: 400, body: JSON.stringify({ error: lastErr }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
