import type { ClientModule } from 'claude-code'

import { WIDTH, drawCat } from './cat-art'

// 画面側で動く部分。自分のタイマーでコマを進め、猫を左から右へ走らせる。
type State = { tick: number }

const TICK_MS = 100

const CatRun: ClientModule<Record<string, never>, State> = (_props, surface) => {
  if (surface.state === undefined) {
    surface.every(TICK_MS, () => {
      // 窓を見ていない間と、動きを減らす設定の間は止めておく
      if (!surface.isWindowFocused || surface.isMotionReduced) {
        return
      }
      surface.setState({ tick: (surface.state?.tick ?? 0) + 1 })
    })
    surface.setState({ tick: 0 })
  }

  const columns = Math.max(WIDTH, surface.columns)

  if (surface.isMotionReduced) {
    return drawCat(surface.elements, 0, 0, columns)
  }

  const tick = surface.state?.tick ?? 0
  // 左端の外（-WIDTH）から右端の外まで走り抜けて、また左から出てくる
  const lap = columns + WIDTH
  const x = (tick % lap) - WIDTH

  return drawCat(surface.elements, tick, x, columns)
}

export default CatRun
