import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { chunkMarkdown } from '../src/core/chunk'

describe('chunkMarkdown', () => {
  const md = '# 規程\n\n導入文\n\n## 勤務時間\n9時から18時。\n\n## 休日\n土日。'
  it('見出しごとに分け、文書名・タイトル・見出しを残す', () => {
    const cs = chunkMarkdown('a.md', md)
    expect(cs.map((c) => c.section)).toEqual(['(概要)', '勤務時間', '休日'])
    expect(cs[1]).toMatchObject({ doc: 'a.md', title: '規程', text: '9時から18時。' })
  })
  it('空の節は作らない', () => {
    expect(chunkMarkdown('a.md', '# t\n## 空\n\n## 本文\nあ').map((c) => c.section)).toEqual(['本文'])
  })
  it('長い節は段落・箇条書きの区切りで分け、連番を付ける', () => {
    const long = '## 長い\n' + Array.from({ length: 30 }, (_, i) => `- 項目${i}は説明の文章がここに入ります。`).join('\n')
    const cs = chunkMarkdown('a.md', long)
    expect(cs.length).toBeGreaterThan(1)
    expect(cs[0].section).toMatch(/長い\(1\/\d+\)/)
    expect(cs.every((c) => c.text.length <= 600)).toBe(true)
  })
  it('サンプル文書10本がすべて分割でき、ID が重複しない', () => {
    const dir = 'data/docs'
    const all = readdirSync(dir).flatMap((n) => chunkMarkdown(n, readFileSync(`${dir}/${n}`, 'utf8')))
    expect(readdirSync(dir).length).toBe(10)
    expect(all.length).toBeGreaterThan(40)
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length)
  })
})
