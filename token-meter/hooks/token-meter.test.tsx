import { expect, test } from 'claude-code/testing'

test('会話の残りとプランの枠を、日本時間でどの画面にも出す', async ($, on) => {
  on('session.measure', () => ({ changed: [] }) as any)
  await ($ as any).session.measure({
    context: { tokens: 250_000, window: 1_000_000 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 45, resetsAt: '2026-12-30T13:50:00Z' }],
  })
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'token-meter',
      component: 'Pane',
      requestId: 'token-meter',
      surface,
      props: { title: 'トークン', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
    })
    expect(await ui.find({ type: 'Text', text: /残り 750.0k \/ 1.0M（25% 使用）/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /5時間枠  45% 使用・12\/30 22:50/ })).toBeDefined()
    await ui.unmount()
  }
})

test('時差の設定で時刻が変わる', { options: { utc_offset_hours: 0 } }, async ($, on) => {
  on('session.measure', () => ({ changed: [] }) as any)
  await ($ as any).session.measure({
    context: { tokens: 250_000, window: 1_000_000 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 45, resetsAt: '2026-12-30T13:50:00Z' }],
  })
  const ui = await $.ui.mount({
    plugin: 'token-meter',
    component: 'Pane',
    requestId: 'token-meter',
    surface: 'terminal',
    props: { title: 'トークン', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  expect(await ui.find({ type: 'Text', text: /12\/30 13:50/ })).toBeDefined()
  await ui.unmount()
})
