/** 公開デモの乱用対策(Workers 用)。D1 で「IP ごとの1日の回数」と「全体の1日の回数」を数える。無料で使える仕組みだけ。 */
import type { MiddlewareHandler } from 'hono'

interface Db {
  prepare(sql: string): { bind(...v: unknown[]): { all<T>(): Promise<{ results: T[] }> } }
}

export const LIMIT_MESSAGE = '本日のデモの上限に達しました。明日またお試しください(無料枠で公開しているため回数を制限しています)。'

export interface DemoLimits {
  maxQuestion: number
  perIpPerDay: number
  totalPerDay: number
}

export function demoLimits(env: Record<string, unknown>): DemoLimits {
  return {
    maxQuestion: Number(env.DEMO_MAX_QUESTION ?? 200),
    perIpPerDay: Number(env.DEMO_PER_IP_PER_DAY ?? 15),
    totalPerDay: Number(env.DEMO_TOTAL_PER_DAY ?? 300),
  }
}

/** 1回数えて、その日の合計を返す。キーは「日付 + IP(ハッシュ)」。IP の生の値は保存しない。 */
async function bump(db: Db, key: string): Promise<number> {
  await db.prepare('CREATE TABLE IF NOT EXISTS demo_usage (k TEXT PRIMARY KEY, n INTEGER NOT NULL)').bind().all()
  const r = await db
    .prepare('INSERT INTO demo_usage (k, n) VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n')
    .bind(key)
    .all<{ n: number }>()
  return r.results[0].n
}

async function sha(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function demoLimitMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    if (c.req.method !== 'POST') return next()
    const env = c.env as Record<string, unknown>
    const lim = demoLimits(env)
    const body = await c.req.raw.clone().json().catch(() => null)
    const q = typeof body?.question === 'string' ? body.question.trim() : ''
    if (q.length > lim.maxQuestion) return c.json({ error: `デモでは質問は${lim.maxQuestion}文字までです` }, 400)
    if (!q) return next() // 空の質問は本体が 400 を返す(回数に数えない)
    const day = new Date().toISOString().slice(0, 10)
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
    const db = env.DB as Db
    const total = await bump(db, `${day}:all`)
    if (total > lim.totalPerDay) return c.json({ error: LIMIT_MESSAGE, limit: true }, 429)
    const mine = await bump(db, `${day}:ip:${await sha(ip)}`)
    if (mine > lim.perIpPerDay) return c.json({ error: LIMIT_MESSAGE, limit: true }, 429)
    return next()
  }
}

/** Workers AI の無料枠(1日あたり)を超えたときのエラーを、上限メッセージに置き換える。 */
export function friendlyAiError(e: unknown): Error {
  const m = (e as Error)?.message ?? String(e)
  return /daily free allocation|4006|neurons|rate limit|429/i.test(m) ? new Error(LIMIT_MESSAGE) : (e as Error)
}
