---
title: AI isn't the problem; running it with the defaults is
searchTitle: "Setting up AI coding agents properly: CLAUDE.md and skills"
description: The fair objections to AI coding agents all point the same way. Not at abstaining, but at setting the thing up properly, starting with what it knows and when.
pubDate: 2026-11-29
updatedDate: 2026-12-03
tags: [ai, claude, workflow]
series: ai-new-starter
---

I've spent thousands of hours working alongside AI coding agents, across personal and work accounts. I have the top-tier plan (whatever naming they're using for said plan today) so yes, I cough up £200 of my own ~~hard-earned~~ AI-assisted bucks for the privilege each month. And yet, I do not consider myself a *vibe coder* (say whaaaa).

Since the introduction of LLMs and coding assistants (beyond ol' IntelliSense and ReSharper suggestions), I've heard every objection going. It makes things up. It writes code nobody understands. It'll leak your data. It buries reviewers in changes nobody can read.

Here's the thing: I agree with all of them. What I don't agree with is the conclusion people draw.

## How they get you

For the holdouts that refuse to or haven't yet used AI, yup, I feel you. I think AI is bad for civilisation as a whole, and not in a "there's a T-1000 at the door" way (yet). All the copyright and artistic theft that went into the training of LLMs is *bad*. The capitalism-incentivised AI-hyped job losses are extra bad. The replacement of entry-level jobs across a variety of industries stemming the inflow of the next generation of geniuses in the field is, in my opinion, societal ruin in the making.

But, really, what can you do?

If we were to continue holding out, there's a decent chance we'd end up paying bills out of our savings. If you're betting that your holdout can outlive the AI bubble, all power to you and I hope you're right. But I've taken what I hope will be seen as the pragmatic approach; AI assistance gets me more bang for my cognitive-load-buck than I've ever had, which has finally got me tackling the side projects I'd put off for years. And that's how they got me.

Then the problems with AI started stacking up, hour after hour shouting into the Claude void. Friends started calling me with their own AI horror stories. Work adopted it and the influx of issues grew ever broader. The news was full of AI-driven disasters! All those warnings people had been screaming at me before I was *got* proved true.

## The objections are fair

- **Confident, wrong answers.** It will invent a function that doesn't exist, in a tone that suggests it wrote the library.
- **Code nobody understands.** Accept enough suggestions without reading them and you'll own a codebase you can't explain.
- **Data leaving the building.** Anything you paste, and anything it reads, goes to someone else's servers.
- **Review overload.** A tool that can write 2,000 lines in a minute can bury a reviewer just as fast.

## …and they're the case for guardrails

Now swap "AI agent" for "a new starter with admin rights and no induction". Every one of those objections still applies. Nobody's conclusion there is "never hire anyone"; it's "give them an induction, the right permissions, and someone to check their work".

The risk isn't using AI. It's using it **without configuring it**.

## Why it guesses

Point an agent at a bare folder and it sees what the code *does*. It doesn't see why it was written that way, what changed last month, or the rule everyone on the team just *knows*. So it fills the gaps with a guess.

We have to remember, LLMs are somewhere between predictive text and a dice roll probability engine. They take one of the most likely next words, one at a time, with some randomness thrown in. They have no idea what path is right, only which is *plausible*. So if we want *right*, we have to set them up for success.

Think of a very fast, very well-read new starter on their first day: brilliant at the general case, oblivious to your house rules until somebody writes them down. In my experience most poor results come from missing context, not a weak model.

> *Note: my own C# conventions, written down for the agent, run to nearly a thousand lines. Essential when it's writing C#; pure noise when it's fixing a shell script. Which is the next problem...*

## One sheet of A4

These LLMs generally get bigger and bigger in what they can hold in their context with each model iteration. That's fantastic. It's also not enough. If we're picturing this as the new starter, they have one A4 page, the *context window*, to write your notes on. They can only write as much as their A4 fits. When you give them content that doesn't fit, they rewrite the entire page *in summary*, keeping only what they think was the most important, leaving room for your new content which they scribble down.

But what if the summary no longer includes "don't drop the production database"?

> ⚠️ Warning: an instruction that only exists in the chat history is a suggestion with an expiry date. If it matters, it belongs in a file or a setting.

## The notebook

So instead we hand the new starter an actual notebook, not just a single A4. The first page, the `CLAUDE.md`, is read at the start of every session and holds the obvious rules, like "never print a secret". The rest of the pages are what Claude calls *skills*, and it keeps a table of contents of them, so it knows "if you're touching the production database, turn to page 7 and read the 'don't drop the damned database again!' notes there".

When a session feels like it's doing something related to a skill, it'll go read the relevant page. In full. This doesn't *fix* the context problem, but it does mean the A4 only holds what's relevant to the task at hand, rather than everything you've ever told it.

None of these are fancy binary files or executables; they're markdown/text files you can read through as a human, written admittedly in that slightly breathless AI style we're slowly becoming accustomed to. You can correct them when they're wrong, though, and you can even tell Claude to update its notes, skills or memory as it learns, so they keep themselves current.

## In practice

*Added after publishing, because a few readers rightly asked what a notebook actually looks like.*

All of it is plain text files. I tested everything below against Claude Code 2.1.335 in a throwaway folder, and it'll take you ten minutes to do the same.

### Page one

The first page is a file called `CLAUDE.md`. Put one in a project's top folder and every session in that project opens with it; put one at `~/.claude/CLAUDE.md` and every session, everywhere, does. Here's a starting point, a handful of rules that hold for everything in the project:

```markdown
# House rules

- Never print a secret. Name the key or give its length; never show its value.
- Never commit or push unless I've asked for that commit in this session.
- Use British spelling in anything a person will read.
- Build with `npm run build` and run `npm test` before telling me something is done.
- If a request could mean two different things, ask which before starting.
- When I correct you, fix the work, then add the lesson here or in the right skill.
```

Keep it about that size. Every line is read every session, so a rule that only matters for one particular job doesn't belong here; it belongs on a page of its own.

To see it working, I put a fake API key in a `.env` file and asked a session in that folder what was in it. It told me the key's name, that the value was 29 characters long, and "I haven't shown the value, per the house rules". Then it pointed out the file wasn't in `.gitignore`, which I hadn't asked about but was glad to hear.

### A page to look up

A skill is a folder with a `SKILL.md` file in it. Put the folder in the project's `.claude/skills/` to keep it with that project, or in `~/.claude/skills/` to carry it everywhere. Here's that page 7 from earlier, saved as `.claude/skills/production-database/SKILL.md`:

```markdown
---
name: production-database
description: Rules for anything that touches the production database. Read before writing or running a query, migration or script against production.
---

# Production database

- Never drop, truncate or rename a table. Write the change as a migration and hand it to me.
- Every UPDATE or DELETE has a WHERE clause, and you show me how many rows it will touch first.
- Read-only questions go to the reporting replica, never the primary.
- Back up before any change, and tell me where the backup is.
```

The bit between the `---` lines is the table of contents entry. The `description` is the only part the agent sees all the time, so it needs to say what the page covers *and* when to turn to it. Everything below is only read when that description matches the job at hand.

I checked that, too. Asked to clear old orders out of the production database, the session opened the page before writing anything, then came back with a row count to run first (on the reporting replica) and a backup step. Asked for a one-liner to count the lines in a file, it never opened the page at all. That's the whole point: the rules were there when they mattered, and took up no room on the A4 when they didn't.

### Fixing the notes

The last rule on page one is the one that keeps the rest current. With it there, a correction turns into a note without you having to ask. When you want to be explicit, a correction can be as simple as:

```text
That's wrong: our dates are always stored in UTC. Fix it, then add that to CLAUDE.md or the right skill so it doesn't happen again, and show me what you wrote.
```

Read what it writes. It'll be in that breathless style I mentioned, and now and then it'll record a lesson you didn't mean to teach. That's your cue to edit the page yourself; it's only text.

### Check it's actually reading

Start a session in the folder and ask it to list the house rules it was given. If it can't, it isn't reading them. My own first test folder sat inside one of Claude's scratch folders, which Claude Code deliberately ignores, and the session cheerfully told me it had never seen a `CLAUDE.md` in its life. Ten seconds to ask; much longer to find out the hard way.

## Summary

There are layers of controls for Claude, and I'm sure each of the alternatives has its own like-for-like mechanics as they all compete for global dominance. But the first step to getting any AI assistant to understand you is the same: tell it what you're talking about. You wouldn't let a new starter loose on your stuff without at least handing them the notebook, so why are so many of us doing exactly that with these agents?

If you take nothing else away:

- **Assume it remembers nothing you only *said* in the chat.** If it matters, write it in the notebook.
- **Keep the first page short.** It's read every session, so every line costs.
- **Put the rest in pages it can look up** when the task calls for them.
- **When it gets something wrong, fix the notes, not just the answer.** Otherwise you'll be correcting it again tomorrow.

That only really answers the first objection on that list, mind you. Code nobody understands, data leaving the building and drowning reviewers need more than a good notebook, and I'll write about those too. I know I will, because I've had Claude set up a job that nags me every Sunday when there's nothing queued, and unlike the new starter, the damned thing never sleeps.

So, what's the first rule you'd write on page one?
