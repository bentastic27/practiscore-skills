---
name: match-search
description: Use when the user wants to find upcoming PractiScore matches within a given drive time of a place, optionally filtered by match type (USPSA, IDPA, Steel Challenge, etc.) and by month, date range, weekdays or specific dates, returned as a table with registration links. Runs in the user's own browser through a browser extension (Claude in Chrome in Claude Code), never a built-in or headless browser.
---

# Find PractiScore matches within a drive

Use this when the user asks something like "USPSA matches within 2 hours of Lansing in March", "steel matches on Saturdays near 48823 this spring", or "anything within 90 minutes on Jan 16 or 17".

PractiScore's Find a Match page (https://practiscore.com/search/matches) is backed by an Algolia index. `search.js` in this skill's folder queries that index through the page's own search widget, works out road drive times, looks up club names, and writes a markdown table into the page for you to read back.

## Requirements

This skill has the same browser requirement as `match-calendar`. Use whichever tools your harness provides for it.

- **A browser extension that drives the user's own desktop browser** (their real profile), with the ability to open a URL, read the page text, and run JavaScript in the page (with top-level `await`). No PractiScore sign-in is needed.
- Outbound requests from the page to two free OpenStreetMap services: **Nominatim** (turns the starting place into coordinates) and the **OSRM demo router** (drive times). Both receive the starting coordinates. Tell the user this once, and suggest a city or ZIP rather than a street address if they gave their home address.

### Only the user's own browser

PractiScore's search page sits behind a Cloudflare bot check. The user's real browser profile passes it by itself; other browsers get stuck on it. So:

- **Do not use a built-in, embedded, headless or sandboxed browser**, even if the harness prefers one by default. Do not try one first and do not fall back to one.
- Do not fetch practiscore.com with a web-fetch tool, curl, or any other HTTP client. They are blocked by the same check.
- If the harness has no extension-driven browser, or it reports that no browser is connected, stop and tell the user what is missing. Do not switch to another kind of browser.

In Claude Code the extension is Claude in Chrome (`mcp__claude-in-chrome__*`: tabs_context_mcp, navigate, get_page_text, javascript_tool, computer, tabs_close_mcp), and the steps below use those names. Do not use the Claude desktop app's built-in browser (`mcp__Claude_Browser__*`, including `preview_start` and `browser_batch`). If the Claude in Chrome tools are missing or not connected, point the user to https://claude.com/chrome. In another harness, substitute its equivalent extension tools.

## 1. Get the search parameters

Take what the user already said; ask only for what is missing, in one AskUserQuestion round (or one plain question in harnesses without it). The starting place is the only required input. If the user asked for USPSA or Hit Factor, add the USPSA / Hit Factor question from step 4 to the same round.

| Parameter | Default if not given | Becomes in `P` |
| --- | --- | --- |
| Starting place (city, ZIP, or address) | none: ask | `origin` (`lat`, `lng`, short `label`) |
| Maximum drive | 2 hours | `maxDriveMinutes` |
| Match type(s) | every type | `types` (exact PractiScore values, see step 4) |
| When | today through 60 days from today | `dateFrom`, `dateTo`, `weekdays`, `dates` |

Turning "when" into dates (use today's date; dates are the match's local date):
- A month ("in March"): first to last day of the next March that has not ended.
- A range ("Feb 10 to Mar 5", "this spring", "next 6 weeks"): `dateFrom` / `dateTo`.
- Days of the week ("weekends", "Saturdays only"): `weekdays`, 0 = Sunday through 6 = Saturday, together with a range (default range above).
- Specific days ("Jan 16 or 17", "the 3 Saturdays after Christmas"): list them in `dates`, and set `dateFrom` / `dateTo` to the earliest and latest of them.

## 2. Open the search page

1. Load the browser extension's tools. In Claude Code, one ToolSearch call: `select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__get_page_text,mcp__claude-in-chrome__javascript_tool,mcp__claude-in-chrome__computer,mcp__claude-in-chrome__tabs_close_mcp`. Never the built-in browser's tools (see "Only the user's own browser").
2. Get a tab (tabs_context_mcp with createIfEmpty true) and navigate to https://practiscore.com/search/matches.
3. Wait about 5 seconds, then check that the widget loaded: run `!!(window.search && window.search.helper)` with javascript_tool. If it is false and get_page_text shows "Performing security verification", wait and check again twice. If it is still stuck behind a "Verify you are human" checkbox, do not click it: ask the user to complete it in that tab, then continue.

## 3. Geocode the starting place

If you do not already know the place's coordinates reliably, run in the page:

```js
const j = await (await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent('PLACE'))).json();
j[0] ? [j[0].lat, j[0].lon, j[0].display_name].join(' | ') : 'not found';
```

Check that `display_name` is the place the user meant (right state and country). If it is not, or nothing is found, ask the user to be more specific. Use a short label such as "Lansing, MI" for `origin.label`.

## 4. Match types

`types` must hold PractiScore's exact Match Type values (case and punctuation matter). The most common ones: `USPSA`, `IDPA`, `Hit Factor`, `Steel Challenge: Default`, `Steel Challenge: Blank`, `Time Plus`, `Time Plus (Points)`, `NRL22`, `Long Range Rifle`, `IPSC: Handgun`, `GPA`, `Action Steel`, `Rimfire Challenge Match`, `PCSL 2-GUN`, `PCSL 1-GUN`, `ICORE`, `Bullseye`, `NRA Action`, `SASS: Cowboy Action`, `USPSA MultiGun`, `3-Gun`, `3GN Multigun`, `Run and Gun`.

Clubs pick the type themselves, so one discipline is often spread over several values. Say in your reply which values you searched.

**USPSA and Hit Factor: ask.** `USPSA` matches are sanctioned by USPSA. `Hit Factor` matches are usually the same sport run without the sanction (the club doesn't pay USPSA dues), so many shooters want both. When the user asks for either one, ask whether to include the other. For a USPSA request: "Include Hit Factor matches too? They're usually the same sport, just not USPSA-sanctioned, so they don't count for classification." Options: "USPSA and Hit Factor (Recommended)" or "USPSA only". Do the same the other way round for a Hit Factor request. If the user already answered this, or there is no way to ask, search both and say so.

Include these close relatives without asking:
- Steel Challenge: `Steel Challenge: Default` and `Steel Challenge: Blank`.
- IDPA: `IDPA` and `IDPA Classifier`.
- NRL22: `NRL22` and `NRL22 (2023)`.
- Multigun / 3-gun: `USPSA MultiGun`, `3-Gun`, `3GN Multigun`, `IASC - Multigun`, `PCSL 2-GUN`.
- Cowboy: every value starting with `SASS:`.

If the script answers `UNKNOWN TYPES: ...`, it lists close matches from the live list. Pick from those (or read `window.__psKnownTypes` in chunks for the full list) and run it again. That answer does not change the page, so there is no need to reload first.

## 5. Run the search

1. Read `search.js` from this skill's folder.
2. Replace only the `P = { ... }` block with the user's values, keeping the rest of the file exactly as it is, and run the whole file with javascript_tool.
3. It returns one line:
   - `OK: N matches written to the page ...`: read the table with get_page_text. Its first line states the search that ran and whether drive times are routed or estimated.
   - `UNKNOWN TYPES: ...`: see step 4.
   - An error saying the widget is not loaded: go back to step 2.
4. Running it replaces the page's contents. For another search (different type or dates), navigate to the search page again first.

The JavaScript tool's return value is cut off at roughly 1,000 characters, which is why the script writes the table into the page instead of returning it. Do not try to return the rows directly.

## 6. Reply

Show the table as the script wrote it: Date, Day, Club, Match, City/State, Type, Drive, Registration, Link. Registration is `Open`, `Closed` (the match director closed it, or the close date has passed), or `Opens <date> <day> <time>` with the opening time in the match's local time zone. Link goes to `https://practiscore.com/<match-slug>/register`. Default order is by date; re-sort or group if the user asked (by drive time, by club, by month). Then add:

- One line restating the search: start, max drive, types searched, dates.
- If there are no rows, say so and suggest one change that would widen the search (longer drive, adjacent types, wider dates).
- If drive times are marked `~`, say OSRM could not be reached and those are straight-line estimates (distance x 1.25 at 55 mph).
- If any registration opens soon (within about two weeks), point it out, since popular matches fill fast.
- A note on any row whose club says "(from slug)" (club page could not be read).
- For a very long table (more than about 40 rows), show the first 40 and ask whether to narrow the search or see the rest.

Close the tab you opened.

## Notes

- Drive times come from the OSRM public demo server: free-flow car routing with no traffic, a little optimistic for rush hour. The script first narrows candidates by straight-line radius (75 mph x hours + 10 miles), which never excludes anything a real route would include.
- Date filters use the match's start date. A multi-day match that starts before `dateFrom` is not listed even if it runs into the range. The Date column shows the whole span (for example `2027-01-03 to 2027-01-04`) and Day shows both ends.
- State names are normalized to two-letter codes for US states. City is as the organizer typed it.
- The club name comes from the club page title. Do not invent club names; leave the "(from slug)" fallback in place.
- Do not register the user for anything. This skill only finds matches. To put matches they have registered for on their calendar, use the `match-calendar` skill.
