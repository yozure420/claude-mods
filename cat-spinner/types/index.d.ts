/** とらさんのセリフ。`id` は言った時刻で、消すときに取り違えないための目印 */
export type Said = { line: string; id: number }

declare module 'claude-code' {
  interface PluginState {
    'cat-spinner': {
      /** 話しかけられたときのセリフ。考え中はスピナー、終わったら入力欄の上に少し残る */
      bubble: Shaped<Said | null>
      /** /tora でとらさんをしまっているか */
      isHidden: boolean
      /** 今のターンの数。考え中のひと言を、同じターンのあいだ同じにする */
      turnSeed: number
    }
  }
}
