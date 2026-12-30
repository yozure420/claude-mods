/** モデルへの問い合わせ1回ぶんの記録 */
export type Entry = {
  /** 記録した時刻（ミリ秒） */
  at: number
  /** 何をしたか（`Bash: npm test`、ツールを呼ばなければ `返答`） */
  label: string
  /** サブエージェントの問い合わせなら true */
  isSubagent: boolean
  /** 入力トークン（キャッシュの読み書きを含む） */
  input: number
  /** 出力トークン */
  output: number
}

export type Totals = { input: number; output: number; steps: number }

export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

/** 残りの表示に使う数字 */
export type Remaining = {
  /** 会話で今使っているトークン（まだ分からなければ null） */
  contextTokens: number | null
  /** 会話の上限 */
  contextWindow: number
  /** プランの枠（サブスクリプション以外では空） */
  limits: Limit[]
}

declare module 'claude-code' {
  interface PluginState {
    'token-meter': {
      entries: Shaped<Entry[]>
      requestTotal: Totals
      sessionTotal: Totals
      remaining: Shaped<Remaining | null>
    }
  }
}
