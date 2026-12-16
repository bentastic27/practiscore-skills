# practiscore-skills

Skills for [PractiScore](https://practiscore.com), packaged as a Claude Code plugin named `practiscore`. Each skill lives in `skills/<skill-name>/SKILL.md`, the open Agent Skills format that several other tools also read (see [Other harnesses](#other-harnesses)).

## Requirements

- An agent harness that supports Agent Skills ([Claude Code](https://claude.com/claude-code) is the tested one).
- A PractiScore account, signed in to practiscore.com in a browser the agent can drive. In Claude Code that is the [Claude in Chrome](https://claude.com/chrome) extension.
- Google Calendar access the agent can write to. In Claude Code that is the Google Calendar connector.

The skills are written against Claude Code's tool names. Other harnesses need an equivalent signed-in browser tool and calendar tool, otherwise the skill stops and says what is missing.

## Install

In Claude Code (CLI or the desktop Code tab):

```
/plugin marketplace add bentastic27/practiscore-skills
/plugin install practiscore@practiscore-skills
```

Update later with `/plugin marketplace update practiscore-skills`.

## Other harnesses

The `SKILL.md` format is shared, so the same folder can be dropped into other tools. Only Claude Code has been tested. The folders below come from each vendor's docs and may change.

```bash
git clone https://github.com/bentastic27/practiscore-skills ~/src/practiscore-skills
ln -s ~/src/practiscore-skills/skills/match-calendar <skills-folder>/match-calendar
```

| Harness | `<skills-folder>` | Docs |
| --- | --- | --- |
| OpenAI Codex | `~/.agents/skills` (user) or `.agents/skills` (repo) | [Codex skills](https://developers.openai.com/codex/skills) |
| Google Antigravity | `~/.gemini/config/skills` (global) or `.agents/skills` (workspace) | [Antigravity skills](https://antigravity.google/docs/skills) |
| Gemini CLI | `.gemini/skills` (workspace); see docs for the user folder | [Gemini CLI skills](https://geminicli.com/docs/cli/skills/) |
| Cursor | `~/.agents/skills` (user) or `.cursor/skills`, `.agents/skills` (project) | [Cursor skills](https://cursor.com/docs/skills) |

**ChatGPT:** zip the skill folder (`cd skills && zip -r match-calendar.zip match-calendar`), then in ChatGPT choose Skills, Create, Upload from your computer. See [Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt). Whether ChatGPT can drive a signed-in PractiScore session and write to Google Calendar depends on your plan and connectors, so `match-calendar` may not work there.

## Skills

- **match-calendar**: copies upcoming PractiScore matches into Google Calendar as all-day events with registration links and a configurable reminder (default: popup at 9:00 AM the day before). Needs Claude in Chrome and the Google Calendar connector (see Requirements).

## Adding a skill

Create `skills/<skill-name>/SKILL.md` with `name` and `description` frontmatter, then commit. It is invoked as `practiscore:<skill-name>`.
