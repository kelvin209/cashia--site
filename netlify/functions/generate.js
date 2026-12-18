exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "Missing GEMINI_API_KEY in Netlify environment variables." }),
      };
    }

    const { grade, subject, term, weeks, lessons, custom } = JSON.parse(event.body || "{}");

    const totalWeeks = Number(weeks) || 8;
    const lessonsPerWeek = Number(lessons) || 4;
    const customTopicText = custom
      ? `Focus specifically on these KICD topics/sub-strands: ${custom}.`
      : `Cover the official Kenya KICD CBC syllabus strands and sub-strands for ${grade} ${subject} in ${term}.`;

    const prompt = `You are an expert Kenyan KICD CBC curriculum developer.
Generate a complete, official Kenyan KICD CBC Scheme of Work for:
- Grade: ${grade}
- Subject / Learning Area: ${subject}
- Term: ${term}
- Duration: ${totalWeeks} weeks, ${lessonsPerWeek} lessons per week
- Syllabus Scope: ${customTopicText}

Generate rows covering Week 1 to Week ${totalWeeks} (with lessons numbered 1 to ${lessonsPerWeek} per week, or summarized clearly per lesson).
Return ONLY a valid JSON array of objects. Each object must contain these exact keys:
- "wk": Week number (e.g., "1")
- "lsn": Lesson number (e.g., "1")
- "strand": KICD Strand
- "sub_strand": KICD Sub-strand
- "slo": Specific Learning Outcomes (starting with "By the end of the lesson, the learner should be able to...")
- "experiences": Learning Experiences (learner-centered CBC activities)
- "kiq": Key Inquiry Question(s)
- "resources": Learning Resources (KICD approved textbooks, charts, digital devices, realia)
- "assessment": Assessment Methods (oral questions, observation, written exercise, rubric)`;

    const url = `https://googleapis.com{encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const apiErr = data?.error?.message || "Gemini API request failed.";
      return {
        statusCode: response.status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: apiErr }),
      };
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const cleanedJson = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    const rows = JSON.parse(cleanedJson);

    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        statusCode: 500,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: "AI returned an empty scheme. Please try again." }),
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(rows),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Server error generating scheme." }),
    };
  }
};
