// data/index.json(EMBED_PROVIDER=workersai で作ったもの)を、Cloudflare に投入するファイルに変換する
//   data/cloudflare/chunks.sql      → wrangler d1 execute rag-chatbot --remote --file=...
//   data/cloudflare/vectors.ndjson  → wrangler vectorize insert rag-chatbot --file=...
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import type { IndexFile } from '../src/core/store'

const index = JSON.parse(await readFile('data/index.json', 'utf8')) as IndexFile
const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const sql = [
  'DROP TABLE IF EXISTS chunks;',
  'DROP TABLE IF EXISTS meta;',
  'CREATE TABLE chunks (id TEXT PRIMARY KEY, doc TEXT, title TEXT, section TEXT, text TEXT);',
  'CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);',
  `INSERT INTO meta VALUES ('embedder', ${q(index.embedder)});`,
  ...index.chunks.map((c, i) => `INSERT INTO chunks VALUES (${q('c' + i)}, ${q(c.doc)}, ${q(c.title)}, ${q(c.section)}, ${q(c.text)});`),
].join('\n')
const vectors = index.chunks.map((c, i) => JSON.stringify({ id: 'c' + i, values: c.embedding })).join('\n')
await mkdir('data/cloudflare', { recursive: true })
await writeFile('data/cloudflare/chunks.sql', sql)
await writeFile('data/cloudflare/vectors.ndjson', vectors)
console.log(`${index.chunks.length} 件を data/cloudflare/ に出力しました(次元数 ${index.chunks[0].embedding.length})`)
