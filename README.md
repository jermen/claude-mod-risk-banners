# risk-banners

A Claude Code mod that draws the risk banner lines of a reply as colored frames
in the terminal, so a warning is not lost in a long answer.

Markdown has no color. Claude writes each banner as a plain blockquote line, and
this mod redraws that line as a rounded frame with the frame and all of its words
in the color of the level.

| Line in the reply       | Drawn as         |
| ----------------------- | ---------------- |
| `> 🛑 **STOP: …**`      | red `#ff4d4f`    |
| `> 🔺 **HOLD: …**`      | red `#ff4d4f`    |
| `> ⚠️ **WARNING: …**`   | amber `#ffb020`  |
| `> ✅ **GO: …**`        | green `#3fca6b`  |

## Install

At the prompt of a terminal session:

```
/plugin install risk-banners --marketplace jermen/claude-mod-risk-banners
```

From a shell:

```
claude plugin install risk-banners --marketplace jermen/claude-mod-risk-banners
```

Answer `y` to add the marketplace, then pick a scope. Under the user scope the
mod loads in every session started afterwards.

In the desktop app, where `/plugin` does not run: click + next to the prompt box,
then Plugins, Add marketplace with `jermen/claude-mod-risk-banners`, then Add
plugin. The frames are drawn in terminal sessions only.

## Getting Claude to write banners

The mod only draws. Claude writes the lines when its instructions say so, for
example in `CLAUDE.md`:

```markdown
## Risk banners

When a step could cause an outage, break redundancy or undo someone else's work,
write one bold blockquote line per risk, right above the question it bears on:

- `> 🛑 **STOP: …**` for a no-go
- `> 🔺 **HOLD: …**` for "not now"
- `> ⚠️ **WARNING: …**` for "allowed, but look twice"
- `> ✅ **GO: …**` for a clear yes after the checks

Leave a blank line between two banners.
```

## What to expect

- A banner is one top-level line: `>`, the emoji, then `STOP:`, `HOLD:`,
  `WARNING:` or `GO:`. The bold marks are optional. The older HOLD form
  `> ⏸️ **HOLD: …**` is still read and drawn like the new one.
- A banner inside a list or a code fence is left as written.
- While a reply is streaming the line shows as a quote. It becomes a frame once
  the reply is complete.
- Only the terminal draws frames. The desktop and mobile apps keep the quote.
- The stored reply and `/copy` keep the original markdown.
- WARNING is drawn with the narrow glyph `⚠`. Terminals and tmux disagree on the
  width of its emoji form, which would bend the frame.
- HOLD and STOP share the red; the icon and the word tell them apart.

## Changing the colors

The colors and icons are the `LEVELS` table at the top of `hooks/register.tsx`.

## Development

```
claude plugin validate .
claude plugin test .
```

Written against Claude Code 2.1.341, tested on 2.1.353.
