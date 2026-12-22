import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { MemoryVectorStore } from '../src/core/store'
import { fakeLLM } from './helpers'

function app(reply = ['答え']) {
  const store = new MemoryVectorStore({
    embedder: 'fake:2d',
    createdAt: '',
    chunks: [{ id: 'a', doc: 'd.md', title: '文書', section: '節', text: '本文', embedding: [1, 0] }],
  })
  return createApp(async () => ({ llm: fakeLLM(reply), embedder: { id: 'fake:2d', embed: async () => [[1, 0]] }, store, topK: 3, minScore: 0.5 }))
}
const post = (a: ReturnType<typeof app>, body: unknown) =>
  a.request('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

describe('HTTP API', () => {
  it('GET / はチャット画面(HTML)', async () => {
    const res = await app().request('/')
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(await res.text()).toContain('社内文書 AI チャットボット')
  })
  it('GET /api/health と /api/docs', async () => {
    const a = app()
    expect(await (await a.request('/api/health')).json()).toEqual({ ok: true, llm: 'fake:llm', embedder: 'fake:2d' })
    expect(await (await a.request('/api/docs')).json()).toEqual({ docs: [{ doc: 'd.md', title: '文書', chunks: 1 }] })
  })
  it('POST /api/chat は SSE で sources → token → done を流す', async () => {
    const res = await post(app(['答', 'え']), { question: '質問' })
    expect(res.headers.get('content-type')).toContain('text/event-stream')
    const events = (await res.text()).split('\n').filter((l) => l.startsWith('data:')).map((l) => JSON.parse(l.slice(5)))
    expect(events.map((e) => e.type)).toEqual(['sources', 'token', 'token', 'done'])
    expect(events[0].sources[0]).toMatchObject({ doc: 'd.md', section: '節' })
  })
  it('質問が空・長すぎ・JSON でないときは 400', async () => {
    const a = app()
    expect((await post(a, { question: '  ' })).status).toBe(400)
    expect((await post(a, { question: 'あ'.repeat(501) })).status).toBe(400)
    expect((await post(a, {})).status).toBe(400)
    expect((await a.request('/api/chat', { method: 'POST', body: 'x' })).status).toBe(400)
  })
  it('LLM が失敗したら error イベントで知らせる', async () => {
    const store = new MemoryVectorStore({ embedder: 'e', createdAt: '', chunks: [{ id: 'a', doc: 'd', title: 't', section: 's', text: 'x', embedding: [1, 0] }] })
    const a = createApp(async () => ({
      llm: { id: 'bad', async *chat() { throw new Error('接続できません') } },
      embedder: { id: 'e', embed: async () => [[1, 0]] },
      store, topK: 1, minScore: 0.1,
    }))
    const text = await (await post(a, { question: 'q' })).text()
    expect(text).toContain('"type":"error"')
    expect(text).toContain('接続できません')
  })
})
