import type { ChatMessage, Embedder, LLM } from '../types'
import type { Env } from '../config'
import { postJson, requireKey, sseData } from './http'

/** Cloudflare の AI バインディング(Workers 上)の最小の型。 */
export interface AiBinding {
  run(model: string, input: unknown): Promise<any>
}

/**
 * Cloudflare Workers AI。
 * - Workers 上: wrangler.toml の [ai] バインディング(env.AI)を使う(キー不要)
 * - Node 上: CLOUDFLARE_ACCOUNT_ID と CLOUDFLARE_API_TOKEN で REST API を呼ぶ
 */
export function workersAiLLM(env: Env, ai?: AiBinding, f: typeof fetch = fetch): LLM {
  const model = env.WORKERS_AI_MODEL ?? '@cf/meta/llama-3.1-8b-instruct'
  return {
    id: `workersai:${model}`,
    async *chat(messages: ChatMessage[], signal) {
      let body: ReadableStream<Uint8Array>
      if (ai) {
        body = await ai.run(model, { messages, stream: true, temperature: 0.1 })
      } else {
        const acc = requireKey(env, 'CLOUDFLARE_ACCOUNT_ID')
        const res = await postJson(
          `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${model}`,
          { messages, stream: true, temperature: 0.1 },
          { authorization: `Bearer ${requireKey(env, 'CLOUDFLARE_API_TOKEN')}` },
          signal,
          f,
        )
        body = res.body!
      }
      for await (const d of sseData(body)) {
        if (d === '[DONE]') return
        const t = JSON.parse(d).response
        if (t) yield t as string
      }
    },
  }
}

export function workersAiEmbedder(env: Env, ai?: AiBinding, f: typeof fetch = fetch): Embedder {
  const model = env.WORKERS_AI_EMBED_MODEL ?? '@cf/baai/bge-m3'
  return {
    id: `workersai:${model}`,
    async embed(texts) {
      if (ai) return ((await ai.run(model, { text: texts })) as { data: number[][] }).data
      const acc = requireKey(env, 'CLOUDFLARE_ACCOUNT_ID')
      const res = await postJson(
        `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${model}`,
        { text: texts },
        { authorization: `Bearer ${requireKey(env, 'CLOUDFLARE_API_TOKEN')}` },
        undefined,
        f,
      )
      return ((await res.json()) as { result: { data: number[][] } }).result.data
    },
  }
}
