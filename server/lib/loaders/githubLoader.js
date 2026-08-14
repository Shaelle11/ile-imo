import { Octokit } from "octokit"

export async function loadGithubRepo(accessToken, owner, repo, branch = "main") {
  const octokit = new Octokit({ auth: accessToken })

  const { data: repoInfo } = await octokit.rest.repos.get({ owner, repo })
  const actualBranch = branch || repoInfo.default_branch

  const { data: tree } = await octokit.rest.git.getTree({
    owner,
    repo,
    tree_sha: actualBranch,
    recursive: "true",
  })

  const EXCLUDED_FILES = new Set(["package-lock.json", "yarn.lock", "pnpm-lock.yaml"])

  const textFiles = tree.tree.filter(
    (item) =>
      item.type === "blob" &&
      item.size < 200000 &&
      /\.(md|txt|js|jsx|ts|tsx|py|json)$/.test(item.path) &&
      !EXCLUDED_FILES.has(item.path.split("/").pop())
  )

  const documents = []
  for (const file of textFiles.slice(0, 40)) {
    const { data } = await octokit.rest.repos.getContent({
      owner, repo, path: file.path, ref: actualBranch,
    })
    documents.push({
      filePath: file.path,
      content: Buffer.from(data.content, "base64").toString("utf-8"),
      branch: actualBranch,
    })
  }

  return documents
}