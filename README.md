# bens-skills

A personal Claude Code plugin that bundles my skills. Each skill lives in `skills/<skill-name>/SKILL.md`.

## Install

In Claude Code (CLI or the desktop Code tab):

```
/plugin marketplace add bentastic27/claude-skills
/plugin install bens-skills@bentastic27
```

Update later with `/plugin marketplace update bentastic27`.

## Skills

- **practiscore-match-calendar**: copies upcoming PractiScore matches into Google Calendar as all-day events with registration links and a configurable reminder (default: popup at 9:00 AM the day before). Needs Claude in Chrome signed in to PractiScore, plus the Google Calendar connector.

## Adding a skill

Create `skills/<skill-name>/SKILL.md` with `name` and `description` frontmatter, then commit. It is invoked as `bens-skills:<skill-name>`.
