import type { Embedder, LLM, Source, VectorStore } from '../types'
import { buildMessages, NO_ANSWER, toSources } from './prompt'

export type RagEvent =
  | { type: 'sources'; sources: Source[] }
  | { type: 'token'; text: string }
  | { type: 'done'; grounded: boolean }

export interface RagDeps {
  llm: LLM
  embedder: Embedder
  store: VectorStore
  topK: number
  minScore: number
}

/**
 * 検索 → しきい値で足切り → 根拠があるときだけ LLM に聞く。
 * 根拠が無ければ LLM を呼ばず「分かりません」を返す(作り話を防ぐ)。
 */
export async function* answer(question: string, deps: RagDeps, signal?: AbortSignal): AsyncGenerator<RagEvent> {
  const indexed = await deps.store.embedderId()
  if (indexed && indexed !== deps.embedder.id) {
    throw new Error(`索引は ${indexed} で作られていますが、現在の埋め込みは ${deps.embedder.id} です。npm run ingest をやり直してください`)
  }
  const [qv] = await deps.embedder.embed([question], 'query')
  const hits = (await deps.store.search(qv, deps.topK, question)).filter((h) => h.score >= deps.minScore)
  if (hits.length === 0) {
    yield { type: 'sources', sources: [] }
    yield { type: 'token', text: NO_ANSWER }
    yield { type: 'done', grounded: false }
    return
  }
  yield { type: 'sources', sources: toSources(hits) }
  for await (const t of deps.llm.chat(buildMessages(question, hits), signal)) {
    yield { type: 'token', text: t }
  }
  yield { type: 'done', grounded: true }
}
