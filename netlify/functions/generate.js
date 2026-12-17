exports.handler = async function (event) {
  var apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: "API Key not set in Netlify yet." }) };
  }

  try {
    var body = JSON.parse(event.body);
    var total = body.weeks * body.lessons;
    var prompt =
      "Create an official Kenyan K.I.C.D CBC Scheme of Work in strict JSON array format.\n" +
      "Grade: " + body.grade + ", Subject: " + body.subject + ", Term: " + body.term +
      ", Weeks: " + body.weeks + ", Lessons/week: " + body.lessons + " (Total rows: " + total + ").\n" +
      (body.custom ? "Topics: " + body.custom + "\n" : "Use authentic KICD Strands and Sub-strands for this grade and term.\n") +
      "For 'slo' (Lesson Learning Outcomes), start with 'By the end of the lesson, the learner should be able to:' followed by strictly 3 numbered outcomes: 1. Knowledge-based outcome, 2. Skill-based outcome, 3. Attitude-based outcome.\n" +
"For 'experiences' (Learning Experiences), provide strictly 4 numbered learner activities directly linked to the knowledge-based and skill-based outcomes ONLY (do NOT include any activity for the attitude-based outcome).\n" +
      "Return ONLY a JSON array where each object has keys: wk, lsn, strand, sub_strand, slo, kiq, experiences, resources, assessment.";

  var host = "generativelanguage" + ".googleapis.com";
var models = ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite"];
var data;
for (var i = 0; i < models.length; i++) {
  var url = "https://" + host + "/v1beta/models/" + models[i] + ":generateContent?key=" + apiKey;

    data = await response.json();
  if (response.ok) break;
  if ((response.status === 503 || response.status === 429) && i < models.length - 1) { await new Promise(function(r) { setTimeout(r, 1500); }); continue; }
  break;
}
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" }
      })
    });

    var result = await response.json();
    if (!response.ok) {
      return { statusCode: 500, body: JSON.stringify({ error: result.error.message }) };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: result.candidates[0].content.parts[0].text
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
