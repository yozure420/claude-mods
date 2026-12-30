import { expect, test } from 'claude-code/testing'

import { ROWS, WIDTH, idleArt } from './cat-art'

test('どのポーズも 16×12 ドットで、まばたきとしっぽで絵が変わる', () => {
  const poses = [false, true].flatMap(isBlinking =>
    [false, true].map(isTailUp => idleArt({ isBlinking, isTailUp })),
  )
  for (const art of poses) {
    expect(art.length).toBe(ROWS * 2)
    for (const row of art) expect(row.length).toBe(WIDTH)
  }
  expect(new Set(poses.map(p => p.join('|'))).size).toBe(4)
})

test('入力欄の上のとらさんは、ターミナルと VS Code だけに出る', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'cat-spinner',
      component: 'AbovePrompt',
      surface,
      props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 10 }, view: {} },
    } as any)
    const cat =
      surface === 'terminal'
        ? await ui.find({ type: 'Client' })
        : await ui.find({ type: 'Svg' })
    expect(cat !== undefined).toBe(surface === 'terminal' || surface === 'vscode')
    await ui.unmount()
  }
})

test('作業中は、とらさんが走る', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
    const ui = await $.ui.mount({
      plugin: 'cat-spinner',
      component: 'Spinner',
      surface,
      props: { word: 'Working', message: null, mode: 'thinking' },
    } as any)
    expect(await ui.find({ type: surface === 'terminal' ? 'Client' : 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /engine/ })).toBeDefined()
    await ui.unmount()
  }
})
