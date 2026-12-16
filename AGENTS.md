# AGENTS.md

Notes for agents working on this repository: a set of PractiScore skills in the open Agent Skills format, packaged as the Claude Code plugin `practiscore`.

## Layout

- `skills/<skill-name>/SKILL.md`: one folder per skill, with `name` and `description` frontmatter. Helper files (such as `skills/match-search/search.js`) sit next to it and are referred to as "in this skill's folder".
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: plugin and marketplace metadata.
- `README.md`: user-facing docs.

When you add or change a skill:
- Bump `version` in `plugin.json` (patch for wording or fixes, minor for a new skill), so installed copies see an update.
- For a new skill, add it to the README's Skills list and add its `ln -s` line under Other harnesses.

## Write skills harness-neutral

Other users run these skills in Codex, Gemini CLI, Cursor and similar tools, so keep the language open:

- Describe each requirement as a capability ("a browser extension that drives the user's own desktop browser", "calendar access that can create and update events"), then say "Use whichever tools your harness provides."
- Give Claude Code's tool names as the worked example ("In Claude Code that is Claude in Chrome (`mcp__claude-in-chrome__*`: ...)"), and tell other harnesses to substitute their equivalents. The steps may use the Claude Code names.
- If a required capability is missing, the skill stops and tells the user what is missing. It does not guess or improvise around it.
- Ask the user questions with AskUserQuestion, "or a plain question in harnesses without it".

## Browser: only the user's own browser, through an extension

Every skill here drives practiscore.com, which sits behind a Cloudflare bot check. Only the user's real desktop browser profile passes it by itself. So every skill must say, in harness-neutral terms:

- Use a browser extension that drives the user's own browser (in Claude Code: Claude in Chrome).
- Never use a built-in, embedded, headless or sandboxed browser, even if the harness prefers one by default, and never fall back to one. In Claude Code that means not the desktop app's built-in browser (`mcp__Claude_Browser__*`), which reliably gets stuck on the check.
- Never fetch practiscore.com with a web-fetch tool, curl or another HTTP client; they are blocked too.
- Never click the "Verify you are human" checkbox. Ask the user to complete it in their browser, then continue.

`match-calendar` and `match-search` both follow this; copy their Requirements sections for a new skill.

## PractiScore page notes

Learned while building the current skills; check they still hold before relying on them.

- Find a Match (`/search/matches`) is Algolia InstantSearch, index `matches`. Query it through the page's own widget with `window.search.helper.searchOnce({...})` rather than calling Algolia directly (the key is a secured, page-issued key). Hits have no club name, only `club_slug`. The club name is the first ` | `-separated part of the `/clubs/<club_slug>` page title.
- Match registration page: `https://practiscore.com/<match-slug>/register`. The signed-in dashboard's upcoming events link to `/<match-slug>/shooter/<hash>` instead.
- `start_date`, `end_date`, `reg_open_date` and `reg_close_date` are wall-clock times in the match's `timezone`.
- Clubs choose the Match Type label, so one discipline is spread over several values (`USPSA` vs `Hit Factor`, which is usually unsanctioned USPSA-format shooting; `Steel Challenge: Default` vs `: Blank`).
- Claude in Chrome's `javascript_tool` cuts results off at about 1,000 characters, and blocks some output that looks like cookies or query strings. Return short status strings; write larger results into the page and read them back with `get_page_text`.

## Privacy

If a skill sends anything about the user to a third party (for example the starting location to OpenStreetMap's Nominatim and OSRM in `match-search`), the skill tells the user once and suggests the least revealing input (a city or ZIP rather than a street address).
