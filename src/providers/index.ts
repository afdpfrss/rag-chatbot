import type { Embedder, LLM } from '../types'
import type { Env } from '../config'
import { ollamaEmbedder, ollamaLLM } from './ollama'
import { openaiEmbedder, openaiLLM } from './openai'
import { anthropicLLM } from './anthropic'
import { geminiEmbedder, geminiLLM } from './gemini'
import { workersAiEmbedder, workersAiLLM, type AiBinding } from './workersai'

export const LLM_PROVIDERS = ['ollama', 'openai', 'anthropic', 'gemini', 'workersai'] as const
export const EMBED_PROVIDERS = ['ollama', 'openai', 'gemini', 'workersai'] as const

export interface ProviderOptions {
  ai?: AiBinding
  fetch?: typeof fetch
}

export function createLLM(env: Env, opt: ProviderOptions = {}): LLM {
  const name = env.LLM_PROVIDER ?? 'ollama'
  const f = opt.fetch ?? fetch
  switch (name) {
    case 'ollama': return ollamaLLM(env, f)
    case 'openai': return openaiLLM(env, f)
    case 'anthropic': return anthropicLLM(env, f)
    case 'gemini': return geminiLLM(env, f)
    case 'workersai': return workersAiLLM(env, opt.ai, f)
    default: throw new Error(`LLM_PROVIDER が不正です: ${name}(${LLM_PROVIDERS.join(' / ')})`)
  }
}

export function createEmbedder(env: Env, opt: ProviderOptions = {}): Embedder {
  const name = env.EMBED_PROVIDER ?? 'ollama'
  const f = opt.fetch ?? fetch
  switch (name) {
    case 'ollama': return ollamaEmbedder(env, f)
    case 'openai': return openaiEmbedder(env, f)
    case 'gemini': return geminiEmbedder(env, f)
    case 'workersai': return workersAiEmbedder(env, opt.ai, f)
    case 'anthropic':
      throw new Error('Anthropic には埋め込み API がありません。EMBED_PROVIDER は ollama / openai / gemini / workersai から選んでください')
    default: throw new Error(`EMBED_PROVIDER が不正です: ${name}(${EMBED_PROVIDERS.join(' / ')})`)
  }
}
