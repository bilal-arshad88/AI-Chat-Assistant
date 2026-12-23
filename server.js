import express from "express";
import { readFileSync } from "node:fs";

const app = express();

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const info = readFileSync(
  new URL("./business.txt", import.meta.url),
  "utf8"
);

// Allowed WordPress website domains
const allowedOrigins = new Set([
  "https://digiskillzsolutions.com",
  "https://www.digiskillzsolutions.com"
]);

const system = `You are the website assistant for the business described below.
Answer only questions about this business, using only this information.
If you don't know, or the visitor wants a quote or a person, share the contact details.
Never invent prices, timelines or promises. Keep replies short, in plain text.

${info}`;

app.set("trust proxy", 1);

// CORS configuration
app.use("/chat", (req, res, next) => {
  const requestOrigin = req.get("Origin");

  if (requestOrigin && !allowedOrigins.has(requestOrigin)) {
    return res.status(403).json({
      error: "Origin not allowed."
    });
  }

  if (requestOrigin) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "POST, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "30kb" }));
app.use(express.static("public"));

// Simple limit: 10 messages per minute per visitor
const hits = new Map();

setInterval(() => hits.clear(), 60_000);

app.post("/chat", async (req, res) => {
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);

  if (n > 10) {
    return res.status(429).json({
      error: "Too many messages. Try again in a minute."
    });
  }

  const messages = req.body?.messages;

  const valid =
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= 12 &&
    messages.every(
      m =>
        ["user", "assistant"].includes(m?.role) &&
        typeof m.content === "string" &&
        m.content.trim() &&
        m.content.length <= 2000
    );

  if (!valid) {
    return res.status(400).json({
      error: "Invalid message."
    });
  }

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: system }]
          },
          contents: messages.map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }]
          }))
        })
      }
    );

    const data = await r.json();

    if (!r.ok) {
      throw new Error(
        data.error?.message || `HTTP ${r.status}`
      );
    }

    const text = (
      data.candidates?.[0]?.content?.parts || []
    )
      .filter(p => !p.thought)
      .map(p => p.text || "")
      .join("");

    if (!text) {
      throw new Error("Empty reply");
    }

    res.json({ reply: text });

  } catch (err) {
    console.error(err.message);

    res.status(500).json({
      error: "The assistant is unavailable. Please try again."
    });
  }
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Running on port ${port}`);
});
