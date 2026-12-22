import type { Chunk } from '../types'

const MAX_CHARS = 500

/**
 * Markdown を「見出しごと」に分け、長い節は段落の区切りでさらに分ける。
 * 出典として「文書名・見出し」を残すため、固定長で機械的に切らない。
 */
export function chunkMarkdown(doc: string, markdown: string): Chunk[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let title = doc.replace(/\.md$/, '')
  const sections: { heading: string; body: string[] }[] = [{ heading: '(概要)', body: [] }]
  for (const line of lines) {
    const h1 = /^#\s+(.+)/.exec(line)
    const h2 = /^#{2,3}\s+(.+)/.exec(line)
    if (h1 && !/^##/.test(line)) title = h1[1].trim()
    else if (h2) sections.push({ heading: h2[1].trim(), body: [] })
    else sections[sections.length - 1].body.push(line)
  }
  const chunks: Chunk[] = []
  for (const s of sections) {
    const text = s.body.join('\n').trim()
    if (!text) continue
    splitLong(text).forEach((part, i, all) => {
      chunks.push({
        id: `${doc}#${chunks.length}`,
        doc,
        title,
        section: all.length > 1 ? `${s.heading}(${i + 1}/${all.length})` : s.heading,
        text: part,
      })
    })
  }
  return chunks
}

function splitLong(text: string): string[] {
  if (text.length <= MAX_CHARS) return [text]
  const parts: string[] = []
  let cur = ''
  for (const para of text.split(/\n(?=- |\d+\. )|\n\n/)) {
    if (cur && (cur + '\n' + para).length > MAX_CHARS) {
      parts.push(cur)
      cur = para
    } else cur = cur ? cur + '\n' + para : para
  }
  if (cur) parts.push(cur)
  return parts
}

/** 埋め込みに渡す文字列。見出しを前に付けて、検索の手がかりを増やす。 */
export function embeddingText(c: Chunk): string {
  return `${c.title} / ${c.section}\n${c.text}`
}
