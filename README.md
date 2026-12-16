# practiscore-skills

Claude Code skills for [PractiScore](https://practiscore.com), packaged as a plugin named `practiscore`. Each skill lives in `skills/<skill-name>/SKILL.md`.

## Requirements

- [Claude Code](https://claude.com/claude-code) (CLI or the desktop Code tab) with plugin support.
- A PractiScore account, signed in to practiscore.com in your Chrome browser.
- The [Claude in Chrome](https://claude.com/chrome) browser extension, connected to Claude Code. The skills read your PractiScore dashboard through your signed-in browser session.
- The Google Calendar connector, enabled for your Claude account. Needed by `match-calendar` to create and update events.

## Install

In Claude Code (CLI or the desktop Code tab):

```
/plugin marketplace add bentastic27/practiscore-skills
/plugin install practiscore@practiscore-skills
```

Update later with `/plugin marketplace update practiscore-skills`.

## Skills

- **match-calendar**: copies upcoming PractiScore matches into Google Calendar as all-day events with registration links and a configurable reminder (default: popup at 9:00 AM the day before). Needs Claude in Chrome and the Google Calendar connector (see Requirements).

## Adding a skill

Create `skills/<skill-name>/SKILL.md` with `name` and `description` frontmatter, then commit. It is invoked as `practiscore:<skill-name>`.
