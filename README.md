# practiscore-skills

Claude Code skills for [PractiScore](https://practiscore.com), packaged as a plugin named `practiscore`. Each skill lives in `skills/<skill-name>/SKILL.md`.

## Install

In Claude Code (CLI or the desktop Code tab):

```
/plugin marketplace add bentastic27/practiscore-skills
/plugin install practiscore@practiscore-skills
```

Update later with `/plugin marketplace update practiscore-skills`.

## Skills

- **practiscore-match-calendar**: copies upcoming PractiScore matches into Google Calendar as all-day events with registration links and a configurable reminder (default: popup at 9:00 AM the day before). Needs Claude in Chrome signed in to PractiScore, plus the Google Calendar connector.

## Adding a skill

Create `skills/<skill-name>/SKILL.md` with `name` and `description` frontmatter, then commit. It is invoked as `practiscore:<skill-name>`.
