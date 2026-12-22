import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { buildIndex } from '../src/core/ingest'
import { MemoryVectorStore, cosine } from '../src/core/store'
import { fakeEmbedder } from './helpers'

describe('cosine', () => {
  it('同じ向きは 1、直交は 0、零ベクトルは 0', () => {
    expect(cosine([1, 2], [2, 4])).toBeCloseTo(1)
    expect(cosine([1, 0], [0, 1])).toBe(0)
    expect(cosine([0, 0], [1, 1])).toBe(0)
  })
})

describe('取り込み → 検索(サンプル文書・オフラインの埋め込み)', async () => {
  const files = readdirSync('data/docs').map((name) => ({ name, content: readFileSync(`data/docs/${name}`, 'utf8') }))
  const index = await buildIndex(files, fakeEmbedder)
  const store = new MemoryVectorStore(index)
  const top = async (q: string) => {
    const [v] = await fakeEmbedder.embed([q], 'query')
    return (await store.search(v, 3, q))[0]
  }

  it('索引に埋め込みモデルの ID が残る', async () => {
    expect(await store.embedderId()).toBe('fake:bigram-256')
  })
  it.each([
    ['在宅勤務は週に何日までできますか?', '04-テレワーク規程.md'],
    ['出張の宿泊費の上限は?', '03-経費精算.md'],
    ['加湿器のE4エラーの意味は?', '07-製品マニュアル-加湿器うるおい.md'],
    ['返金は1万円を超えたら誰の承認が必要?', '09-問い合わせ対応マニュアル.md'],
    ['パスワードは何文字以上?', '05-情報セキュリティ.md'],
  ])('「%s」の1位は %s', async (q, doc) => {
    expect((await top(q)).chunk.doc).toBe(doc)
  })
  it('無関係な質問は、関連する質問よりスコアが低い', async () => {
    expect((await top('今日の天気は?')).score).toBeLessThan((await top('出張の宿泊費の上限は?')).score)
  })
  it('文書一覧は10本', async () => {
    expect((await store.list()).length).toBe(10)
  })
})
