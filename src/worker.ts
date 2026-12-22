/** Cloudflare Workers の入口。Node 版と同じ Hono アプリ・同じ RAG のコードを使う。 */
import { createApp } from './app'
import { settingsFrom } from './config'
import { VectorizeStore, type D1Database, type VectorizeIndex } from './core/vectorizeStore'
import { createEmbedder, createLLM } from './providers'
import type { AiBinding } from './providers/workersai'

interface Bindings {
  AI: AiBinding
  VECTORIZE: VectorizeIndex
  DB: D1Database
  [k: string]: unknown
}

const app = createApp<Bindings>(async (b) => {
  const env = { LLM_PROVIDER: 'workersai', EMBED_PROVIDER: 'workersai', ...(b as Record<string, string>) }
  const s = settingsFrom(env)
  return {
    llm: createLLM(env, { ai: b.AI }),
    embedder: createEmbedder(env, { ai: b.AI }),
    store: new VectorizeStore(b.VECTORIZE, b.DB),
    topK: s.topK,
    minScore: s.minScore,
  }
})

export default app
