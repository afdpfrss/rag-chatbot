import type { ChatMessage, Embedder, LLM } from '../types'
import type { Env } from '../config'
import { ndjson, postJson } from './http'

export function ollamaLLM(env: Env, f: typeof fetch = fetch): LLM {
  const base = env.OLLAMA_URL ?? 'http://127.0.0.1:11434'
  const model = env.OLLAMA_MODEL ?? 'qwen2.5:3b'
  return {
    id: `ollama:${model}`,
    async *chat(messages: ChatMessage[], signal) {
      const res = await postJson(
        `${base}/api/chat`,
        { model, messages, stream: true, options: { temperature: 0.1 } },
        {},
        signal,
        f,
      )
      for await (const o of ndjson(res.body!)) {
        const t = (o as { message?: { content?: string } }).message?.content
        if (t) yield t
      }
    },
  }
}

export function ollamaEmbedder(env: Env, f: typeof fetch = fetch): Embedder {
  const base = env.OLLAMA_URL ?? 'http://127.0.0.1:11434'
  const model = env.OLLAMA_EMBED_MODEL ?? 'nomic-embed-text'
  const nomic = model.startsWith('nomic-embed-text')
  return {
    id: `ollama:${model}`,
    async embed(texts, kind) {
      // nomic-embed-text は用途の接頭辞を付けると精度が上がる
      const prefix = nomic ? (kind === 'query' ? 'search_query: ' : 'search_document: ') : ''
      const res = await postJson(`${base}/api/embed`, { model, input: texts.map((t) => prefix + t) }, {}, undefined, f)
      return ((await res.json()) as { embeddings: number[][] }).embeddings
    },
  }
}
