import type { ClientModule } from 'claude-code'

import { WIDTH, drawArt, idleArt } from './cat-art'
import type { Pose } from './cat-art'

// 入力欄の上に常駐しているとらさん。ときどきまばたきして、しっぽを振る。
type State = { tick: number }

const TICK_MS = 200

// 40 コマ（8 秒）で 1 周：
//   0 コマ目と 20 コマ目でまばたき、24〜31 コマ目でしっぽを 2 回振る
const CYCLE = 40

export function poseAt(tick: number): Pose {
  const t = ((tick % CYCLE) + CYCLE) % CYCLE

  return {
    isBlinking: t === 0 || t === 20,
    isTailUp: t >= 24 && t < 32 && Math.floor((t - 24) / 2) % 2 === 0,
  }
}

const ToraIdle: ClientModule<Record<string, never>, State> = (_props, surface) => {
  if (surface.state === undefined) {
    surface.every(TICK_MS, () => {
      // 窓を見ていない間と、動きを減らす設定の間は止めておく
      if (!surface.isWindowFocused || surface.isMotionReduced) {
        return
      }
      surface.setState({ tick: (surface.state?.tick ?? 0) + 1 })
    })
    // 0 コマ目はまばたきなので、目を開けた 1 コマ目から始める
    surface.setState({ tick: 1 })
  }

  const pose = surface.isMotionReduced
    ? { isBlinking: false, isTailUp: false }
    : poseAt(surface.state?.tick ?? 1)

  return drawArt(surface.elements, idleArt(pose), 0, WIDTH)
}

export default ToraIdle
