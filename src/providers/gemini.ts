import type { ChatMessage, Embedder, LLM } from '../types'
import type { Env } from '../config'
import { postJson, requireKey, sseData } from './http'

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

export function geminiLLM(env: Env, f: typeof fetch = fetch): LLM {
  const model = env.GEMINI_MODEL ?? 'gemini-2.5-flash'
  return {
    id: `gemini:${model}`,
    async *chat(messages: ChatMessage[], signal) {
      const key = requireKey(env, 'GEMINI_API_KEY')
      const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
      const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }))
      const res = await postJson(
        `${BASE}/${model}:streamGenerateContent?alt=sse`,
        { systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.1 } },
        { 'x-goog-api-key': key },
        signal,
        f,
      )
      for await (const d of sseData(res.body!)) {
        const parts = JSON.parse(d).candidates?.[0]?.content?.parts as { text?: string }[] | undefined
        for (const p of parts ?? []) if (p.text) yield p.text
      }
    },
  }
}

export function geminiEmbedder(env: Env, f: typeof fetch = fetch): Embedder {
  const model = env.GEMINI_EMBED_MODEL ?? 'gemini-embedding-001'
  return {
    id: `gemini:${model}`,
    async embed(texts, kind) {
      const key = requireKey(env, 'GEMINI_API_KEY')
      const res = await postJson(
        `${BASE}/${model}:batchEmbedContents`,
        {
          requests: texts.map((text) => ({
            model: `models/${model}`,
            content: { parts: [{ text }] },
            taskType: kind === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT',
          })),
        },
        { 'x-goog-api-key': key },
        undefined,
        f,
      )
      const j = (await res.json()) as { embeddings: { values: number[] }[] }
      return j.embeddings.map((e) => e.values)
    },
  }
}
