---
name: match-calendar
description: Use when the user wants PractiScore upcoming matches added to Google Calendar as all-day events with registration links and day-before popup reminders.
---

# PractiScore matches to Google Calendar

Use this when the user asks to sync the Upcoming Events on their PractiScore dashboard into Google Calendar.

## Requirements

This skill needs two capabilities. Use whichever tools your harness provides for them.

- **A browser that is signed in to PractiScore**, with the ability to open a URL, read the page text, and run JavaScript on the page.
- **Google Calendar access** that can list, create and update events (all-day events, location, and custom reminders).

In Claude Code these are Claude in Chrome (`mcp__claude-in-chrome__*`: tabs_context_mcp, navigate, get_page_text, javascript_tool) and the Google Calendar connector (`mcp__Google_Calendar__*`: list_events, create_event, update_event). The steps below use those names. In another harness, substitute the equivalent tools. If the harness has no signed-in browser or no calendar tool, stop and tell the user what is missing instead of guessing.

## Reminder settings (ask first, default to current)

Before creating or updating anything, ask the user about the reminder using AskUserQuestion (or, in a harness without that tool, a plain question in chat). Make the first option the current default and label it "(Recommended)", so accepting it, or skipping the question, keeps today's behavior.

- Reminder method: popup (default), email, or no reminder.
- Reminder timing: 9:00 AM the day before, which is 900 minutes before midnight (default). Alternatives: 9:00 AM two days before (2340 minutes), or a custom time from the user. Convert the user's time to minutes before midnight at the start of the match day.
- Whether to apply the choice to events that already exist on the calendar or only to newly created ones (default: only new ones).

If the user gives no answer, or says to use defaults, use popup at 900 minutes with useDefaultReminders false. Use the chosen values everywhere the steps below mention reminders.

## Steps

1. Load the tools you need. In Claude Code, do it in one ToolSearch call: the Chrome core set (tabs_context_mcp, navigate, get_page_text, javascript_tool), plus the Google Calendar create_event, update_event, list_events.
2. Get a tab with tabs_context_mcp (createIfEmpty true). Navigate to https://practiscore.com/dashboard/home.
3. Read the Upcoming Events table with get_page_text for the event names and dates. Do not use the visible text for links.
4. Extract the shooter registration links with javascript_tool. Each row's anchor href has the form https://practiscore.com/<match-slug>/shooter/<hash>. Run something like:
   const rows=[...document.querySelectorAll('tr')].map(r=>[...r.querySelectorAll('a')].map(a=>a.textContent.trim().slice(0,60)+' => '+a.href).join(' | ')).filter(s=>s.includes('/shooter/')); rows.join('\n')
   Only use rows whose href contains /shooter/. Ignore /results/ links (those are past matches). Ignore club dashboard links (/clubs/.../dashboard), which are organizer pages, not registration links.
5. Check the calendar for existing entries in the match date range with list_events, matching by title and date, so nothing is duplicated.
6. For each upcoming match not already on the calendar, call create_event:
   - summary: "Match - " followed by the exact PractiScore event name
   - allDay: true
   - startTime: the match date at 00:00:00 (for example 2027-01-03T00:00:00)
   - endTime: the next day at 00:00:00 (for example 2027-01-04T00:00:00)
   - location: the full shooter registration URL
   - overrideReminders: [{"method": "popup", "minutes": 900}], and useDefaultReminders: false. 900 minutes before midnight is 9:00 AM the day before.
7. If an event already exists, use update_event to fix its title, location, or reminders rather than creating a duplicate.
8. Report back: how many events were created or updated, their dates, and any event that had no shooter link on the dashboard (flag these instead of guessing a URL).

## Notes
- Calendar field names in step 6 (allDay, startTime, overrideReminders, useDefaultReminders, notificationLevel) are the Google Calendar connector's. If your calendar tool names them differently, map them one to one and keep the same values.
- Events are all-day, so the reminder fires at 9:00 AM the day before. A match happening tomorrow with a reminder time already past will not fire.
- Set notificationLevel to NONE on update_event when only fixing details, so no attendee emails go out. These events normally have no attendees.
- Do not invent or edit shooter hashes. Use only the hrefs the page provides.
- Close any tab you opened when finished.
