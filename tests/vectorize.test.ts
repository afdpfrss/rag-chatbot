import { describe, expect, it } from 'vitest'
import { VectorizeStore } from '../src/core/vectorizeStore'

describe('VectorizeStore(Cloudflare 向け・偽のバインディング)', () => {
  const rows = [
    { id: 'c0', doc: 'a.md', title: 'A', section: 's0', text: 't0' },
    { id: 'c1', doc: 'a.md', title: 'A', section: 's1', text: 't1' },
  ]
  const vec = { query: async () => ({ matches: [{ id: 'c1', score: 0.9 }, { id: 'c0', score: 0.7 }, { id: 'gone', score: 0.6 }] }) }
  const db = {
    prepare: (sql: string) => ({
      bind: (...ids: unknown[]) => ({
        all: async () => ({ results: rows.filter((r) => ids.includes(r.id)) }),
        first: async () => ({ value: 'workersai:@cf/baai/bge-m3' }),
      }),
      all: async () => ({ results: [{ doc: 'a.md', title: 'A', chunks: 2 }] }),
    }),
  }
  const store = new VectorizeStore(vec as any, db as any)
  it('Vectorize の順位どおりに D1 の本文を結びつける(D1 に無い ID は捨てる)', async () => {
    const hits = await store.search([1], 3)
    expect(hits.map((h) => [h.chunk.section, h.score])).toEqual([['s1', 0.9], ['s0', 0.7]])
  })
  it('埋め込みモデル ID と文書一覧', async () => {
    expect(await store.embedderId()).toBe('workersai:@cf/baai/bge-m3')
    expect(await store.list()).toEqual([{ doc: 'a.md', title: 'A', chunks: 2 }])
  })
})
