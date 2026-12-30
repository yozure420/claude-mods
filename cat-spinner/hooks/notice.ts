// 考え中の行に出る、エンジンからの知らせ（「Compacting conversation」など）を日本語にする辞書。
// 辞書にない知らせは英語のまま返す（知らせを隠したり、変な訳にしたりしないため）。

type Rule = [RegExp, (m: RegExpMatchArray) => string]

const RULES: readonly Rule[] = [
  [/^compacting( conversation)?$/i, () => '会話を要約しています'],
  [
    /^retrying in (\d+)\s*s(?:econds?)?\s*[·(\-–]*\s*attempt (\d+)\s*\/\s*(\d+)\)?$/i,
    m => `再試行しています（${m[1]} 秒後、${m[2]}/${m[3]} 回目）`,
  ],
  [/^retrying in (\d+)\s*s(?:econds?)?$/i, m => `再試行しています（${m[1]} 秒後）`],
  [/^retrying$/i, () => '再試行しています'],
  [/^waiting for permission$/i, () => '許可を待っています'],
  [/^(interrupting|stopping)$/i, () => '中断しています'],
]

/** 知らせを日本語にする。辞書になければそのまま返す */
export function translateNotice(message: string): string {
  // 末尾の「…」「...」は訳す前に外す（エンジンが後ろに付け直す）
  const text = message.trim().replace(/(…|\.{3})$/, '').trim()

  for (const [pattern, render] of RULES) {
    const m = text.match(pattern)

    if (m) {
      return render(m)
    }
  }

  return message
}
