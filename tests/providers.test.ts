import { describe, expect, it, vi } from 'vitest'
import { createEmbedder, createLLM } from '../src/providers'
import { collect, streamResponse } from './helpers'

const msgs = [
  { role: 'system' as const, content: 'sys' },
  { role: 'user' as const, content: 'hi' },
]
const sse = (...objs: unknown[]) => objs.map((o) => `data: ${typeof o === 'string' ? o : JSON.stringify(o)}\n\n`)

function mockFetch(res: () => Response) {
  return vi.fn(async (_url: any, _init?: any) => res())
}
const bodyOf = (f: ReturnType<typeof mockFetch>) => JSON.parse(f.mock.calls[0][1].body)

describe('LLM 接続先(モックの fetch)', () => {
  it('Ollama: NDJSON を読み、チャンクが分割されても連結できる', async () => {
    const f = mockFetch(() => streamResponse(['{"message":{"content":"こん"}}\n{"mess', 'age":{"content":"にちは"}}\n{"done":true}\n']))
    const llm = createLLM({}, { fetch: f as any })
    expect((await collect(llm.chat(msgs))).join('')).toBe('こんにちは')
    expect(f.mock.calls[0][0]).toBe('http://127.0.0.1:11434/api/chat')
    expect(bodyOf(f)).toMatchObject({ model: 'qwen2.5:3b', stream: true })
  })
  it('OpenAI: SSE と [DONE]、Authorization ヘッダー', async () => {
    const f = mockFetch(() => streamResponse(sse({ choices: [{ delta: { content: 'A' } }] }, { choices: [{ delta: {} }] }, { choices: [{ delta: { content: 'B' } }] }, '[DONE]')))
    const llm = createLLM({ LLM_PROVIDER: 'openai', OPENAI_API_KEY: 'k' }, { fetch: f as any })
    expect((await collect(llm.chat(msgs))).join('')).toBe('AB')
    expect(f.mock.calls[0][1].headers.authorization).toBe('Bearer k')
  })
  it('Anthropic Claude: system を分けて送り、text_delta だけ拾う', async () => {
    const f = mockFetch(() => streamResponse(sse({ type: 'message_start' }, { type: 'content_block_delta', delta: { type: 'text_delta', text: 'ク' } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: 'ロード' } })))
    const llm = createLLM({ LLM_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'k' }, { fetch: f as any })
    expect((await collect(llm.chat(msgs))).join('')).toBe('クロード')
    expect(bodyOf(f)).toMatchObject({ system: 'sys', messages: [{ role: 'user', content: 'hi' }] })
    expect(f.mock.calls[0][1].headers['x-api-key']).toBe('k')
  })
  it('Gemini: parts のテキストを拾い、assistant は model に変換', async () => {
    const f = mockFetch(() => streamResponse(sse({ candidates: [{ content: { parts: [{ text: 'G' }, { text: 'M' }] } }] })))
    const llm = createLLM({ LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'k' }, { fetch: f as any })
    expect((await collect(llm.chat([...msgs, { role: 'assistant', content: 'x' }]))).join('')).toBe('GM')
    expect(bodyOf(f).contents.map((c: any) => c.role)).toEqual(['user', 'model'])
    expect(f.mock.calls[0][0]).toContain('streamGenerateContent?alt=sse')
  })
  it('Workers AI: バインディング(env.AI)のストリームを読む', async () => {
    const ai = { run: vi.fn(async () => streamResponse(sse({ response: 'W' }, { response: 'AI' }, '[DONE]')).body) }
    const llm = createLLM({ LLM_PROVIDER: 'workersai' }, { ai })
    expect((await collect(llm.chat(msgs))).join('')).toBe('WAI')
    expect(ai.run).toHaveBeenCalledWith('@cf/ibm-granite/granite-4.0-h-micro', expect.objectContaining({ stream: true }))
  })
  it('API キーが無いときは、どの環境変数が必要か分かるエラー', async () => {
    const llm = createLLM({ LLM_PROVIDER: 'openai' }, { fetch: vi.fn() as any })
    await expect(collect(llm.chat(msgs))).rejects.toThrow('OPENAI_API_KEY')
  })
  it('HTTP エラーは本文つきで投げる', async () => {
    const f = mockFetch(() => new Response('bad key', { status: 401 }))
    const llm = createLLM({ LLM_PROVIDER: 'openai', OPENAI_API_KEY: 'k' }, { fetch: f as any })
    await expect(collect(llm.chat(msgs))).rejects.toThrow(/401.*bad key/)
  })
  it('不正な接続先名はエラー', () => {
    expect(() => createLLM({ LLM_PROVIDER: 'foo' })).toThrow(/LLM_PROVIDER/)
  })
})

describe('埋め込み接続先(モックの fetch)', () => {
  const json = (o: unknown) => () => new Response(JSON.stringify(o))
  it('Ollama(nomic): 用途の接頭辞を付ける', async () => {
    const f = mockFetch(json({ embeddings: [[1, 2]] }))
    expect(await createEmbedder({}, { fetch: f as any }).embed(['q'], 'query')).toEqual([[1, 2]])
    expect(bodyOf(f).input).toEqual(['search_query: q'])
  })
  it('OpenAI', async () => {
    const f = mockFetch(json({ data: [{ embedding: [3] }] }))
    expect(await createEmbedder({ EMBED_PROVIDER: 'openai', OPENAI_API_KEY: 'k' }, { fetch: f as any }).embed(['a'], 'document')).toEqual([[3]])
  })
  it('Gemini: 用途(RETRIEVAL_QUERY / DOCUMENT)を切り替える', async () => {
    const f = mockFetch(json({ embeddings: [{ values: [4] }] }))
    await createEmbedder({ EMBED_PROVIDER: 'gemini', GEMINI_API_KEY: 'k' }, { fetch: f as any }).embed(['a'], 'query')
    expect(bodyOf(f).requests[0].taskType).toBe('RETRIEVAL_QUERY')
  })
  it('Workers AI(バインディング)', async () => {
    const ai = { run: vi.fn(async () => ({ data: [[5]] })) }
    expect(await createEmbedder({ EMBED_PROVIDER: 'workersai' }, { ai }).embed(['a'], 'document')).toEqual([[5]])
  })
  it('Anthropic は埋め込みに使えない(理由つきのエラー)', () => {
    expect(() => createEmbedder({ EMBED_PROVIDER: 'anthropic' })).toThrow(/埋め込み API がありません/)
  })
})
