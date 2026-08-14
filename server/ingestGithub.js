import dotenv from "dotenv"
dotenv.config()

import { loadGithubRepo } from "./lib/loaders/githubLoader.js"
import { chunkText } from "./lib/chunker.js"
import { embedText } from "./lib/embed.js"
import { supabaseAdmin } from "./lib/supabaseAdmin.js"

const USER_ID = "024c5096-10b3-4751-bfa8-a090afdc0ef8"
const OWNER = "shaelle11"
const REPO = "ile-imo"

async function run() {
  const missing = []

  if (!process.env.GITHUB_PAT) missing.push("GITHUB_PAT")
  if (!process.env.SUPABASE_URL) missing.push("SUPABASE_URL")
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missing.push("SUPABASE_SERVICE_ROLE_KEY")
  if (!process.env.GEMINI_API_KEY && !process.env["GEMINI-API_KEY"]) missing.push("GEMINI_API_KEY")

  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }

  // 1. Create the source row
  const { data: source, error: sourceError } = await supabaseAdmin
    .from("sources")
    .insert({ user_id: USER_ID, type: "github", title: `${OWNER}/${REPO}` })
    .select()
    .single()

  if (sourceError) throw sourceError
  console.log("Created source:", source.id)

  // 2. Load files
  const documents = await loadGithubRepo(OWNER, REPO)
  console.log(`Fetched ${documents.length} files`)

  // 3. Chunk, embed, and insert — one file at a time, logging progress
  for (const doc of documents.slice(0, 5)) {
    const chunks = chunkText(doc.content)

    for (const chunk of chunks) {
      const embedding = await embedText(chunk.text)

      const { error } = await supabaseAdmin.from("chunks").insert({
        source_id: source.id,
        user_id: USER_ID,
        content: chunk.text,
        embedding,
        locator: {
          file_path: doc.filePath,
          start_line: chunk.startLine,
          end_line: chunk.endLine,
        },
      })

      if (error) console.error("Insert failed:", error.message)
    }

    console.log(`Processed ${doc.filePath}`)
  }

  console.log("Done!")
}

run().catch((error) => {
  console.error("GitHub ingestion failed:")
  console.error(error)
  process.exit(1)
})

