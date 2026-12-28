"use strict";
const tasks = {
  explain: "Explain the file.",
  review:
    "Review for bugs, security and performance. Label each finding High, Medium or Low.",
  debug: "Diagnose the error and suggest a fix.",
  plan: "Break the request into an implementation plan.",
  edit: "Return ONLY the complete updated file, with no commentary or code fences.",
};
export async function ask(task, prompt, path, code, context = "") {
  const { AI_BASE_URL, AI_MODEL, AI_API_KEY } = process.env;
  if (!AI_BASE_URL || !AI_MODEL)
    throw Object.assign(
      new Error(
        "AI is not configured. Set AI_BASE_URL and AI_MODEL on the server.",
      ),
      { status: 503 },
    );
  const res = await fetch(
    `${AI_BASE_URL.replace(/\/$/, "")}/chat/completions`,
    {
      method: "POST",
      signal: AbortSignal.timeout(12e4),
      headers: {
        "Content-Type": "application/json",
        ...(AI_API_KEY && { Authorization: `Bearer ${AI_API_KEY}` }),
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          {
            role: "system",
            content: `You are a software engineering assistant. ${tasks[task]}`,
          },
          {
            role: "user",
            content: `${prompt}

Open file: ${path}
${code}

Other project files (reference only):
${context}`,
          },
        ],
      }),
    },
  );
  if (!res.ok)
    throw Object.assign(
      new Error(
        `AI provider returned ${res.status}. Check the key, model and URL.`,
      ),
      { status: 502 },
    );
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text)
    throw Object.assign(new Error("AI provider returned an empty reply."), {
      status: 502,
    });
  return task === "edit"
    ? text.replace(/^\s*```[\w-]*\n/, "").replace(/\n```\s*$/, "")
    : text;
}