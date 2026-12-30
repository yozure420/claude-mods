import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Said } from '../types'
import { ROWS, WIDTH } from './cat-art'
import { IDLE_SVG, RUN_SVG } from './cat-svg'
import { translateNotice } from './notice'
import { NAME, TORA_VOICE, isChatOnly, isTalkingTo, pickLine, seedOf, spinnerLine } from './tora'

// 猫は、スピナーの行の幅いっぱい（右にパネルがあれば、その手前まで）を走る。
// 幅は画面側の部品が自分の広さ（surface.columns）から決める。
const TRACK = '100%'

// 話しかけた本人の入力だけに反応する（通知やほかのエージェントからは反応しない）
const FROM_PERSON = new Set(['composer', 'bridge', 'sdk'])

// ターンが終わってから、入力欄の上でセリフを残しておく時間
const LINGER_MS = 10_000

// /tora で引っ込めたかどうかを、セッションをまたいで覚えておくキー
const HIDDEN_KEY = 'tora-hidden'

const bubble = atom({ plugin: 'cat-spinner', key: 'bubble' } as const, null, {
  shape: 'said-1',
})
const isHidden = atom({ plugin: 'cat-spinner', key: 'isHidden' } as const, false)
// 今のターンの数。考え中のひと言を、同じターンのあいだ同じにするのに使う
const turnSeed = atom({ plugin: 'cat-spinner', key: 'turnSeed' } as const, 0)

const ORANGE = '#f39a3c'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'tora',
      description: '入力欄の上のとらさんを出す・しまう（アプリでは作業中だけ走ります）',
    })
    const hidden = (await $.store.get(HIDDEN_KEY)) === true
    await update($, isHidden, () => hidden)

    return next(e)
  })

  on('command.run', { command: 'tora' }, async $ => {
    const hidden = !(await read($, isHidden))
    await update($, isHidden, () => hidden)
    await $.store.set(HIDDEN_KEY, hidden)

    return {
      text: hidden
        ? `${NAME}をしまいました。/tora でまた出てきます。`
        : `${NAME}が出てきました。（アプリでは作業中だけ走ります）`,
    }
  })

  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta || !FROM_PERSON.has(e.origin.kind)) {
      return next(e)
    }
    if (e.attachments || !isTalkingTo(e.text)) {
      // 話しかけていない新しいプロンプトでは、前のセリフを片付ける
      await update($, bubble, () => null)

      return next(e)
    }

    // プロンプトはそのまま Claude に送り、このターンのあいだスピナーの猫がしゃべる。
    // 短い雑談なら気分のセリフ、用件のついでなら仕事のセリフ。
    const isChat = isChatOnly(e.text)
    const said: Said = {
      line: pickLine(e.text, Math.random(), !isChat),
      id: await $.clock.now(),
    }
    await update($, bubble, () => said)

    // 雑談のときだけ、Claude にもとらさんとして返事してもらう（指示は Claude にだけ見える）
    return next(isChat ? { ...e, context: [...(e.context ?? []), TORA_VOICE] } : e)
  })

  on('turn.start', async ($, e, next) => {
    // サブエージェントのターンでは変えない（本体のスピナーの言葉がぶれないように）
    if (e.agentId === undefined) {
      await update($, turnSeed, () => seedOf(e.turnId))
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    // セリフはすぐ消さず、入力欄の上のとらさんの横に少し残す
    const said = await read($, bubble)

    if (said !== null) {
      $.clock.after(LINGER_MS, () => {
        void update($, bubble, now => (now?.id === said.id ? null : now))
      })
    }

    return next(e)
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    // 「Sauteing…」の英単語を、とらさんのひと言に差し替える。
    // エンジンが「Compacting」などの知らせを出しているとき（message）は、日本語に訳して出す。
    // 経過時間やトークン数などの行は、猫の下にそのまま残す。
    const seed = await read($, turnSeed)
    const said = await read($, bubble)
    // ターミナル以外にはセリフを出す行がないので、話しかけられたときはひと言の代わりにセリフを出す
    const word =
      said !== null && e.surface !== 'terminal'
        ? `${NAME}「${said.line}」`
        : spinnerLine(e.props.mode, seed)
    const engine = await next(
      e.props.message === null
        ? { ...e, props: { ...e.props, word } }
        : { ...e, props: { ...e.props, message: translateNotice(e.props.message) } },
    )

    if (e.surface === 'terminal') {
      const { Box, Client, Text } = $.ui.resolve(e)

      return (
        <Box flexDirection="column">
          {said !== null && (
            <Text color={ORANGE} wrap="truncate">
              {NAME}「{said.line}」
            </Text>
          )}
          <Client key="cat" module="./cat-client.tsx" width={TRACK} height={ROWS} props={{}} />
          {engine}
        </Box>
      )
    }

    if (e.surface === 'desktop' || e.surface === 'vscode') {
      // アプリの作業中の表示は 1 行ぶんの高さしかないので、小さい猫を文字の左に並べる
      const { Box, Svg } = $.ui.resolve(e)

      return (
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Box flexShrink={0}>
            <Svg source={RUN_SVG} alt="走るとらさん" />
          </Box>
          <Box flexGrow={1}>{engine}</Box>
        </Box>
      )
    }

    return engine
  })

  // 考え中でないあいだ、入力欄の上にとらさんが常駐する。
  // 考え中はスピナーで走っているので、ここからは引っ込む（2 匹にならないように）。
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const isQuiet =
      // アプリはここに出すものを枠で囲むので、作業中に走る猫だけにする
      e.surface === 'desktop' ||
      e.props.hasSurvey ||
      e.props.isWorking ||
      e.props.maxRows < ROWS ||
      (await read($, isHidden))

    if (isQuiet) {
      return next(e)
    }

    const said = await read($, bubble)

    if (e.surface === 'terminal' || e.surface === 'vscode') {
      const { Box, Text } = $.ui.resolve(e)
      let cat
      if (e.surface === 'terminal') {
        const { Client } = $.ui.resolve(e)
        cat = <Client key="tora" module="./tora-idle.tsx" width={WIDTH} height={ROWS} props={{}} />
      } else {
        const { Svg } = $.ui.resolve(e)
        cat = <Svg source={IDLE_SVG} alt="とらさん" />
      }

      return (
        <Box flexDirection="row" alignItems="center">
          {cat}
          {said !== null && (
            <Box marginLeft={1} borderStyle="round" borderColor={ORANGE} paddingX={1}>
              <Text>{said.line}</Text>
            </Box>
          )}
        </Box>
      )
    }

    // スマホは画面が狭いので、セリフがあるときだけ 1 行で出す
    if (said !== null) {
      const { Text } = $.ui.resolve(e)

      return (
        <Text color={ORANGE}>
          {NAME}「{said.line}」
        </Text>
      )
    }

    return next(e)
  })
}
