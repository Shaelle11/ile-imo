export function chunkText(content, chunkSize = 1000, overlap = 150){
    const lines = content.split('\n')
const chunks = []

let currentChunk = []
let currentLength = 0
let startLine = 1

for (let i = 0; i<lines.length; i++){
    currentChunk.push(lines[i])
    currentLength += lines[i].length

    if (currentLength >= chunkSize || i === lines.length - 1){
        chunks.push({
            text: currentChunk.join('\n'),
            startLine: startLine,
            endLine: i + 1
        })
      const overlapLines = Math.floor(overlap / 50)
      i = Math.max(i - overlapLines, i)
currentChunk = []
currentLength = 0
startLine = i+2
        }
}

return chunks
    }