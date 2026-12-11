---
title: One manager, many desks
searchTitle: "Running AI coding agents across many projects safely"
description: "Every AI session is a new starter, and every folder is a desk. How to give each piece of work its own notes and its own keys, share only what you mean to, and what happens when a desk needs a different employer entirely."
pubDate: 2026-12-09
tags: [ai, claude, workflow, security]
series: ai-new-starter
---

In [the first post](/ai-isnt-the-problem/) of this series I handed our AI new starter a notebook. In [the last one](/three-guards/) they got a receptionist, badge readers and a few bricked-up doors.

I've been talking about "the new starter" as though there's only one. There isn't.

Every session you start is a *fresh* new starter. They arrive bright-eyed and bushy-tailed, with a blank sheet of A4, ready to hang off your every word. You point them at a desk, tell them to do the job, then hand them their notice. The next session doesn't remember a word of what you told the previous one, only what got written down. Start three sessions on three projects and you've hired three new starters.

Which makes you the manager. And a manager's first real decision isn't what to tell each new starter. It's which desk to sit them at.

## Every folder is a desk

Before we hand out desks, picture the building they sit in. For now there's just one - one company, one front door, one account signed in at reception. On disk, that building is a single root folder, and every project you work on lives somewhere beneath it.

As far as the agent is concerned, the folder you start a session in is its desk. You've laid out all the company policies, project overviews, and task instructions on that desk. Some of it is true for every desk in the building, some for one department, and some for this project alone. The trick is making sure the right pages, from each of those levels, are sat there when your new starter takes a seat:

- The company handbook holds rules for everyone, wherever they sit. "Never print a secret" lives here.
- A department's pages belong to a *workspace*, a folder holding a group of related projects, with conventions they all share. Which test library we use. How we name things.
- Each project has its own pages, with its build, test and architecture facts, checked in alongside its code, so anyone (or any agent) that works on it gets the same rules.

Think about how a real company inducts two new starters, one joining legal and one joining marketing. On day one they sit side by side in the same "welcome to the company" session - the values, the fire exits, who to call when the laptop dies. By day two they've split off to their own departments, and from then on their inductions drift further and further apart, until one is deep in contract law and the other is learning the brand guidelines. Neither knows what the other was taught. Neither needs to. Each knows what their own job requires.

That's what the levels give you. A new starter at a desk reads the handbook, their department's pages and their own project's pages, and **never** the desk next door.

There's one catch, and you'll want to know it before you lay anything out. Only the *notes* are read on the way up. Binders (skills) and keys (permissions) come from just two places. One is your own `~/.claude` folder, which every desk on the machine gets, and the other is the desk the session actually starts at. A department can hand its new starters pages to read, but its binders and keys only reach someone sat at the department's own desk.

The rule of thumb I use is to put each piece of guidance at the widest level where it's always true, and no wider. A house rule for one project doesn't belong in the handbook; tell me you haven't skipped segments or entire documents at your place of work because they were full of gumph that didn't apply to you. And a rule that's true everywhere doesn't belong copied into twenty projects, where nineteen of them will drift out of date, or worse, somehow grow in forty different directions.

## Sharing on purpose

Each desk belongs to one project; it's private by default, and that's what you want. A project for one purpose shouldn't be reading another project's conventions, let alone its data.

But sometimes two desks do need the same page, such as a coding standard, a release checklist or a shared set of skills. The tempting move is to photocopy it onto both desks, and we've already seen where photocopies end up.

So don't photocopy it. Leave a post-it on each desk instead: "go to the filing cupboard, pull out the pink binder, read that". The page lives in one place, with one owner, and every desk that needs it just points there. Fix the page in the binder once and every desk that points to it is fixed. (On disk, the post-it is a link, so there's one folder on disk, linked into each place that needs it, rather than a copy dropped into each.)

Two things fall out of that:

- Sharing is opt-in, so a desk only gets the binders it has a post-it for. Everything else stays private to it.
- The reach depends on where you stick the post-it. Put it in your own `~/.claude` folder and every desk you've got reads the binder. Put it on one desk and only that desk does.

## Desk-sized keys

The same goes for permissions. Each desk can carry its own list of what's allowed and what's bricked up, so one desk's new starter can be handed keys that would be far too generous anywhere else.

That's the deny rules from [the guards post](/three-guards/), applied per desk. And because a deny always beats an allow, a desk can tighten what the handbook allows, but never loosen what the handbook forbids behind its back.

## Remember that root folder?

Every desk so far has sat in that one building - the handbook at the top, departments beneath it, desks beneath those, all under one root folder and one account.

Now give that root folder a sibling. A second building, for a second employer.

That's my situation, and I suspect plenty of yours - an AI agent for my own projects in the evenings, and another for my job during the day, on the same computer. And what I learned the hard way is that, out of the box, they don't get two buildings. They share one.

Before AI assistants, I'd have made the case that I was pretty good at keeping work and personal projects apart, and given my polyphasic sleep patterns I even split my time between them fairly well. So you can imagine my ~~sheer panic~~ surprise when a 3am personal session couldn't find something I knew full well was there. It wasn't looking in the wrong place. It was looking as the wrong me, because a tool had picked up a sign-in I hadn't expected. We went from "that's weird" to "stop!" in no seconds flat, but it was the moment I stopped assuming that separate folders meant separate identities.

I had separate workspaces, separate accounts and guards on what I typed. It wasn't enough.

### What a second employer shares by default

An agent like Claude Code keeps one set of everything per *computer user*, not per account:

- The sign-in *token*, which is the saved proof that you've signed in. Anything that can read it can use it.
- History and transcripts of every session either employer's new starters ever ran, filed side by side.
- Settings, add-ons and their connections, including tools you've wired in for one employer but not the other.
- Memory, meaning the notes the agent keeps about what it's learned.

Separate departments are fine within one company. Two companies sharing one building, one badge system and one filing cabinet, on the promise that nobody opens the wrong drawer, isn't separation. It's good intentions.

### Two buildings

The fix is to give each account its own *configuration directory*, the folder the agent keeps all of that in. Its own token, its own history, its own add-ons, its own memory. The work side can't read the personal token, because there's no shared file for it to read.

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

**Where a sign-in is kept isn't who you are.** This is the one that matters most, because it fails silently. Picture every tool grabbing a badge from a key cabinet on its way in. Grab it from the wrong cabinet and nothing complains. The badge works, the doors open, every command succeeds. They're just the wrong building's doors. So these days, signing in picks the cabinet and the account together, in one step, and each launcher checks whose badge it's wearing before it starts. A badge it doesn't recognise means that it doesn't start at all, which is the same *fail closed* rule as the guards.

> ⚠️ Warning: a tool working perfectly is not evidence it's working *as you*. Check that a tool works, then check the identity it reports. And check where each tool really keeps its sign-in, because shared password stores and cached sign-ins can outlive any folder change.

## Short contracts

Back to that "notice" I mentioned at the start, because it wasn't a throwaway line. I really do let my new starters go as fast as I possibly can, and it's the management habit that sounds worst out of context.

Remember the sheet of A4 from [where this series started](/ai-isnt-the-problem/)? The longer a session runs, the fuller that page gets, and once it's full the new starter rewrites it as a summary to make room. That's the moment things go awry. The rule you gave them an hour ago falls out of the summary, and they carry on as though you'd never said it.

So I size the work to fit one sheet - a job small enough for one new starter to finish, start to end, before their page fills up. I've even switched off the automatic summarising, so if a page does fill, I decide what happens next rather than finding out three tasks later. When the job's done, anything worth keeping goes into the notebook (call it the exit interview), and the new starter is let go. The next one starts with a clean sheet and a notebook that's a little better than yesterday's.

It's not as cruel as it sounds. Nobody's being marched past reception with a cardboard box and a pot plant. They're not people, they don't mind, and they won't remember the conversation anyway. Which, when you think about it, was the whole problem in the first place.

## In practice

I tested everything below against Claude Code 2.1.335, in a throwaway building of folders with a different codeword written on every level's pages, so I could ask each new starter which pages they'd read.

### The building on disk

The building from earlier looks like this as folders:

```text
~/source/                          the building
├── .claude/CLAUDE.md              the company handbook
├── cupboard/skills/               the filing cupboard
├── blog/                          a department (workspace)
│   ├── CLAUDE.md                  the department's pages
│   └── site/                      a project: one desk
│       ├── CLAUDE.md              the project's pages
│       └── .claude/
│           ├── settings.json      this desk's keys
│           └── skills/            this desk's binders, and its post-its
└── games/
    ├── CLAUDE.md
    └── mod/CLAUDE.md
```

A session started in `blog/site` reads every `CLAUDE.md` on the way up - the project's, the department's and the handbook's. (`~/.claude/CLAUDE.md` counts as handbook too, for every session on the machine.) Asked for their codewords, a new starter in `blog/site` named three, and one in `games/mod` named a different three. The only one they shared was the handbook's.

The catch from earlier held, too. A skill and a deny rule in a `.claude` folder above the project did nothing for a session started in the project, whilst the notes beside them arrived just fine. Started in the department's own folder instead, the skill turned up straight away.

### The post-it

Sticking one on a desk takes a single command, run from the desk itself (`blog/site`):

```bash tab="Bash"
ln -s ~/source/cupboard/skills/release-checklist .claude/skills/release-checklist
```

```powershell tab="PowerShell"
New-Item -ItemType Junction -Path .claude\skills\release-checklist -Target "$HOME\source\cupboard\skills\release-checklist"
```

A *junction* is Windows' folder link, and it doesn't need admin rights. Linked like that, a session at the desk opened the release checklist the moment I mentioned a release, and a session next door never saw it.

> ⚠️ Warning: on Windows, Git Bash's `ln -s` makes a *copy*, not a link. It reports success, and you've just made the very photocopy you were trying to avoid. Use the PowerShell tab there. (I tested the junction; `ln -s` is the macOS and Linux equivalent.)

### Desk-sized keys

A desk's keys live in its `.claude/settings.json`:

```json
{
	"permissions": {
		"allow": ["Bash(npm run build)", "Bash(npm test)"],
		"deny": ["Read(./.env)", "Edit(./.github/workflows/**)"]
	}
}
```

This desk's new starter can build and test without asking, can't read the secrets file, and can't touch the build pipeline. I tested the "deny beats allow" rule in both directions, first a deny at the top with an allow on the desk, then the other way round. The deny won both times.

### Two buildings

Each account gets its own launcher. This one is for work, and the personal one is its mirror image, which refuses to start *inside* the work folder rather than outside it. Save it somewhere on your `PATH` as `claude-work` (or `claude-work.ps1`):

```bash tab="Bash"
#!/usr/bin/env bash
work_root="$HOME/source/work"
expected="you@work.example"
export CLAUDE_CONFIG_DIR="$HOME/.claude-profiles/work"

case "$PWD/" in
	"$work_root"/*) ;;
	*) echo "claude-work only starts under $work_root." >&2; exit 1 ;;
esac

[ "$1" = auth ] && exec claude "$@"

email=$(claude auth status --json | sed -n 's/.*"email": *"\([^"]*\)".*/\1/p')
if [ "$email" != "$expected" ]; then
	echo "claude-work is signed in as '${email:-nobody}', not $expected. Run: claude-work auth login" >&2
	exit 1
fi

exec claude "$@"
```

```powershell tab="PowerShell"
$workRoot = Join-Path $HOME 'source\work'
$expected = 'you@work.example'

if (-not "$PWD\".StartsWith("$workRoot\", [StringComparison]::OrdinalIgnoreCase)) {
	Write-Error "claude-work only starts under $workRoot."
	exit 1
}

$previous = $env:CLAUDE_CONFIG_DIR
$env:CLAUDE_CONFIG_DIR = Join-Path $HOME '.claude-profiles\work'
try {
	if ($args[0] -eq 'auth') {
		claude @args
		return
	}
	$email = (claude auth status --json | ConvertFrom-Json).email ?? 'nobody'
	if ($email -ne $expected) {
		Write-Error "claude-work is signed in as '$email', not $expected. Run: claude-work auth login"
		exit 1
	}
	claude @args
}
finally {
	$env:CLAUDE_CONFIG_DIR = $previous
}
```

Let's break down what's happening here. The launcher refuses to start outside the work folder. It points the agent at the work building, so the token, history, add-ons and memory are all the work ones. `auth` commands go straight through, so the first time, `claude-work auth login` signs the new building in. Every other time it asks the building whose badge it's holding, and if the answer isn't the account it expects (including "nobody"), it doesn't start. That's fail closed again. I tried it four ways - outside the work folder, signed out, signed in as the wrong account, and signed in as the right one. Only the last one started.

### Who do you think I am?

And the habit that goes with it. In each building, every so often, ask:

```bash
claude auth status --text
git config user.email
gh auth status
```

That's the agent, git and the GitHub command line, each telling you whose badge it's wearing. If one of the answers surprises you, believe the answer, not your folder structure.

Better still, don't rely on remembering to ask. Claude Code's status line, the bar under the prompt, can show all three in every session; run `/statusline` and describe what you want. Just have it cache the answers for a minute or so, because asking all three tools takes about a second, and the status line asks a lot more often than that.

## Summary

Sessions are new starters, folders are desks, and you're the one deciding who sits where. If I were setting it up again tomorrow, I'd:

- Put every rule as high up as it's always true, and not a level higher.
- Keep shared pages in the filing cupboard, and leave post-its, never photocopies.
- Hand each desk only the keys it needs.
- Hire for one job and let them go when it's done, once anything worth keeping is in the notebook.
- Give each account a building of its own, and let the folder pick the identity, for the agent and every tool around it.
- Ask every tool who it thinks you are, before trusting that it's working.

Of course, once you're managing several new starters at once, a new problem appears. What happens when two of them reach for the same file at the same time? That one deserves a post of its own.

How many desks are you running?
