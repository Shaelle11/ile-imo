import dotenv from "dotenv"
dotenv.config()

import { GoogleGenAI } from "@google/genai"

const geminiApiKey = process.env.GEMINI_API_KEY || process.env["GEMINI-API_KEY"]
const ai = new GoogleGenAI({ apiKey: geminiApiKey })

function normalize(vector) {
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0))
    return vector.map(val => val / magnitude)
}
export async function embedText(text) {
 const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {outputDimensionality: 768},
  })
  const rawVector = response.embeddings[0].values

  return normalize(rawVector)
}