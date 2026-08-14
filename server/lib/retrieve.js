import { supabaseAdmin } from "./supabaseAdmin.js"
import { embedText } from "./embed.js"

export async function retrieveChunks(question, userId, k = 5) {
  const queryEmbedding = await embedText(question)

  const { data, error } = await supabaseAdmin.rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_user_id: userId,
    match_count: k,
  })

  if (error) throw error
  return data || []
}