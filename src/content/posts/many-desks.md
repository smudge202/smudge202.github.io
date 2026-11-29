---
title: One manager, many desks
description: "Every AI session is a new starter, and every folder is a desk. How to give each piece of work its own notes and its own keys, share only what you mean to, and what happens when a desk needs a different employer entirely."
pubDate: 2026-12-09
tags: [ai, claude, workflow, security]
---

In [the first post](/ai-isnt-the-problem/) of this series I handed our AI new starter a notebook. In [the last one](/three-guards/) they got a receptionist, badge readers and a few bricked-up doors.

I've been talking about "the new starter" as though there's only one. There isn't.

Every session you start is a *fresh* new starter. They arrive bright-eyed and bushy-tailed, with a blank sheet of A4, ready to hang off your every word. You point them at a desk, tell them to do the job, then hand them their notice. The next session doesn't remember a word of what you told the previous one, only what got written down. Start three sessions on three projects and you've hired three new starters.

Which makes you the manager. And a manager's first real decision isn't what to tell each new starter. It's which desk to sit them at.

## Every folder is a desk

Before we hand out desks, picture the building they sit in. For now there's just one: one company, one front door, one account signed in at reception. On disk, that building is a single root folder, and every project you work on lives somewhere beneath it.

As far as the agent is concerned, the folder you start a session in is its desk. You've laid out all the company policies, project overviews, and task instructions on that desk. Some of it is true for every desk in the building, some for one department, and some for this project alone. The trick is making sure the right pages, from each of those levels, are sat there when your new starter takes a seat:

- **The company handbook.** Rules for everyone, wherever they sit. "Never print a secret" lives here.
- **The department's pages.** A *workspace*: a folder holding a group of related projects, with conventions they all share. Which test library we use. How we name things.
- **The project's pages.** One project's build, test and architecture facts, checked in alongside its code, so anyone (or any agent) that works on it gets the same rules.

Think about how a real company inducts two new starters, one joining legal and one joining marketing. On day one they sit side by side in the same "welcome to the company" session: the values, the fire exits, who to call when the laptop dies. By day two they've split off to their own departments, and from then on their inductions drift further and further apart, until one is deep in contract law and the other is learning the brand guidelines. Neither knows what the other was taught. Neither needs to. Each knows exactly what their own job requires.

That's what the levels give you. A new starter at a desk reads the handbook, their department's pages and their own project's pages, and **never** the desk next door.

The rule of thumb I use is to put each piece of guidance at the widest level where it's always true, and no wider. A house rule for one project doesn't belong in the handbook; tell me you haven't skipped segments or entire documents at your place of work because they were full of gumph that didn't apply to you. And a rule that's true everywhere doesn't belong copied into twenty projects, where nineteen of them will quietly drift out of date, or worse, somehow grow in forty different directions.

## Sharing on purpose

Each desk belongs to one project; it's private by default, and that's exactly what you want. A project for one purpose shouldn't be reading another project's conventions, let alone its data.

But sometimes two desks genuinely need the same page: a coding standard, a release checklist, a shared set of skills. The tempting move is to photocopy it onto both desks. Within a month you've got two versions, and nobody knows which one is right.

So don't photocopy it. Leave a post-it on each desk instead: "go to the filing cupboard, pull out the pink binder, read that". The page lives in exactly one place, with one owner, and every desk that needs it just points there. Fix the page in the binder once and every desk that points to it is fixed. (In practice, the post-it is a link: one folder on disk, linked into each place that needs it, rather than a copy dropped into each.)

Two things fall out of that:

- **Sharing is opt-in.** A desk only gets the binders it has a post-it for. Everything else stays private to it.
- **Where you stick the post-it sets the reach.** Put it in the handbook and every desk you've got reads the binder. Put it in one department's pages and only that department does.

## Desk-sized keys

The same goes for permissions. Each desk can carry its own list of what's allowed and what's bricked up, so one desk's new starter can be handed keys that would be far too generous anywhere else.

That's the deny rules from [the guards post](/three-guards/), applied per desk. And because a deny always beats an allow, a desk can tighten what the handbook allows, but never quietly loosen what the handbook forbids.

> ⚠️ Warning: a page that's photocopied rather than pointed to is a rule that will drift. If two desks need the same thing, give it one home.

## Remember that root folder?

Every desk so far has sat in that one building: the handbook at the top, departments beneath it, desks beneath those, all under one root folder and one account.

Now give that root folder a sibling. A second building, for a second employer.

That's my situation, and I suspect plenty of yours: an AI agent for my own projects in the evenings, and another for my job during the day, on the same computer. And what I learned the hard way is that, out of the box, they don't get two buildings. They share one.

Before AI assistants, I'd have made the case that I was pretty good at keeping work and personal projects apart, and given my polyphasic sleep patterns I even split my time between them fairly well. So you can imagine my ~~sheer panic~~ surprise when a 3am personal session couldn't find something I knew full well was there. It wasn't looking in the wrong place. It was looking as the wrong me: a tool had quietly picked up a sign-in I hadn't expected. We went from "that's weird" to "stop!" in no seconds flat, but it was the moment I stopped assuming that separate folders meant separate identities.

I had separate workspaces, separate accounts and guards on what I typed. It wasn't enough.

### What a second employer shares by default

An agent like Claude Code keeps one set of everything per *computer user*, not per account:

- **The sign-in token.** A *token* is the saved proof that you've signed in. Anything that can read it can use it.
- **History and transcripts.** Every session either employer's new starters ever ran, filed side by side.
- **Settings, add-ons and their connections,** including tools you've wired in for one employer but not the other.
- **Memory:** the notes the agent keeps about what it's learned.

Separate departments are fine within one company. Two companies sharing one building, one badge system and one filing cabinet, on the promise that nobody opens the wrong drawer, isn't separation. It's good intentions.

### Two buildings

The fix is to give each account its own *configuration directory*: the folder the agent keeps all of that in. Its own token, its own history, its own add-ons, its own memory. The work side can't read the personal token, because there's no shared file for it to read.

In Claude Code, that's a single *environment variable* (a setting the operating system hands a program when it starts) pointing each account at its own building. In shape:

```text
CLAUDE_CONFIG_DIR=…/profiles/work
CLAUDE_CONFIG_DIR=…/profiles/personal
```

And just as with desks, the folder should decide, not my caffeine-deprived 6am brain. Each account gets a *launcher*, a small command that starts the agent pointed at the right building, and that refuses to start among the other employer's desks. Everything else around the agent switches by folder too: my git identity and the key that signs my commits, and the sign-ins for the cloud and GitHub command lines. Even a plain terminal, with no launcher involved, gets the right badge for the building it's standing in.

For git, it's one line of configuration that says "anything under this folder uses that identity":

```ini
[includeIf "gitdir:…/work/"]
	path = …/work-identity.gitconfig
```

## The tools that didn't listen

This is where it got humbling. I'd built my two buildings, and a couple of things nodded politely and carried on regardless.

**The unguarded front door.** The first gap wasn't in either launcher. It was the plain command (`claude`) I'd been typing for months, which started a session with no launcher at all. I'd carefully built two buildings, two receptionists, two sets of badge readers and desks, and the next session I launched walked straight past all of it. The fix was to give the plain command a building too. Mine opens the personal one (you could just as easily pick work), so the rules apply however a session gets started. Why not just make claude refuse to run? Because I know myself. Block something I type twenty times a day and by lunchtime I'll have found a way round it.

**Where a sign-in is kept isn't who you are.** This is the one that matters most, because it fails silently. Picture every tool grabbing a badge from a key cabinet on its way in. Grab it from the wrong cabinet and nothing complains: the badge works, the doors open, every command succeeds. They're just the wrong building's doors. So these days, signing in picks the cabinet and the account together, in one step, and each launcher checks whose badge it's wearing before it starts. A badge it doesn't recognise means it doesn't start at all: the same *fail closed* rule as the guards.

> ⚠️ Warning: a tool working perfectly is not evidence it's working *as you*. Check the identity a tool reports, not just that it works. And check where each tool really keeps its sign-in: shared password stores and cached sign-ins can outlive any folder change. [check: this keeps the keyring lesson in general terms only. Happy with that?]

## Short contracts

Back to that "notice" I mentioned at the start, because it wasn't a throwaway line. I really do let my new starters go as fast as I possibly can, and it's the management habit that sounds worst out of context.

Remember the sheet of A4 from [where this series started](/ai-isnt-the-problem/)? The longer a session runs, the fuller that page gets, and once it's full the new starter rewrites it as a summary to make room. That's the moment things go awry. The rule you gave them an hour ago quietly falls out of the summary, and they carry on as though you'd never said it.

So I size the work to fit one sheet: a job small enough for one new starter to finish, start to end, before their page fills up. I've even switched off the automatic summarising, so if a page does fill, I decide what happens next rather than finding out three tasks later. When the job's done, anything worth keeping goes into the notebook (call it the exit interview), and the new starter is let go. The next one starts with a clean sheet and a notebook that's a little better than yesterday's.

It's not as cruel as it sounds. Nobody's being marched past reception with a cardboard box and a pot plant. They're not people, they don't mind, and they won't remember the conversation anyway. Which, when you think about it, was the whole problem in the first place.

## Summary

Sessions are new starters, folders are desks, and you're the one deciding who sits where. If I were setting it up again tomorrow, I'd:

- **Put every rule as high up as it's always true,** and not a level higher.
- **Keep shared pages in the filing cupboard,** and leave post-its, never photocopies.
- **Give each desk only the keys it needs.**
- **Hire for one job and let them go when it's done,** once anything worth keeping is in the notebook.
- **Give each account a building of its own,** and let the folder pick the identity, for the agent and every tool around it.
- **Ask every tool who it thinks you are,** before trusting that it's working.

Of course, once you're managing several new starters at once, a new problem appears: what happens when two of them reach for the same file at the same time? That one deserves a post of its own.

How many desks are you running?
