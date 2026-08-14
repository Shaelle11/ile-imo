import express from "express"
import { GoogleGenAI } from "@google/genai"
import { requireAuth } from "../lib/requireAuth.js"
import { retrieveChunks } from "../lib/retrieve.js"
import { buildLink } from "../lib/buildLink.js"

const router = express.Router()

const SYSTEM_PROMPT = `You are a study assistant answering questions about the user's own class materials.

Rules:
- Answer only from the excerpts provided. If they don't contain the answer, say so plainly.
- Write conversationally, like explaining to a classmate. Be concise and warm, not textbook-formal.
- Refer to sources by their number, like [1] or [2], placed inline where the point is made.
- Never invent file names, line numbers, or links.`

router.post("/", requireAuth, async (req, res) => {
  const { question } = req.body
  if (!question?.trim()) return res.status(400).json({ error: "Question is required" })

  try {
    const chunks = await retrieveChunks(question, req.user.id, 5)

    if (chunks.length === 0) {
      return res.json({
        answer: "I couldn't find anything in your indexed material about that. Try connecting more sources, or rephrasing the question.",
        citations: [],
      })
    }

    const context = chunks
      .map((c, i) => `[${i + 1}] From ${c.source_title}, ${c.locator?.file_path || "unknown file"}:\n${c.content}`)
      .join("\n\n---\n\n")

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `${SYSTEM_PROMPT}\n\nExcerpts:\n\n${context}\n\nQuestion: ${question}`,
    })

    const answer = result.text ?? result.candidates?.[0]?.content?.parts?.[0]?.text ?? ""

    const citations = chunks.map((c, i) => ({
      index: i + 1,
      label: c.locator?.file_path || c.source_title,
      detail: c.locator?.start_line ? `L${c.locator.start_line}–L${c.locator.end_line}` : c.source_title,
      href: buildLink(c.source_url, c.locator),
      similarity: Number(c.similarity?.toFixed(3)),
    }))

    res.json({ answer, citations })
  } catch (err) {
    console.error("Chat failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router