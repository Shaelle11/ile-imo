import dotenv from "dotenv"
dotenv.config()
import { GoogleGenAI } from "@google/genai"

const apiKey = process.env.GEMINI_API_KEY || process.env["GEMINI-API_KEY"]
const ai = new GoogleGenAI({ apiKey })

const models = await ai.models.list()

for (const m of models.page) {
  console.log(m.name, "-", m.supportedActions)
}
