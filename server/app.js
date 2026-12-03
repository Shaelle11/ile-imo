import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import githubRoutes from "./routes/github.js"
import chatRoutes from "./routes/chat.js"
import ingestRoutes from "./routes/ingest.js"
import sourceRoutes from "./routes/sources.js"

dotenv.config()

const app = express()
app.use(cors({ origin: process.env.CLIENT_URL?.replace(/\/+$/, "") || true }))
app.use(express.json())
app.use("/api/github", githubRoutes)
app.use("/api/chat", chatRoutes)
app.use("/api/ingest", ingestRoutes)
app.use("/api/sources", sourceRoutes)

app.get("/ping", (req, res) => {
  res.json({ message: "We are live!" })
})

export default app
