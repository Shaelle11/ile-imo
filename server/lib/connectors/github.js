import { Octokit } from "octokit"
import { supportedExtensions } from "../extractors/index.js"

const EXCLUDED_FILES = new Set(["package-lock.json", "yarn.lock", "pnpm-lock.yaml"])
const EXCLUDED_DIRS = /(^|\/)(node_modules|dist|build|vendor|\.git)\//
const MAX_FILE_BYTES = 200_000
// Bounded by the 60s serverless limit and embedding quota; raise when ingestion moves to a queue.
const MAX_FILES = Number(process.env.GITHUB_MAX_FILES) || 120
const FETCH_CONCURRENCY = 8

// When a repo has more files than MAX_FILES: READMEs first, then docs/source folders,
// and smaller files first within each group for more coverage per slot.
const priority = (path) => (/(^|\/)readme\.md$/i.test(path) ? 0 : /(^|\/)(docs?|src|lib|app)\//i.test(path) ? 1 : 2)

const encodePath = (p) => p.split("/").map(encodeURIComponent).join("/")

export const githubConnector = {
  id: "github",

  // sourceRef: { owner, repo, ref? }
  describeSource({ owner, repo }) {
    return { title: `${owner}/${repo}`, url: `https://github.com/${owner}/${repo}` }
  },

  async fetchDocuments({ owner, repo, ref }, { accessToken }) {
    const octokit = new Octokit({ auth: accessToken })

    const branch = ref || (await octokit.rest.repos.get({ owner, repo })).data.default_branch

    const { data: tree } = await octokit.rest.git.getTree({
      owner,
      repo,
      tree_sha: branch,
      recursive: "true",
    })

    const extensions = new Set(supportedExtensions())
    const files = tree.tree.filter((item) => {
      if (item.type !== "blob" || item.size >= MAX_FILE_BYTES) return false
      if (EXCLUDED_DIRS.test(item.path)) return false
      const name = item.path.split("/").pop()
      if (EXCLUDED_FILES.has(name) || name.endsWith(".min.js")) return false
      return extensions.has(name.split(".").pop().toLowerCase())
    })

    const selected = files
      .sort((a, b) => priority(a.path) - priority(b.path) || a.size - b.size)
      .slice(0, MAX_FILES)

    const documents = []
    let next = 0
    const worker = async () => {
      while (next < selected.length) {
        const file = selected[next++]
        // Blob API by sha: one request per file, no path encoding issues.
        const { data } = await octokit.rest.git.getBlob({ owner, repo, file_sha: file.sha })
        if (typeof data?.content !== "string") continue
        documents.push({
          name: file.path,
          content: Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8").toString("utf-8"),
          target: { owner, repo, ref: branch, path: file.path },
        })
      }
    }
    await Promise.all(Array.from({ length: FETCH_CONCURRENCY }, worker))
    documents.sort((a, b) => a.name.localeCompare(b.name))

    return { documents, totalCandidates: files.length }
  },

  buildLink(locator, sourceUrl) {
    const { target = {}, selector } = locator
    const base = target.owner && target.repo ? `https://github.com/${target.owner}/${target.repo}` : sourceUrl
    if (!base || !target.path) return base || null

    const url = `${base}/blob/${encodeURIComponent(target.ref || "HEAD")}/${encodePath(target.path)}`
    if (selector?.type !== "LineRange") return url
    return selector.end && selector.end !== selector.start
      ? `${url}#L${selector.start}-L${selector.end}`
      : `${url}#L${selector.start}`
  },

  label(locator) {
    return locator.target?.path || null
  },
}
