import { existsSync, readFileSync } from 'node:fs'

/** .env を読む(依存を増やさないための最小実装)。既にある環境変数は上書きしない。 */
export function loadDotEnv(path = '.env'): void {
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (m && !m[1].startsWith('#') && process.env[m[1]] === undefined && m[2] !== '') process.env[m[1]] = m[2]
  }
}
