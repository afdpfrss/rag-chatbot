import type { ChatMessage, Embedder, LLM } from '../types'
import type { Env } from '../config'
import { postJson, requireKey, sseData } from './http'

export function openaiLLM(env: Env, f: typeof fetch = fetch): LLM {
  const model = env.OPENAI_MODEL ?? 'gpt-4o-mini'
  return {
    id: `openai:${model}`,
    async *chat(messages: ChatMessage[], signal) {
      const key = requireKey(env, 'OPENAI_API_KEY')
      const res = await postJson(
        'https://api.openai.com/v1/chat/completions',
        { model, messages, stream: true, temperature: 0.1 },
        { authorization: `Bearer ${key}` },
        signal,
        f,
      )
      for await (const d of sseData(res.body!)) {
        if (d === '[DONE]') return
        const t = JSON.parse(d).choices?.[0]?.delta?.content
        if (t) yield t as string
      }
    },
  }
}

export function openaiEmbedder(env: Env, f: typeof fetch = fetch): Embedder {
  const model = env.OPENAI_EMBED_MODEL ?? 'text-embedding-3-small'
  return {
    id: `openai:${model}`,
    async embed(texts) {
      const key = requireKey(env, 'OPENAI_API_KEY')
      const res = await postJson(
        'https://api.openai.com/v1/embeddings',
        { model, input: texts },
        { authorization: `Bearer ${key}` },
        undefined,
        f,
      )
      const j = (await res.json()) as { data: { embedding: number[] }[] }
      return j.data.map((d) => d.embedding)
    },
  }
}
