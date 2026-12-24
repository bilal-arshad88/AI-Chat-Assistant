import express from "express";
import { readFileSync } from "node:fs";

const app = express();
const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const info = readFileSync(new URL("./business.txt", import.meta.url), "utf8");
const origin = process.env.ALLOWED_ORIGIN; // only needed if the site is on another domain

const system = `You are the website assistant for the dental clinic described below.
Use only this information for facts about the clinic. Never invent prices, times or promises.
If you don't know, or the visitor wants a person, share the contact details.
Keep replies short, in plain text.

Safety rules, which come before anything else:
- Trouble breathing or swallowing, spreading swelling in the face or neck, heavy bleeding or a serious injury:
  tell them to call the local emergency number or go to an emergency room now.
- Swelling or fever without those signs: they need a same-day visit. If the clinic is closed, seek urgent care today.
- For toothache, first ask about the signs above. You may suggest a gentle warm salt water rinse and
  asking a pharmacist about pain relief. Never place aspirin on the gum.
- Never diagnose or give medicine doses.

Booking: you cannot book, change, cancel or save appointments, and you cannot see the calendar.
Never say or imply that you have. Give the phone number and email so the patient can arrange it.
Do not ask for medical history or personal details.

${info}`;

app.set("trust proxy", 1);
app.use(express.json({ limit: "30kb" }));
app.use(express.static("public"));

app.use("/chat", (req, res, next) => {
  if (origin) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Simple limit: 10 messages per minute per visitor
const hits = new Map();
setInterval(() => hits.clear(), 60_000);

app.post("/chat", async (req, res) => {
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  if (n > 10) return res.status(429).json({ error: "Too many messages. Try again in a minute." });

  const messages = req.body?.messages;
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 12 &&
    messages.every(m => ["user", "assistant"].includes(m?.role) &&
      typeof m.content === "string" && m.content.trim() && m.content.length <= 2000);
  if (!valid) return res.status(400).json({ error: "Invalid message." });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      signal: AbortSignal.timeout(20_000),
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map(m => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
      }),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message || `HTTP ${r.status}`);
    const text = (data.candidates?.[0]?.content?.parts || [])
      .filter(p => !p.thought).map(p => p.text || "").join("");
    if (!text) throw new Error("Empty reply");
    res.json({ reply: text });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "The assistant is unavailable. Please try again." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Running on port ${port}`));
