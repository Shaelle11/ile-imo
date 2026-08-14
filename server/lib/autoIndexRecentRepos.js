import { supabaseAdmin } from "./supabaseAdmin.js"
import { ingestGithubRepo } from "./ingestGithubRepo.js"

const AUTO_INDEX_LIMIT = 5

// Runs after a GitHub connect so the AI has something to answer from without
// requiring a manual "Index" click per repo. Capped and skips repos that are
// already indexed, since a single repo can burn through a large chunk of the
// embedding quota on its own (see ingestGithubRepo).
export async function autoIndexRecentRepos(userId, accessToken) {
  const { data: existing } = await supabaseAdmin
    .from("sources")
    .select("title")
    .eq("user_id", userId)
    .eq("type", "github")

  const alreadyIndexed = new Set((existing || []).map((s) => s.title))

  const ghRes = await fetch("https://api.github.com/user/repos?per_page=100&sort=updated", {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const repos = await ghRes.json()
  if (!Array.isArray(repos)) {
    console.error("Auto-index: could not list repos:", repos)
    return
  }

  const candidates = repos
    .filter((r) => !alreadyIndexed.has(r.full_name))
    .slice(0, AUTO_INDEX_LIMIT)

  for (const r of candidates) {
    const [owner, repo] = r.full_name.split("/")
    try {
      const result = await ingestGithubRepo({
        userId,
        accessToken,
        owner,
        repo,
        fullName: r.full_name,
      })
      console.log(`Auto-indexed ${r.full_name}:`, result)
      if (result.quotaExhausted) {
        console.log("Auto-index: quota exhausted, stopping this batch.")
        break
      }
    } catch (err) {
      console.error(`Auto-index failed for ${r.full_name}:`, err.message)
    }
  }
}
