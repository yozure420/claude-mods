// とらさん（スピナーの猫）に話しかけられたときの判定とセリフ選び。
// エンジンに触らない、ただの関数だけを置く。

export const NAME = 'とらさん'

/** 雑談のときに Claude に添える指示。画面には出ず、Claude だけが読む */
export const TORA_VOICE = [
  'このメッセージは、ユーザーが画面の茶トラ猫「とらさん」に話しかけた雑談です。',
  'この返事だけは、とらさん本人として答えてください。',
  'とらさんは親分肌の江戸っ子の猫で、一人称は「おいら」、口調は「〜だぜ」「〜じゃねえか」「てやんでえ」のような江戸弁です。',
  '返事は短く 1〜2 文にし、ツールは使わず、作業の提案もしないでください。',
].join('\n')

export type Mood = 'praise' | 'food' | 'greet' | 'sleep' | 'plain'

/** プロンプトに「とらさん」が入っていれば、話しかけたとみなす */
export function isTalkingTo(text: string): boolean {
  return text.includes(NAME)
}

// 「〜して」「直して」のような、Claude への依頼に見える言葉
const REQUEST = /して|しろ|やって|直|作|書いて|調べ|教えて|ほしい|ください|お願い|頼む|実装|修正|確認/

/** これより長い文は、雑談ではなく用件とみなす */
export const CHAT_MAX_CHARS = 20

/**
 * 用件ではなく、とらさんへの雑談だけのプロンプトか（セリフの選び方が変わる）。
 * 「とらさん」を含み、短く（20 文字以内）、依頼の言葉がないもの。
 */
export function isChatOnly(text: string): boolean {
  const trimmed = text.trim()

  return (
    isTalkingTo(trimmed) &&
    Array.from(trimmed).length <= CHAT_MAX_CHARS &&
    !REQUEST.test(trimmed) &&
    !trimmed.includes('\n')
  )
}

const MOODS: readonly [Mood, RegExp][] = [
  ['food', /ごはん|ご飯|おやつ|ちゅーる|チュール|えさ|餌|さかな|魚|おなか|お腹/],
  ['praise', /えらい|偉い|かわいい|可愛い|すき|好き|いい子|天才|かっこいい|すごい/],
  ['sleep', /おやすみ|ねむ|眠/],
  ['greet', /おはよ|こんにちは|こんばんは|やあ|よう|ただいま|元気|げんき|ゲンキ/],
]

/** 話しかけた言葉から、とらさんの気分を決める */
export function moodOf(text: string): Mood {
  return MOODS.find(([, words]) => words.test(text))?.[0] ?? 'plain'
}

// とらさんは親分肌の江戸っ子。一人称は「おいら」。
const LINES: Record<Mood, readonly string[]> = {
  food: ['メシか！ ありがてえ', 'おっ、気が利くねえ', '腹が減っちゃ戦はできねえってな'],
  praise: ['へっ、よせやい照れるじゃねえか', 'あたぼうよ', 'べらぼうめ、くすぐってえや'],
  sleep: ['おう、ゆっくり休みな', 'また明日な、達者でな', 'ふぁ〜…おいらも寝るとするか'],
  greet: ['おう、元気でやってるかい', 'よっ、今日もいい日和だねえ', 'おうよ、ぴんぴんしてらあ'],
  plain: ['おう、呼んだかい', 'なんでえなんでえ', 'あいよ、ここにいるぜ', '用があるなら言ってみな'],
}

// Claude に用件を頼んだときに、走りながら言うセリフ
const WORKING: readonly string[] = ['合点承知！', '任せときな！', 'いっちょやってやるか！']

/**
 * セリフを 1 つ選ぶ。`random` は 0 以上 1 未満の数（テストでは固定する）。
 * 用件のついでに話しかけられたときは、気分がふつうなら仕事のセリフにする。
 */
export function pickLine(text: string, random: number, isWorking = false): string {
  const mood = moodOf(text)
  const lines = isWorking && mood === 'plain' ? WORKING : LINES[mood]
  const i = Math.min(lines.length - 1, Math.floor(random * lines.length))

  return lines[i]!
}

// ---- 考え中のスピナーの行（英単語のかわりに出す、とらさんのひと言） ----

export type SpinnerMode = 'requesting' | 'responding' | 'thinking' | 'tool-input' | 'tool-use'

const TOOLS: readonly string[] = ['ちょいと道具を借りるぜ', 'いま手を動かしてるとこだ', 'おいらに任せときな']

const SPINNER_LINES: Record<SpinnerMode, readonly string[]> = {
  thinking: ['うーん、考えてるとこだぜ', 'ちょいと頭ひねってらあ', 'てやんでえ、ここが思案のしどころよ'],
  'tool-use': TOOLS,
  'tool-input': TOOLS,
  responding: ['いま書いてるとこだ、待ってな', 'もうひと息だぜ', 'さらさらっと書いちまうぜ'],
  requesting: ['ひとっ走り聞いてくらあ', 'ちょいと待ってな', 'すぐ戻るぜ'],
}

/** ターンの id から、そのターンのあいだ変わらない数を作る */
export function seedOf(turnId: string): number {
  let h = 0

  for (const ch of turnId) {
    h = (h * 31 + ch.charCodeAt(0)) >>> 0
  }

  return h
}

/**
 * 考え中の行に出すひと言。同じターン・同じ状態のあいだは同じセリフになる。
 * `seed` はターンごとの数（seedOf）。
 */
export function spinnerLine(mode: SpinnerMode, seed: number): string {
  const lines = SPINNER_LINES[mode]

  return `${NAME}：${lines[seed % lines.length]!}`
}
