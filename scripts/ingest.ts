import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { loadDotEnv } from '../src/env'
import { createEmbedder } from '../src/providers'
import { buildIndex } from '../src/core/ingest'
import { saveIndex } from '../src/core/fileStore'

loadDotEnv()
const dir = resolve(process.argv[2] ?? 'data/docs')
const out = resolve(process.env.INDEX_PATH ?? 'data/index.json')
const names = (await readdir(dir)).filter((n) => n.endsWith('.md')).sort()
const files = await Promise.all(names.map(async (name) => ({ name, content: await readFile(join(dir, name), 'utf8') })))
const embedder = createEmbedder(process.env)
console.log(`${files.length} 本の文書を取り込みます(埋め込み: ${embedder.id})`)
const index = await buildIndex(files, embedder)
await saveIndex(out, index)
console.log(`${index.chunks.length} 件に分割し、${out} に保存しました`)
