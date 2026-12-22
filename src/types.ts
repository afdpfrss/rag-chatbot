export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** 回答を生成する LLM。トークンを少しずつ返す(ストリーミング)。 */
export interface LLM {
  readonly id: string
  chat(messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<string>
}

/** 文章をベクトルにする埋め込みモデル。 */
export interface Embedder {
  readonly id: string
  embed(texts: string[], kind: 'query' | 'document'): Promise<number[][]>
}

export interface Chunk {
  id: string
  doc: string // ファイル名(出典)
  title: string // 文書のタイトル
  section: string // 見出し(該当箇所)
  text: string
}

export interface IndexedChunk extends Chunk {
  embedding: number[]
}

export interface SearchHit {
  chunk: Chunk
  score: number
}

/** ベクトルの保存先。Node ではファイル、Cloudflare では Vectorize + D1。 */
export interface VectorStore {
  /** 取り込み時に書いた埋め込みモデルの ID(検索時に一致を確認する) */
  embedderId(): Promise<string | null>
  /** query は言葉の一致(ハイブリッド検索)に使う。使わない保存先は無視してよい */
  search(embedding: number[], topK: number, query?: string): Promise<SearchHit[]>
  list(): Promise<{ doc: string; title: string; chunks: number }[]>
}

export interface Source {
  n: number
  doc: string
  title: string
  section: string
  score: number
  excerpt: string
  /** 命令のように見える文を含み、モデルに渡す前に除去した */
  suspicious: boolean
}
