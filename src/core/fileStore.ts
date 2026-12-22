import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { MemoryVectorStore, type IndexFile } from './store'

export async function saveIndex(path: string, index: IndexFile): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, JSON.stringify(index))
}

export async function loadIndexStore(path: string): Promise<MemoryVectorStore> {
  let raw: string
  try {
    raw = await readFile(path, 'utf8')
  } catch {
    throw new Error(`索引ファイル ${path} がありません。先に npm run ingest を実行してください`)
  }
  return new MemoryVectorStore(JSON.parse(raw) as IndexFile)
}
