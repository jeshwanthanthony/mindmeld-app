import express from "express";
import cors from "cors";
import { OpenAI } from "openai";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.get("/", (req, res) => {
  res.send("MindMeld API is running.");
});

app.post("/ask", async (req, res) => {
  try {
    const { question, history } = req.body;

    const messages = [
      { role: "system", content: "You are a supportive AI." },
      ...history,
      { role: "user", content: question }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      max_tokens: 150
    });

    res.json({ 
      reply: response.choices[0].message.content.trim(),
      history: [...history, { role: "user", content: question }]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "Server error." });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
