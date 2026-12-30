import type { RenderElement } from 'claude-code'

// とらさんのドット絵。1 文字が 1 ドットで、縦 2 ドットを 1 行（▀ ▄）に詰めて描く。
export const WIDTH = 16
export const ROWS = 6

export type Pose = { isBlinking: boolean; isTailUp: boolean }

export const COLORS: Record<string, string> = {
  g: '#5a3412', // ふち
  h: '#f39a3c', // 茶トラ
  i: '#c8641e', // しま
  j: '#1a1a1a', // 目
  k: '#fff3e0', // 白い毛
  l: '#ff8fa3', // 鼻
}

const BODY: readonly string[] = [
  '.........g.....g',
  '.........gg...gg',
  '.........ghihihg',
  'g........ghjhjhg',
  'gh.......gkklkkg',
  '.gh.ggggggkkkkg.',
  '..gghhihhihhhg..',
  '...ghhihhihhhg..',
  '...gkkkkkkkkkg..',
  '...ggggggggggg..',
]

// 足をそろえたコマと、開いたコマ。交互に出して走らせる
const LEGS_IN: readonly string[] = ['.....ghgghg.....', '.....gg..gg.....']
const LEGS_OUT: readonly string[] = ['...ghg....ghg...', '...gg......gg...']

// しっぽを上げたときの、左端 3 ドットぶん（上から 7 行）
const TAIL_UP: readonly string[] = ['...', '.g.', 'gh.', 'gh.', 'gh.', '.gh', '..g']

/** 立っているとらさん */
export function idleArt(pose: Pose): readonly string[] {
  return [...BODY, ...LEGS_OUT].map((row, y) => {
    const eyes = pose.isBlinking ? row.replaceAll('j', 'g') : row
    const tail = pose.isTailUp ? TAIL_UP[y] : undefined

    return tail === undefined ? eyes : tail + eyes.slice(3)
  })
}

type Props = Record<string, unknown>
type Elements = {
  Box: (props: any) => RenderElement
  Text: (props: any) => RenderElement
}

/** 絵を左から `x` の位置に描く。`columns` の外にはみ出したぶんは切る */
export function drawArt(
  elements: Elements,
  art: readonly string[],
  x: number,
  columns: number,
): RenderElement {
  const { Box, Text } = elements
  const from = Math.max(0, x)
  const to = Math.min(columns, x + WIDTH)
  const lines: RenderElement[] = []

  for (let y = 0; y < ROWS * 2; y += 2) {
    const runs: { text: string; props: Props }[] = []

    for (let c = from; c < to; c++) {
      const top = COLORS[art[y]?.[c - x] ?? '.']
      const bottom = COLORS[art[y + 1]?.[c - x] ?? '.']
      const text = top ? (top === bottom ? '█' : '▀') : bottom ? '▄' : ' '
      const props: Props = {}
      if (top || bottom) props.color = top ?? bottom
      if (top && bottom && top !== bottom) props.backgroundColor = bottom

      const last = runs.at(-1)
      if (last && last.props.color === props.color && last.props.backgroundColor === props.backgroundColor) {
        last.text += text
      } else {
        runs.push({ text, props })
      }
    }

    lines.push(
      <Box flexDirection="row" height={1}>
        {from > 0 && <Text>{' '.repeat(Math.min(from, columns))}</Text>}
        {runs.map(run => (
          <Text {...run.props}>{run.text}</Text>
        ))}
        {runs.length === 0 && <Text> </Text>}
      </Box>,
    )
  }

  return (
    <Box mono flexDirection="column">
      {lines}
    </Box>
  )
}

/** 走っているとらさんの、`tick` 番目のコマの絵 */
export function runArt(tick: number): readonly string[] {
  return [...BODY, ...(Math.floor(tick / 2) % 2 === 0 ? LEGS_IN : LEGS_OUT)]
}

/** 走っているとらさんを描く */
export function drawCat(elements: Elements, tick: number, x: number, columns: number): RenderElement {
  return drawArt(elements, runArt(tick), x, columns)
}
