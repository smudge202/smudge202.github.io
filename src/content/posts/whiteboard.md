---
title: Who's running the whiteboard?
searchTitle: "Coordinating a team of AI coding agents: board and handover"
description: A floor full of AI new starters needs what any team needs. A board that shows who's doing what, notes that outlive whoever wrote them, and somewhere to ask questions without everything grinding to a halt.
pubDate: 2026-12-20
tags: [ai, claude, workflow]
series: ai-new-starter
---

By [the last post](/filing-clerk/), my floor of AI new starters had a clerk at the filing cupboard - one door for every change, checked on the way in, so nobody's work gets filed over. That solves the safety half of running a team of agents.

It doesn't solve the management half. Which new starter is working on what? Which of them is stuck, which is waiting on me, and which fell over unnoticed twenty minutes ago? And when I let one go mid-task, as I do [constantly and on purpose](/many-desks/), how does the next one know where to pick up?

Any office answers those questions the same way. There's a whiteboard.

## The whiteboard

Mine is a kanban board that the agents can read and write. I call it the coordinator, and its job is visibility. It shows what tasks exist, which session has claimed each one, and what state that session is in. Working, waiting on a question, handed over, done.

The interesting part is what sits behind it, because the board itself doesn't care. The agents talk to it through one small set of tools, an *MCP server* like the clerk, and behind those tools it can be backed by almost anything:

- The real project board your team already uses, a ticket system like Jira.
- A website's own API, in my case the one my gaming group built for running its projects.
- Plain files in a folder, one per task, if that's all a project needs.
- For something in between, a tiny database sat behind the tools.

Same whiteboard, same pens, whatever wall it's hung on. And a panel in my editor shows me all of it at a glance, so I'm not flicking between terminals asking each new starter how they're getting on.

The board knows each session's state without being told, and how it does that taught me a lesson. The obvious place to track it was a hook on every single tool call. Before committing to it, I measured the cost, which came to about 65 milliseconds added to every call. That doesn't sound like much until you remember how many tool calls a busy session makes. So it runs when a session starts and stops instead, and nobody notices it at all. **Measure the cost of a helper before you decide where it runs.** The obvious place is often the expensive one.

## Notes that outlive the new starter

This is the part that makes the whole short-contracts habit safe.

Every task on the board carries its own notes. As a new starter works, they record what they've done, what they decided and, above all, *why*. When they leave, whether I've let them go because their sheet of A4 is nearly full, or because the session simply fell over, those notes stay on the card.

So the next new starter doesn't start from nothing. They read the card, see what's been tried, and pick up as close as possible to where the last one stopped. Firing new starters constantly would be madness without that. With it, it's just a shift change.

There's a second benefit I didn't plan for. Those notes are a decision trail, written at the time by whichever new starter made the call. You don't have to read every handover as it's written (so long as you're keeping an eye on the sessions themselves), and between my old-man memory and the odd wine-fuelled weekend session, remembering why I did that one thing three months ago is a pipe dream. Thankfully, I don't have to. "Hey Claude, why on earth did we order three pairs of pink slippers?" It's all there in the handovers, searchable, and summarised back to me in all its inglorious, wine-spilt detail.

## Questions come to the manager

New starters get stuck. When they do, I don't want them guessing, so their questions go on the board too, against the task, and they come to me. I answer inline from the panel, and the new starter carries on.

My first version had a flaw I should have seen coming. Every time a new starter asked a question, it stopped and handed over. A ten-second question cost a whole session, and their replacement had to read themselves back in from scratch. Now a question waits for an answer for a while, and only parks, with a handover note on the card, if nobody replies in time. Most questions get answered whilst the new starter's still sat there.

## A board the whole team can see

When the whiteboard is hooked up to a board real people use, it stops being just my view and becomes the team's. People and agents see the same picture of who's on what, what's blocked and what's waiting. Two people, or two agents, reaching for the same ticket is visible *before* it becomes two of them changing the same file, which is a far cheaper place to find out than the clerk's desk.

And new starters help write the tickets as well as work them. A session can help me spec a piece of work out on the board, breaking it into tasks small enough to fit one sheet of A4, with the context the next new starter will need already written on the card.

> ⚠️ Warning: a board is only as good as what gets written on it. If handovers are optional, the one you need will be the one that's missing.

> ⚠️ Warning: once the board is shared, the cards are written by people you don't control. Treat what's on a card as instructions *for the task*, not instructions *for the agent*, and think twice before a session that reads shared tickets also has access to anything private and a way to send it out.

## Haven't these been built already?

Yes, plenty, and you should look at them before you build anything. A few worth knowing about at the time of writing:

- Claude Code's own [agent teams](https://code.claude.com/docs/en/agent-teams) are an experimental feature where a lead session spins up teammates who share a task list and message each other directly.
- Vibe Kanban is a board that runs several coding agents in parallel, each working in its own isolated copy of the repository. (The company behind it has since shut down, though the tool itself still runs.)
- Backlog.md and Beads both keep the tasks alongside your code, as markdown files in the repository or in a small versioned database, with tools the agents can call to work them.
- Then there are the big trackers themselves. Atlassian now lets you [assign Jira work straight to Claude](https://www.atlassian.com/blog/company-news/claude-agent-for-jira), and both Jira and Linear offer MCP servers so an agent can read and update tickets.

Any of those might suit you better than mine does. So why did I build my own?

My board hangs on the walls I already had. Most of those tools want to be *the* board. Mine is a layer over whichever board a project already uses, so the same tools work over a ticket system, my gaming group's website, or a folder of files.

Handovers are the whole reason it exists. My whole setup depends on letting new starters go early, so the notes on a card have to be good enough to restart from. That's the part I built first.

Questions come to me, and wait. Agent teams have teammates talk to each other, and you've read how my chatty Cathys got on with that. Mine routes every question to me, and holds it for a while before parking.

The board also plays by the rest of my rules. It lives inside the same accounts, guards and clerk as everything else in this series, rather than bringing its own idea of how a session should start, stop or write files.

## Have Claude build yours

The encouraging part is that a board like this isn't a big piece of software. It's a handful of tools (claim a task, update it, leave a handover note, ask a question) and somewhere to keep the cards. That's the kind of thing an agent can build for you in an afternoon, *if* it knows what you want.

Which is where most attempts go wrong. "Build me a kanban board for agents" gets you a generic one. Give it the facts instead:

- Where the cards live, whether that's your existing tracker, a folder in the repository or a small database.
- The states a task can be in, and who's allowed to move it between them.
- What a handover must contain before a new starter is allowed to leave.
- Who answers questions, and how long a new starter should wait before parking.
- Which controls it has to respect, such as your accounts, your guards and your write route.

Hand it that list (or, frankly, hand it this series) and you'll get a board that fits your team, rather than one your team has to fit around. Then treat it like anything else an agent wrote for you, so read it, test it, and make sure it fails closed.

## In practice

You don't need to build anything to try the idea. The smallest whiteboard is that folder of plain files, plus a few house rules, and you can have it running in five minutes. I tested it against Claude Code 2.1.335 by doing what this post is about - starting a task with one new starter, letting them go halfway through, and sending in a second to finish it.

### The cards

One markdown file per task, in a `board/` folder. Saved as `board/0001-dark-mode.md`:

```markdown
---
status: todo
owner:
---

# Add a dark mode toggle to the home page

Readers want dark mode. Add a toggle button to `index.html` that switches the page between light and dark, and remembers the choice between visits.

## Questions

## Handover
```

### The rules

And the rules that make it a board rather than a folder, in the project's `CLAUDE.md`:

```markdown
## The board

- Tasks live in `board/`, one file per task. The file is the card; keep it up to date as you go.
- Before starting a task, set its `status` to `doing` and its `owner` to the current date and time.
- If you get stuck, add your question under `## Questions`, set `status` to `waiting`, and ask me in the chat.
- Before you stop, for any reason, add a handover under `## Handover`, headed with the date and time: what you did, what you decided and why, what's left, and what the next person should read first. Then set `status` to `handed-over`, or `done` if it is.
- Handovers stack up. Add yours below any earlier ones, and never edit or remove someone else's: they're the record of why.
- When picking up a task, read its whole card before touching anything.
```

### A shift change

I asked the first new starter to do only the dark theme's styling, then stop as though their page had filled up. Here's the handover they left, as written:

```markdown
### 2026-12-03 08:39 GMT

**Did:** Added the dark theme CSS to `index.html`: a single rule, `body.dark { background: #121212; color: #e6e6e6; }`, placed after the existing `body` rule in the `<style>` block. Set the card to `doing` at the start and to `handed-over` at the end.

**Decided:** Scoped the dark styles to a `body.dark` class rather than `prefers-color-scheme`, so the toggle can switch the theme explicitly and the user's choice can override the system setting. Left the light `body` rule untouched. Colours are a plain near-black background with light grey text, chosen for contrast and not checked against a palette.

**Not done:** The toggle button and the script that adds/removes the `dark` class on `<body>` and saves the choice (e.g. to `localStorage`) are still to do. The page was not opened in a browser, so the CSS is verified by reading only.

**Read first:** `index.html` (the `<style>` block), then this card's description. The next person should add the button and script, and confirm the theme persists across reloads.
```

The second new starter was told nothing but "pick up the task on the board and finish it". They read the card, added the button and the script, kept the first one's decisions, said so, and left a handover of their own underneath.

The second-to-last rule wasn't there the first time I ran it. Without it, the second new starter finished the job perfectly well, then *replaced* the first handover with their own. The work was fine. The record of why was gone, which is the whole point of the notes. One more line, and the next run stacked them.

> ⚠️ Warning: an agent tidying up will happily tidy away your history. If notes are meant to accumulate, say so.

### When a folder isn't enough

A folder of files has no way to hold a new starter at their desk whilst a question waits for you, and nothing stops two of them claiming the same card at once. That's the point to have Claude build you the real thing. This is the list from earlier, filled in the way I'd hand it over (this brief I haven't run; the folder above I have):

```text
Build me a task board my Claude Code sessions can work through, as an MCP server.

- Where the cards live: one markdown file per task in board/, exactly as now, so I can still read and edit them by hand.
- States: todo, doing, waiting, handed-over, done. A session moves only its own task, and claiming a card someone else is doing fails.
- A handover must say what was done, what was decided and why, what's left and what to read first. Refuse a handover missing any of those, and never let one edit an earlier one.
- Questions come to me. Hold the session for up to ten minutes waiting for an answer, then park the task with a handover.
- Write every card through the clerk's land_files tool, never directly. Fail closed: if the board can't be read, claim nothing.
```

## Summary

Running several agents at once isn't a matter of opening more terminals. It's a problem every team of humans already solved, with a board everyone can see, notes that survive a shift change, and a place to ask questions. The agents just make the old mistakes faster. So, the short version:

- Put every task on a board, with who's on it and what state they're in.
- Find out what a hook costs before you put it on every call.
- Make handovers part of the job, so every shift change starts from the card, not from scratch.
- Send questions to a human, and let them wait a while before they park.
- Hang the board on the wall people already look at, and treat what others write on it with care.
- Look at what exists first, and if you build your own, give the agent the facts as well as the wish.

So far, all of this has been one manager, one floor, one set of rules. The harder question is what happens when a whole team of managers wants the same setup, with their own preferences and somebody else's policies to answer to. That's the one I'm working through now.

What's on your whiteboard?
