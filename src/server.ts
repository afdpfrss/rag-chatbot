import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { resolve } from 'node:path'
import { createApp } from './app'
import { settingsFrom } from './config'
import { loadIndexStore } from './core/fileStore'
import { createEmbedder, createLLM } from './providers'
import { loadDotEnv } from './env'

loadDotEnv()
const env = process.env
const s = settingsFrom(env)
const indexPath = resolve(env.INDEX_PATH ?? 'data/index.json')
const store = await loadIndexStore(indexPath)
const deps = { llm: createLLM(env), embedder: createEmbedder(env), store, topK: s.topK, minScore: s.minScore }
const app = createApp(async () => deps)
app.use('/img/*', serveStatic({ root: './public' }))
const port = Number(env.PORT ?? 4315)
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, () => {
  console.log(`http://127.0.0.1:${port}  LLM=${deps.llm.id} 埋め込み=${deps.embedder.id}`)
})
