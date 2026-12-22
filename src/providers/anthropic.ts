import type { ChatMessage, LLM } from '../types'
import type { Env } from '../config'
import { postJson, requireKey, sseData } from './http'

/** Anthropic Claude(Messages API)。埋め込み API は無いので、検索は別の接続先を使う。 */
export function anthropicLLM(env: Env, f: typeof fetch = fetch): LLM {
  const model = env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5'
  return {
    id: `anthropic:${model}`,
    async *chat(messages: ChatMessage[], signal) {
      const key = requireKey(env, 'ANTHROPIC_API_KEY')
      const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
      const rest = messages.filter((m) => m.role !== 'system')
      const res = await postJson(
        'https://api.anthropic.com/v1/messages',
        { model, max_tokens: 1024, temperature: 0.1, system, messages: rest, stream: true },
        { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        signal,
        f,
      )
      for await (const d of sseData(res.body!)) {
        const o = JSON.parse(d)
        if (o.type === 'content_block_delta' && o.delta?.type === 'text_delta') yield o.delta.text as string
      }
    },
  }
}
