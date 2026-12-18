exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: "Missing GEMINI_API_KEY" }) };

    const { grade, subject, term, weeks, lessons, custom } = JSON.parse(event.body || "{}");
    const scope = custom ? `Focus on: ${custom}` : `Official KICD CBC syllabus for ${grade} ${subject} ${term}`;
    const prompt = `Generate a Kenyan KICD CBC Scheme of Work for ${grade}, ${subject}, ${term}, ${weeks || 8} weeks, ${lessons || 4} lessons/week. ${scope}. Return ONLY a JSON array of objects with exact keys: "wk", "lsn", "strand", "sub_strand", "slo", "experiences", "kiq", "resources", "assessment".`;

    const domain = ["generativelanguage", "googleapis", "com"].join(".");
    const url = "https://" + domain + "/v1beta/models/gemini-2.5-flash-lite:generateContent?key=" + encodeURIComponent(apiKey);

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: "application/json" }
      })
    });

    const data = await res.json();
    if (!res.ok) return { statusCode: res.status, body: JSON.stringify({ error: data?.error?.message || "API Error" }) };

    const text = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]").replace(/^```json\s*|```\s*$/gi, "").trim();
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: text };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
