import { supabaseForUser } from "./supabaseUser.js"
import { embedQuery } from "./embed.js"
import { mergeAdjacent } from "./merge.js"

let hybridAvailable = true

// Hybrid (keyword + semantic) search when db/migrations/001_hybrid_search.sql has run,
// plain semantic search otherwise. Runs as the requesting user, so RLS applies.
async function search(client, { question, queryEmbedding, userId, count }) {
  if (hybridAvailable) {
    const { data, error } = await client.rpc("match_chunks_hybrid", {
      query_embedding: queryEmbedding,
      query_text: question,
      match_user_id: userId,
      match_count: count,
    })
    if (!error) return data || []
    // PGRST202: function not found. Anything else is a real failure.
    if (error.code !== "PGRST202") throw error
    hybridAvailable = false
    console.warn("match_chunks_hybrid not found; using semantic search only. Run db/migrations/001_hybrid_search.sql.")
  }

  const { data, error } = await client.rpc("match_chunks", {
    query_embedding: queryEmbedding,
    match_user_id: userId,
    match_count: count,
  })
  if (error) throw error
  return data || []
}

export async function retrieveChunks(question, { userId, accessToken }, k = 6) {
  const queryEmbedding = await embedQuery(question)
  const results = await search(supabaseForUser(accessToken), {
    question,
    queryEmbedding,
    userId,
    count: k * 2,
  })
  return mergeAdjacent(results).slice(0, k)
}
