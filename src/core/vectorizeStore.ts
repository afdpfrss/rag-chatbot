import type { Chunk, SearchHit, VectorStore } from '../types'

/** Cloudflare のバインディングの最小の型(@cloudflare/workers-types を入れずに済ませる) */
export interface VectorizeIndex {
  query(vector: number[], opts: { topK: number }): Promise<{ matches: { id: string; score: number }[] }>
}
export interface D1Database {
  prepare(sql: string): { bind(...v: unknown[]): { all<T>(): Promise<{ results: T[] }>; first<T>(): Promise<T | null> }; all<T>(): Promise<{ results: T[] }> }
}

/**
 * Cloudflare 向けの保存先。ベクトルは Vectorize、チャンクの本文は D1(SQLite)。
 * ベクトル検索のみ(言葉の一致を混ぜるハイブリッドは Node 版の MemoryVectorStore のみ)。
 */
export class VectorizeStore implements VectorStore {
  constructor(private readonly vec: VectorizeIndex, private readonly db: D1Database) {}

  async embedderId() {
    const r = await this.db.prepare("SELECT value FROM meta WHERE key = 'embedder'").bind().first<{ value: string }>()
    return r?.value ?? null
  }

  async search(embedding: number[], topK: number): Promise<SearchHit[]> {
    const { matches } = await this.vec.query(embedding, { topK })
    if (matches.length === 0) return []
    const marks = matches.map(() => '?').join(',')
    const { results } = await this.db
      .prepare(`SELECT id, doc, title, section, text FROM chunks WHERE id IN (${marks})`)
      .bind(...matches.map((m) => m.id))
      .all<Chunk>()
    const byId = new Map(results.map((c) => [c.id, c]))
    return matches.flatMap((m) => {
      const chunk = byId.get(m.id)
      return chunk ? [{ chunk, score: m.score }] : []
    })
  }

  async list() {
    const { results } = await this.db
      .prepare('SELECT doc, title, COUNT(*) AS chunks FROM chunks GROUP BY doc, title ORDER BY doc')
      .all<{ doc: string; title: string; chunks: number }>()
    return results
  }
}
