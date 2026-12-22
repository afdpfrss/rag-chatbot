import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import type { RagDeps } from './core/rag'
import { answer } from './core/rag'
import { PAGE } from './ui/page'

export const MAX_QUESTION = 500

/** getDeps: リクエストごとに依存(LLM・埋め込み・保存先)を返す。Node でも Workers でも同じアプリを使う。 */
export function createApp<B extends object = {}>(getDeps: (env: B) => Promise<RagDeps>) {
  const app = new Hono<{ Bindings: B }>()

  app.get('/', (c) => c.html(PAGE))

  app.get('/api/health', async (c) => {
    const d = await getDeps(c.env as B)
    return c.json({ ok: true, llm: d.llm.id, embedder: d.embedder.id })
  })

  app.get('/api/docs', async (c) => {
    const d = await getDeps(c.env as B)
    return c.json({ docs: await d.store.list() })
  })

  app.post('/api/chat', async (c) => {
    const body = await c.req.json().catch(() => null)
    const question = typeof body?.question === 'string' ? body.question.trim() : ''
    if (!question) return c.json({ error: '質問を入力してください' }, 400)
    if (question.length > MAX_QUESTION) return c.json({ error: `質問は${MAX_QUESTION}文字までです` }, 400)
    const deps = await getDeps(c.env as B)
    return streamSSE(c, async (stream) => {
      try {
        for await (const ev of answer(question, deps, c.req.raw.signal)) {
          await stream.writeSSE({ data: JSON.stringify(ev) })
        }
      } catch (e) {
        await stream.writeSSE({ data: JSON.stringify({ type: 'error', message: (e as Error).message }) })
      }
    })
  })

  return app
}
