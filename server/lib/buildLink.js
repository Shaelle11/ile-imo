export function buildLink(sourceUrl, locator) {
  if (!locator) return sourceUrl

  const { file_path, branch, start_line, end_line } = locator
  if (!file_path) return sourceUrl

  const base = `${sourceUrl}/blob/${branch || "main"}/${file_path}`
  if (start_line) {
    return end_line && end_line !== start_line
      ? `${base}#L${start_line}-L${end_line}`
      : `${base}#L${start_line}`
  }
  return base
}