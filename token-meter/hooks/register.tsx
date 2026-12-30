import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Entry, Remaining, Totals } from '../types'

const PANE = 'token-meter'
const TITLE = 'トークン'
const MAX_ENTRIES = 50

const ZERO: Totals = { input: 0, output: 0, steps: 0 }

const entries = atom({ plugin: 'token-meter', key: 'entries' } as const, [], {
  shape: 'entries-1',
})
const requestTotal = atom({ plugin: 'token-meter', key: 'requestTotal' } as const, ZERO)
const sessionTotal = atom({ plugin: 'token-meter', key: 'sessionTotal' } as const, ZERO)
const remaining = atom({ plugin: 'token-meter', key: 'remaining' } as const, null, {
  shape: 'remaining-1',
})

// ---- 表示用の小さな関数 ----

/** 45200 → "45.2k"、1234567 → "1.2M" */
export function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

const pad2 = (n: number) => String(n).padStart(2, '0')

// クラウドのセッションは時計が UTC なので、マシンの時計ではなく、
// 設定 utc_offset_hours（UTC との時差、既定は日本時間の 9）で時刻を出す
const HOUR_MS = 60 * 60 * 1000
let offsetMs = 9 * HOUR_MS
const local = (ms: number) => new Date(ms + offsetMs)

function formatTime(ms: number): string {
  const d = local(ms)
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`
}

function formatReset(iso: string | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const day = local(d.getTime())
  return `・${day.getUTCMonth() + 1}/${day.getUTCDate()} ${formatTime(d.getTime())} にリセット`
}

const LIMIT_NAMES: Record<string, string> = {
  five_hour: '5時間枠',
  seven_day: '週の枠',
  spend_limit: '利用上限',
}

const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text

const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path

/** ツールの引数から、何をしたかが分かる一言を取り出す */
export function describeTool(name: string, input: unknown): string {
  const args = (input ?? {}) as Record<string, unknown>
  const pick = (key: string) => (typeof args[key] === 'string' ? (args[key] as string) : undefined)

  const path = pick('file_path') ?? pick('notebook_path') ?? pick('path')
  const detail =
    pick('command') ??
    (path !== undefined ? baseName(path) : undefined) ??
    pick('pattern') ??
    pick('url') ??
    pick('query') ??
    pick('description') ??
    pick('skill')

  const tool = name.startsWith('mcp__') ? name.split('__').slice(1).join(':') : name

  return detail ? `${tool}: ${shorten(detail.replace(/\s+/g, ' '), 40)}` : tool
}

const add = (t: Totals, input: number, output: number): Totals => ({
  input: t.input + input,
  output: t.output + output,
  steps: t.steps + 1,
})

// ---- mod 本体 ----

export const register: Register = (on, options) => {
  const hours = Number(options.utc_offset_hours ?? 9)
  offsetMs = (Number.isFinite(hours) ? hours : 9) * HOUR_MS

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'tokens',
      description: 'トークンのパネルを開く・閉じる',
    })
    void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  on('command.run', { command: 'tokens' }, async $ => {
    const open = await $.ui.panes()

    if (open.some(p => p.id === PANE)) {
      await $.ui.close({ id: PANE })
      return { text: 'トークンのパネルを閉じました。' }
    }
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'トークンのパネルを開きました。' }
  })

  // 新しい依頼が来たら「今回の依頼」の合計を0に戻す
  on('prompt.submit', async ($, e, next) => {
    // 失敗しても依頼そのものは止めない
    try {
      await update($, requestTotal, () => ZERO)
    } catch {
      // 記録できなくても先へ進める
    }
    return next(e)
  })

  // モデルへの問い合わせ1回ごとに、使ったトークンと呼んだツールを記録する
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const usage = result.usage

    if (usage) {
      const input =
        usage.input_tokens +
        (usage.cache_creation_input_tokens ?? 0) +
        (usage.cache_read_input_tokens ?? 0)
      const output = usage.output_tokens
      const label =
        result.toolUses.length === 0
          ? '返答'
          : result.toolUses.map(use => describeTool(use.name, use.input)).join('、')
      const entry: Entry = {
        at: await $.clock.now(),
        label,
        isSubagent: e.agentId !== undefined,
        input,
        output,
      }

      await update($, entries, list => [entry, ...list].slice(0, MAX_ENTRIES))
      await update($, requestTotal, t => add(t, input, output))
      await update($, sessionTotal, t => add(t, input, output))
    }

    return result
  })

  // 会話の残りとプランの枠が動いたら覚えておく
  on('session.measure', async ($, e, next) => {
    const value: Remaining = {
      contextTokens: e.context.tokens ?? null,
      contextWindow: e.context.window,
      limits: e.rateLimits.map(l => ({
        kind: l.kind,
        percentUsed: l.percentUsed,
        resetsAt: l.resetsAt,
      })),
    }
    await update($, remaining, () => value)

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const list = await read($, entries)
    const req = await read($, requestTotal)
    const all = await read($, sessionTotal)
    const rest = await read($, remaining)

    const totalLine = (name: string, t: Totals) => (
      <Text wrap="truncate">
        {`  ${name}  入力 ${formatTokens(t.input)} / 出力 ${formatTokens(t.output)}（${t.steps}回）`}
      </Text>
    )

    let contextLine = '  会話  —'
    if (rest && rest.contextTokens !== null) {
      const left = Math.max(0, rest.contextWindow - rest.contextTokens)
      const pct = Math.round((rest.contextTokens / rest.contextWindow) * 100)
      contextLine = `  会話  残り ${formatTokens(left)} / ${formatTokens(rest.contextWindow)}（${pct}% 使用）`
    }

    const limits = rest?.limits ?? []

    return (
      <Box flexDirection="column">
        <Text bold>残り</Text>
        <Text wrap="truncate">{contextLine}</Text>
        {limits.length === 0 && <Text dimColor>{'  プランの枠  —'}</Text>}
        {limits.map(l => (
          <Text wrap="truncate">
            {`  ${LIMIT_NAMES[l.kind] ?? l.kind}  ${l.percentUsed}% 使用${formatReset(l.resetsAt)}`}
          </Text>
        ))}
        <Text> </Text>
        <Text bold>合計</Text>
        {totalLine('今回の依頼', req)}
        {totalLine('セッション', all)}
        <Text> </Text>
        <Text bold>作業ごと（新しい順）</Text>
        {list.length === 0 && <Text dimColor>{'  まだありません'}</Text>}
        {list.map(entry => (
          <Box flexDirection="column">
            <Text wrap="truncate">
              {`  ${formatTime(entry.at)} ${entry.isSubagent ? '[サブ] ' : ''}${entry.label}`}
            </Text>
            <Text dimColor wrap="truncate">
              {`        入力 ${formatTokens(entry.input)} / 出力 ${formatTokens(entry.output)}`}
            </Text>
          </Box>
        ))}
      </Box>
    )
  })
}
