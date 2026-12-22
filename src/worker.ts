/** Cloudflare Workers の入口。Node 版と同じ Hono アプリ・同じ RAG のコードを使い、公開デモ用の回数制限を足す。 */
import { Hono } from 'hono'
import { createApp } from './app'
import { settingsFrom } from './config'
import { demoLimitMiddleware, friendlyAiError } from './demoLimit'
import { VectorizeStore, type D1Database, type VectorizeIndex } from './core/vectorizeStore'
import { createEmbedder, createLLM } from './providers'
import type { AiBinding } from './providers/workersai'

interface Bindings {
  AI: AiBinding
  VECTORIZE: VectorizeIndex
  DB: D1Database
  [k: string]: unknown
}

const inner = createApp<Bindings>(async (b) => {
  const env = { LLM_PROVIDER: 'workersai', EMBED_PROVIDER: 'workersai', ...(b as Record<string, string>) }
  const s = settingsFrom(env)
  const llm = createLLM(env, { ai: b.AI })
  const embedder = createEmbedder(env, { ai: b.AI })
  return {
    llm: {
      id: llm.id,
      async *chat(m, signal) {
        try {
          yield* llm.chat(m, signal)
        } catch (e) {
          throw friendlyAiError(e)
        }
      },
    },
    embedder: {
      id: embedder.id,
      async embed(t, kind) {
        try {
          return await embedder.embed(t, kind)
        } catch (e) {
          throw friendlyAiError(e)
        }
      },
    },
    store: new VectorizeStore(b.VECTORIZE, b.DB),
    topK: s.topK,
    minScore: s.minScore,
  }
})

const app = new Hono<{ Bindings: Bindings }>()
app.use('/api/chat', demoLimitMiddleware())
app.route('/', inner)

export default app
