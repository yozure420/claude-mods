import { COLORS, WIDTH, idleArt, runArt } from './cat-art'

// ターミナル以外で使う、動く SVG のとらさん。
// アプリでクラウドのセッションを開くと Client（画面側で動く部品）が描かれないので、
// 画像の中の CSS で動かす。
// CSS が効かない画面では、opacity="0" のコマが隠れたままになり、止まった 1 コマが残る。
const HEIGHT = 12

/** 走る道の長さ（ドット）。考え中の文字の左に、1 行の高さで置く */
const TRACK = 48

function rects(art: readonly string[]): string {
  let out = ''

  art.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ch = row[x]!
      let end = x + 1
      while (row[end] === ch) end++
      if (COLORS[ch]) {
        out += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${COLORS[ch]}"/>`
      }
      x = end
    }
  })

  return out
}

const svg = (width: number, dot: number, css: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width * dot}" height="${HEIGHT * dot}" ` +
  `viewBox="0 0 ${width} ${HEIGHT}" shape-rendering="crispEdges"><style>${css}` +
  `@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>`

const frame = (name: string, art: readonly string[], isBase = false) =>
  `<g class="${name}"${isBase ? '' : ' opacity="0"'}>${rects(art)}</g>`

/** ふだんのとらさん。8 秒で 1 周し、2 回まばたきして、しっぽを 2 回振る */
export const IDLE_SVG = svg(
  WIDTH,
  4,
  '.a,.b,.t{animation:8s step-end infinite}' +
    '.a{animation-name:a}.b{animation-name:b}.t{animation-name:t}' +
    '@keyframes a{0%{opacity:1}30%{opacity:0}32.5%{opacity:1}60%{opacity:0}65%{opacity:1}70%{opacity:0}75%{opacity:1}80%{opacity:0}82.5%{opacity:1}}' +
    '@keyframes b{0%{opacity:0}30%{opacity:1}32.5%{opacity:0}80%{opacity:1}82.5%{opacity:0}}' +
    '@keyframes t{0%{opacity:0}60%{opacity:1}65%{opacity:0}70%{opacity:1}75%{opacity:0}}',
  frame('a', idleArt({ isBlinking: false, isTailUp: false }), true) +
    frame('b', idleArt({ isBlinking: true, isTailUp: false })) +
    frame('t', idleArt({ isBlinking: false, isTailUp: true })),
)

/** 走るとらさん。左の外から右の外まで走り抜けて、また左から出てくる */
export const RUN_SVG = svg(
  TRACK,
  1.5,
  '.r{animation:r 4s linear infinite}.p,.q{animation:.4s step-end infinite}' +
    '.p{animation-name:p}.q{animation-name:q}' +
    `@keyframes r{from{transform:translateX(-${WIDTH}px)}to{transform:translateX(${TRACK}px)}}` +
    '@keyframes p{0%{opacity:1}50%{opacity:0}}@keyframes q{0%{opacity:0}50%{opacity:1}}',
  `<g class="r">${frame('p', runArt(0), true)}${frame('q', runArt(2))}</g>`,
)
