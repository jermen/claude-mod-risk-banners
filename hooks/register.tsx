import type { Register } from 'claude-code'

// A risk banner is written in a reply as one top-level blockquote line:
//   > 🛑 **STOP: …**   > 🔺 **HOLD: …**   > ⚠️ **WARNING: …**   > ✅ **GO: …**
// The older HOLD form `> ⏸️ **HOLD: …**` is still read.
// Markdown has no color, so the reply's text is rewritten for drawing only: each
// banner line becomes a `riskbanner` fence, and that fence is drawn as a frame.

// WARNING uses the bare glyph, without the emoji variation selector: terminals
// and tmux disagree on that pair's width, which would bend the frame. 🔺, like
// 🛑 and ✅, is an emoji by default and two cells wide everywhere.
const LEVELS = {
  STOP: { color: '#ff4d4f', icon: '🛑' },
  HOLD: { color: '#ff4d4f', icon: '🔺' },
  WARNING: { color: '#ffb020', icon: '⚠' },
  GO: { color: '#3fca6b', icon: '✅' },
} as const

type Level = keyof typeof LEVELS

type Banner = { level: Level; text: string }

const BANNER_LINE =
  /^>[ \t]*(?:🛑|🔺|⏸️?|⚠️?|✅)[ \t]*(?:\*\*)?[ \t]*(STOP|HOLD|WARNING|GO):[ \t]*(.*)$/u

const FENCE_MARK = /^ {0,3}(`{3,}|~{3,})/

const SOURCE_LINE = /(STOP|HOLD|WARNING|GO):[ \t]*(.*)$/u

const isLevel = (word: string | undefined): word is Level =>
  word !== undefined && word in LEVELS

/** The reply's text with every top-level banner line turned into a fence. */
export const toFences = (text: string): string => {
  const out: string[] = []
  let open: string | null = null
  let hasBanner = false

  for (const line of text.split('\n')) {
    const mark = FENCE_MARK.exec(line)?.[1]

    if (open !== null) {
      const isClose =
        mark !== undefined &&
        mark[0] === open[0] &&
        mark.length >= open.length &&
        line.trim() === mark

      if (isClose) {
        open = null
      }

      out.push(line)
      continue
    }

    if (mark !== undefined) {
      open = mark
      out.push(line)
      continue
    }

    const hit = BANNER_LINE.exec(line)
    const level = hit?.[1]

    if (!isLevel(level)) {
      out.push(line)
      continue
    }

    const words = (hit?.[2] ?? '').replace(/\*\*/g, '').trim()

    hasBanner = true
    out.push('', '```riskbanner', `${LEVELS[level].icon} ${level}: ${words}`, '```', '')
  }

  return hasBanner ? out.join('\n') : text
}

/** What a `riskbanner` fence holds, or null when it is not one banner line. */
export const toBanner = (source: string): Banner | null => {
  const lines = source.split('\n').filter(line => line.trim() !== '')
  const hit = lines.length === 1 ? SOURCE_LINE.exec(lines[0] ?? '') : null
  const level = hit?.[1]

  return isLevel(level) ? { level, text: (hit?.[2] ?? '').trim() } : null
}

export const register: Register = on => {
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    // Only the terminal asks for a fence's drawing: elsewhere the quote stays.
    if (e.surface !== 'terminal') {
      return next(e)
    }

    const text = toFences(e.props.text)

    return text === e.props.text
      ? next(e)
      : next({ ...e, props: { ...e.props, text } })
  })

  on(
    'ui.render',
    { component: 'CodeBlock', props: { language: 'riskbanner' } },
    ($, e, next) => {
      const banner = e.props.isClosed ? toBanner(e.props.source) : null

      if (banner === null) {
        return next(e)
      }

      const { Box, Text } = $.ui.resolve(e)
      const { color, icon } = LEVELS[banner.level]
      const parts = banner.text.split('`')
      // An odd count of backticks pairs up nothing: the words are drawn as written.
      const runs = parts.length % 2 === 1 ? parts : [banner.text]

      return (
        <Box borderStyle="round" borderColor={color} paddingX={1}>
          <Text color={color}>
            <Text weight="bold">
              {icon} {banner.level}:{' '}
            </Text>
            {runs.map((run, index) =>
              index % 2 === 1 ? run : <Text weight="bold">{run}</Text>,
            )}
          </Text>
        </Box>
      )
    },
  )
}
