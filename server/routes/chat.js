import express from "express"
import { GoogleGenAI } from "@google/genai"
import { requireAuth } from "../lib/requireAuth.js"
import { retrieveChunks } from "../lib/retrieve.js"
import { buildCitation } from "../lib/buildLink.js"
import { renumberCitations } from "../lib/citations.js"

const router = express.Router()

const MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-3-flash-preview"
const MAX_HISTORY_TURNS = 6
const MAX_TURN_CHARS = 1500

// ASSISTANT_CONTEXT lets a deployment describe its material and audience
// (e.g. "Course materials for first-year students", "Property files for a letting agency").
const SYSTEM_PROMPT = `You are an assistant answering questions about the user's own material: code, documents, notes, recordings and records they have connected.
${process.env.ASSISTANT_CONTEXT ? `\nContext: ${process.env.ASSISTANT_CONTEXT}\n` : ""}
Rules:
- Answer only from the numbered excerpts. If they don't contain the answer, say so plainly and don't cite anything.
- Cite every factual sentence with the number of the excerpt it came from, like [1] or [2][3], placed right after the claim.
- Be concise and direct. Lead with the answer, then the detail.
- Use Markdown where it helps: short lists, \`inline code\` for identifiers, fenced code blocks for code.
- Never invent file names, line numbers, timestamps, or links.`

let ai
const gemini = () => (ai ||= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }))

const textOf = (result) => result.text ?? result.candidates?.[0]?.content?.parts?.[0]?.text ?? ""

function cleanHistory(history) {
  if (!Array.isArray(history)) return []
  return history
    .filter((t) => (t?.role === "user" || t?.role === "assistant") && typeof t.text === "string" && t.text.trim())
    .slice(-MAX_HISTORY_TURNS)
    .map((t) => ({ role: t.role, text: t.text.slice(0, MAX_TURN_CHARS) }))
}

const formatHistory = (history) =>
  history.map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.text}`).join("\n\n")

// "What about the second one?" can't be searched for. Turn a follow-up into a
// self-contained search query using the conversation so far.
async function standaloneQuery(history, question) {
  if (!history.length) return question
  try {
    const result = await gemini().models.generateContent({
      model: MODEL,
      contents: `Rewrite the final question as a single self-contained search query, using the conversation for any missing context. Reply with the query only.\n\nConversation:\n${formatHistory(history)}\n\nFinal question: ${question}`,
    })
    return textOf(result).trim().split("\n")[0] || question
  } catch (err) {
    console.error("Query rewrite failed, using the raw question:", err.message)
    return question
  }
}

router.post("/", requireAuth, async (req, res) => {
  const { question } = req.body
  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).json({ error: "Question is required" })
  }
  const history = cleanHistory(req.body.history)

  try {
    const query = await standaloneQuery(history, question.trim())
    const chunks = await retrieveChunks(query, { userId: req.user.id, accessToken: req.accessToken })

    if (chunks.length === 0) {
      return res.json({
        answer: "I couldn't find anything in your indexed material about that. Try connecting more sources, or rephrasing the question.",
        citations: [],
        query,
      })
    }

    const candidates = chunks.map((c, i) => buildCitation(c, i + 1))

    const context = chunks
      .map((c, i) => {
        const { label, detail } = candidates[i]
        const where = [c.source_title, label !== c.source_title && label, detail !== c.source_title && detail]
          .filter(Boolean)
          .join(", ")
        return `[${i + 1}] From ${where}:\n${c.content}`
      })
      .join("\n\n---\n\n")

    const conversation = history.length ? `Conversation so far:\n${formatHistory(history)}\n\n` : ""

    const result = await gemini().models.generateContent({
      model: MODEL,
      contents: `${SYSTEM_PROMPT}\n\n${conversation}Excerpts:\n\n${context}\n\nQuestion: ${question.trim()}`,
    })

    const { answer, citations } = renumberCitations(textOf(result), candidates)
    res.json({ answer, citations, query })
  } catch (err) {
    console.error("Chat failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router
