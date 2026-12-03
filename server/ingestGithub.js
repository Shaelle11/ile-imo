// Index a GitHub repo for a user from the command line, using a personal access token.
//   node ingestGithub.js <user-id> <owner/repo> [branch]
//   node ingestGithub.js --dry-run <owner/repo> [branch]   fetch + chunk only, no embedding or writes
import dotenv from "dotenv"
dotenv.config()

const args = process.argv.slice(2)
const dryRun = args[0] === "--dry-run"
if (dryRun) args.shift()
const [userId, fullName, ref] = dryRun ? [null, ...args] : args
const [owner, repo] = (fullName || "").split("/")

if ((!dryRun && !userId) || !owner || !repo) {
  console.error("Usage: node ingestGithub.js <user-id> <owner/repo> [branch]\n       node ingestGithub.js --dry-run <owner/repo> [branch]")
  process.exit(1)
}
if (!dryRun && !process.env.GITHUB_PAT) {
  console.error("Set GITHUB_PAT in server/.env")
  process.exit(1)
}

const sourceRef = { owner, repo, ref }

if (dryRun) {
  const { githubConnector } = await import("./lib/connectors/github.js")
  const { extractorFor } = await import("./lib/extractors/index.js")
  const { buildLink } = await import("./lib/buildLink.js")
  const { documents, totalCandidates } = await githubConnector.fetchDocuments(sourceRef, { accessToken: process.env.GITHUB_PAT })
  console.log(`Fetched ${documents.length} of ${totalCandidates} candidate files`)
  for (const doc of documents) {
    const segments = extractorFor(doc)?.extract(doc) || []
    const first = segments[0]
    const link = first && buildLink(null, { provider: "github", target: doc.target, selector: first.selector })
    console.log(`  ${doc.name}: ${segments.length} chunks${link ? `  e.g. ${link}` : ""}`)
  }
} else {
  const { ingestSource } = await import("./lib/ingest.js")
  const result = await ingestSource({ userId, provider: "github", sourceRef, accessToken: process.env.GITHUB_PAT })
  console.log(result)
}
