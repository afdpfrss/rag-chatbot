import type { ChatMessage, Embedder, LLM } from '../src/types'
import { bigrams } from '../src/core/store'

/** テスト用の埋め込み: 文字2つ組をハッシュして 256 次元に数える(外部サービス不要・毎回同じ結果) */
export const fakeEmbedder: Embedder = {
  id: 'fake:bigram-256',
  async embed(texts) {
    return texts.map((t) => {
      const v = new Array(256).fill(0)
      for (const g of bigrams(t)) {
        let h = 0
        for (const ch of g) h = (h * 31 + ch.charCodeAt(0)) % 256
        v[h] += 1
      }
      return v
    })
  },
}

export function fakeLLM(reply: string[] = ['こんにちは']): LLM & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = []
  return {
    id: 'fake:llm',
    calls,
    async *chat(messages) {
      calls.push(messages)
      for (const t of reply) yield t
    },
  }
}

/** 本文を改行で区切ったストリームの Response を作る */
export function streamResponse(chunks: string[], init: ResponseInit = {}): Response {
  const enc = new TextEncoder()
  return new Response(
    new ReadableStream({
      start(c) {
        for (const x of chunks) c.enqueue(enc.encode(x))
        c.close()
      },
    }),
    init,
  )
}

export async function collect<T>(it: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = []
  for await (const x of it) out.push(x)
  return out
}
