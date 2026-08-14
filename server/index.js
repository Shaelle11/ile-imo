import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import githubRoutes from "./routes/github.js"
import chatRoutes from "./routes/chat.js"
import ingestRoutes from "./routes/ingest.js"


dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/github", githubRoutes)
app.use("/api/chat", chatRoutes)
app.use("/api/ingest", ingestRoutes)

app.get("/ping", (req, res) => {
  res.json({"message": "We are live!"});
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));