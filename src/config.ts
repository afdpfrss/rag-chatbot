export type Env = Record<string, string | undefined>

export interface Settings {
  topK: number
  minScore: number
}

export function settingsFrom(env: Env): Settings {
  return {
    topK: Number(env.TOP_K ?? 4),
    minScore: Number(env.MIN_SCORE ?? 0.5),
  }
}
