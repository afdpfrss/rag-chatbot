import type { Chunk, IndexedChunk, SearchHit, VectorStore } from '../types'

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

/** 文字2つ組(bigram)。日本語は単語の区切りが無いので、形態素解析なしで使える手法。 */
export function bigrams(text: string): string[] {
  const t = text.toLowerCase().replace(/[\s、。,.!?!?「」()()\-:/#*]+/g, '')
  const out: string[] = []
  for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2))
  return out
}

export const HYBRID_VEC = 0.5

export interface IndexFile {
  embedder: string
  createdAt: string
  chunks: IndexedChunk[]
}

/** メモリ上の保存先。Node ではファイル(data/index.json)から読み込んで使う。 */
export class MemoryVectorStore implements VectorStore {
  private readonly grams: Set<string>[]
  private readonly idf = new Map<string, number>()

  constructor(private readonly index: IndexFile) {
    this.grams = index.chunks.map((c) => new Set(bigrams(`${c.title}${c.section}${c.text}`)))
    const df = new Map<string, number>()
    for (const g of this.grams) for (const b of g) df.set(b, (df.get(b) ?? 0) + 1)
    for (const [b, n] of df) this.idf.set(b, Math.log(1 + this.grams.length / n))
  }

  /** 質問の bigram のうち、チャンクに含まれるものの重み(IDF)の割合 0〜1 */
  private lexical(query: string, i: number): number {
    const qs = new Set(bigrams(query))
    let hit = 0, all = 0
    for (const b of qs) {
      const w = this.idf.get(b) ?? Math.log(1 + this.grams.length)
      all += w
      if (this.grams[i].has(b)) hit += w
    }
    return all ? hit / all : 0
  }

  async embedderId() {
    return this.index.embedder
  }

  async search(embedding: number[], topK: number, query = ''): Promise<SearchHit[]> {
    // ハイブリッド検索: 意味の近さ(ベクトル)と、言葉の一致(bigram)を混ぜる
    return this.index.chunks
      .map((c, i) => ({
        chunk: stripEmbedding(c),
        score: query ? HYBRID_VEC * cosine(embedding, c.embedding) + (1 - HYBRID_VEC) * this.lexical(query, i) : cosine(embedding, c.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
  }

  async list() {
    const m = new Map<string, { doc: string; title: string; chunks: number }>()
    for (const c of this.index.chunks) {
      const e = m.get(c.doc) ?? { doc: c.doc, title: c.title, chunks: 0 }
      e.chunks++
      m.set(c.doc, e)
    }
    return [...m.values()]
  }
}

function stripEmbedding(c: IndexedChunk): Chunk {
  const { embedding: _e, ...rest } = c
  return rest
}
