import type { Embedder, IndexedChunk } from '../types'
import { chunkMarkdown, embeddingText } from './chunk'
import type { IndexFile } from './store'

export interface SourceFile {
  name: string
  content: string
}

const BATCH = 16

/** 取り込み: 分割 → 埋め込み → 索引。保存は呼び出し側(ファイル or Vectorize)が行う。 */
export async function buildIndex(files: SourceFile[], embedder: Embedder): Promise<IndexFile> {
  const chunks = files.flatMap((f) => chunkMarkdown(f.name, f.content))
  const out: IndexedChunk[] = []
  for (let i = 0; i < chunks.length; i += BATCH) {
    const batch = chunks.slice(i, i + BATCH)
    const vecs = await embedder.embed(batch.map(embeddingText), 'document')
    if (vecs.length !== batch.length) throw new Error('埋め込みの件数が一致しません')
    batch.forEach((c, j) => out.push({ ...c, embedding: vecs[j] }))
  }
  return { embedder: embedder.id, createdAt: new Date().toISOString(), chunks: out }
}
