import dotenv from "dotenv"
dotenv.config({ quiet: true })

import { GoogleGenAI } from "@google/genai"

const geminiApiKey = process.env.GEMINI_API_KEY || process.env["GEMINI-API_KEY"]
const ai = new GoogleGenAI({ apiKey: geminiApiKey })

const MODEL = "gemini-embedding-001"
const DIMENSIONS = 768
const BATCH_SIZE = 50 // API maximum is 100 inputs per request

function normalize(vector) {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0))
  return vector.map((val) => val / magnitude)
}

// Asymmetric task types: stored material is embedded as documents and questions as
// queries, which the model is trained to match against each other.
async function embed(contents, taskType) {
  const response = await ai.models.embedContent({
    model: MODEL,
    contents,
    config: { outputDimensionality: DIMENSIONS, taskType },
  })
  return response.embeddings.map((e) => normalize(e.values))
}

export async function embedQuery(text) {
  const [vector] = await embed([text], "RETRIEVAL_QUERY")
  return vector
}

// Embeds many texts in as few requests as possible. Returns vectors in input order.
export async function embedDocuments(texts) {
  const vectors = []
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    vectors.push(...(await embed(texts.slice(i, i + BATCH_SIZE), "RETRIEVAL_DOCUMENT")))
  }
  return vectors
}

// Kept for scripts that embed a single string.
export const embedText = embedQuery
