---
title: AI isn't the problem; running it with the defaults is
description: The fair objections to AI coding agents all point the same way. Not at abstaining, but at setting the thing up properly, starting with what it knows and when.
pubDate: 2026-11-29
updatedDate: 2026-11-29
tags: [ai, claude, workflow]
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

Point an agent at a bare folder and it sees what the code *does*. It doesn't see why it was written that way, what changed last month, or the rule everyone on the team just *knows*. So it fills the gaps with whatever looks most plausible, and plausible is exactly the problem.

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

## Summary

There are layers of controls for Claude, and I'm sure each of the alternatives has its own like-for-like mechanics as they all compete for global dominance. But the first step to getting any AI assistant to understand you is the same: tell it what you're talking about. You wouldn't let a new starter loose on your stuff without an induction, so why are so many of us doing exactly that with these agents?

If you take nothing else away:

- **Assume it remembers nothing you only *said*.** If it matters, write it down (in the notebook).
- **Keep the first page short.** It's read every session, so every line costs.
- **Put the rest in pages it can look up** when the task calls for them.
- **When it gets something wrong, fix the notes, not just the answer.** Otherwise you'll be correcting it again tomorrow.

That only really answers the first objection on that list, mind you. Code nobody understands, data leaving the building and drowning reviewers need more than a good notebook, and I'll write about those too. I know I will, because I've had Claude set up a job that nags me every Sunday when there's nothing queued, and unlike the new starter, the damned thing never sleeps.

So, what's the first rule you'd write on page one?
