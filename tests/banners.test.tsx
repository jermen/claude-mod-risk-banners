import { expect, test } from 'claude-code/testing'

const REPLY = [
  '> 🛑 **STOP: restarting `etcd-2` breaks quorum — 1 of 3 members would be left.**',
  '',
  '> ⚠️ **WARNING: the apply reverts 2 hand-made deny rules.**',
  '> 🔺 **HOLD: the backup is still running, 62 % of 245 GB done.**',
  '',
  '> ⏸️ **HOLD: the older form is still read.**',
  '',
  'Plan:',
  '',
  '- `> 🛑 **STOP: …**` in a list stays as written',
  '',
  '```text',
  '> ✅ **GO: stays as written inside a code fence**',
  '```',
  '',
  '> ✅ **GO: MR !45 is approvable.**',
].join('\n')

const MESSAGE = {
  plugin: 'risk-banners',
  component: 'AssistantMessage',
  requestId: 'reply-1',
} as const

const FENCE = {
  plugin: 'risk-banners',
  component: 'CodeBlock',
  surface: 'terminal',
} as const

test('banner lines become fences on the terminal, and only there', async ($, on) => {
  // Stands for the engine: it records the text the mod passed down.
  const seen: Record<string, string> = {}

  on('ui.render', { component: 'AssistantMessage' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    seen[e.surface] = e.props.text

    return <Text>engine</Text>
  })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      ...MESSAGE,
      surface,
      props: { text: REPLY, isFirstOfReply: true },
    })

    // The engine's own drawing is kept: the bullet and the reply's markdown.
    expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
    await ui.unmount()
  }

  expect(seen.desktop).toBe(REPLY)

  const drawn = seen.terminal ?? ''

  expect(drawn).toContain(
    '```riskbanner\n🛑 STOP: restarting `etcd-2` breaks quorum — 1 of 3 members would be left.\n```',
  )
  expect(drawn).toContain(
    '```riskbanner\n⚠ WARNING: the apply reverts 2 hand-made deny rules.\n```',
  )
  expect(drawn).toContain(
    '```riskbanner\n🔺 HOLD: the backup is still running, 62 % of 245 GB done.\n```',
  )
  expect(drawn).toContain('```riskbanner\n🔺 HOLD: the older form is still read.\n```')
  expect(drawn).toContain('```riskbanner\n✅ GO: MR !45 is approvable.\n```')
  // A banner quoted in a list or inside a code fence is left as written.
  expect(drawn).toContain('- `> 🛑 **STOP: …**` in a list stays as written')
  expect(drawn).toContain(
    '```text\n> ✅ **GO: stays as written inside a code fence**\n```',
  )
  expect(drawn.split('```riskbanner').length - 1).toBe(5)
})

test('a reply without a banner goes to the engine untouched', async ($, on) => {
  let seen = ''

  on('ui.render', { component: 'AssistantMessage' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    seen = e.props.text

    return <Text>engine</Text>
  })

  const text = 'Done.\n\n> a plain quote: STOP means nothing here'
  const ui = await $.ui.mount({
    ...MESSAGE,
    surface: 'terminal',
    props: { text, isFirstOfReply: true },
  })

  expect(seen).toBe(text)
  await ui.unmount()
})

test('each level draws a frame and words in its own color', async $ => {
  const levels = [
    ['🛑 STOP: restarting `etcd-2` breaks quorum', '#ff4d4f', /STOP: restarting etcd-2 breaks quorum/],
    ['🔺 HOLD: the backup is still running', '#ff4d4f', /HOLD: the backup is still running/],
    ['⚠ WARNING: 2 deny rules go away', '#ffb020', /WARNING: 2 deny rules go away/],
    ['✅ GO: all 5 pre-checks passed', '#3fca6b', /GO: all 5 pre-checks passed/],
  ] as const

  for (const [source, color, words] of levels) {
    const ui = await $.ui.mount({
      ...FENCE,
      props: { language: 'riskbanner', source, isClosed: true },
    })
    const box = await ui.find({ type: 'Box' })
    const text = await ui.find({ type: 'Text', text: words })

    expect(box?.props).toMatchObject({ borderStyle: 'round', borderColor: color })
    expect(text?.props).toMatchObject({ color })
    await ui.unmount()
  }
})

test('a fence that is not one banner line stays a code block', async ($, on) => {
  on('ui.render', { component: 'CodeBlock' }, ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  for (const props of [
    { language: 'riskbanner', source: '', isClosed: false },
    { language: 'riskbanner', source: 'just some text', isClosed: true },
    { language: 'bash', source: 'echo STOP: nothing', isClosed: true },
  ]) {
    const ui = await $.ui.mount({ ...FENCE, props })

    expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
    expect(await ui.find({ type: 'Box' })).toBeUndefined()
    await ui.unmount()
  }
})
