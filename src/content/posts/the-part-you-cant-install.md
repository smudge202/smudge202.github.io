---
title: The part you can't install
searchTitle: "Why copying someone's AI agent setup won't fix yours"
description: People keep asking me to share my AI setup so theirs stops making the mistakes mine avoids. I already have. What's left over isn't a file you can copy; it's how you manage the new starter.
pubDate: 2026-12-27
tags: [ai, claude, workflow]
series: ai-new-starter
---

I get asked the same thing a lot now, at work and in the modding group: "can you push your skills to us, so our AI stops making all the mistakes yours seems to avoid?"

The truth is, I already have. The skills are shared. The workspaces are set up. The guards, the clerk and the whiteboard are all there for anyone to use, and I've written [a whole series](/ai-isnt-the-problem/) explaining what each of them is for. If the difference were in the files, it would be gone by now.

It isn't gone. So it isn't in the files.

## The office is installable. The manager isn't.

If you've followed the series, you'll know that I think of every AI session as a new starter - bright-eyed, well read, and oblivious to your house rules until somebody writes them down. Everything I've built since is the office around them. The notebook, the locks, the desks, the clerk at the filing cupboard, the whiteboard.

You can copy an office. You can hand someone my notebook, my badge readers and my filing clerk, and they'll get real benefit from all of them. What you can't hand over is how I manage the new starter once they're sat at the desk. And as best I can tell, that's where most of what's left of the difference lives.

## Not a vibe coder

In [the first post](/ai-isnt-the-problem/) of the series I said, a little cheekily, that despite paying for the top-tier plan I don't consider myself a *vibe coder*. Let me explain what I meant. The term comes from [Andrej Karpathy](https://en.wikipedia.org/wiki/Vibe_coding), who described giving in to the vibes and forgetting the code even exists. You say what you want, accept whatever comes back, and don't look too closely. Vibe coding is astonishingly fast. For a throwaway weekend prototype, it's a perfectly reasonable way to work.

For anything someone else will rely on, though, it hands responsibility, the one thing you can't delegate, to the one participant who can't hold it. The agent can't answer for the code. It won't be at the incident review, it won't remember writing it, and it never knew why it mattered in the first place. Somebody has to answer for it, and I'd rather that was me. So everything below is really about one question. How do you stay responsible for work you didn't type?

I should be careful here, because this is easy to get smug about, and I'm in no position to be. These are habits I've picked up mostly by getting them wrong first, and I still get them wrong. So, with some candour about both sides, I'll go through them.

## Know enough to notice

This is the big one, and it's the least fair, because it isn't a habit at all. It's experience.

An agent's mistakes come out in the very same confident tone as its best work. Just this week, whilst helping me write about my own tools, Claude described how my file-staging system works, fluently and plausibly, and wrongly. It had the changes being handed over at the wrong step. A little later it misunderstood what my task board actually *is*, and wrote a whole section on that basis. Neither mistake was obvious. Both read beautifully.

I only caught them because I built those things. If I hadn't, they'd have gone out.

That's the uncomfortable truth behind "why does yours make fewer mistakes?" Often, it doesn't. I just notice more of them, because I know the ground. The best thing you can do about it is to stay close to the work you hand over, so that if you couldn't have written it yourself, you can at least tell whether it's right.

## Fix the process, not the instance

When the agent gets something wrong, the instinct is to correct it and move on. Do that, and you'll be correcting the same thing next week.

So I try to make every correction twice, once in the work and once in the notebook. When I caught a placeholder left in a draft, I removed it and then added a rule that no change gets handed over for committing whilst any placeholder remains. When the agent kept handing me commands that committed and pushed, when all I wanted was to stage the changes and do the rest myself, the fix wasn't "please don't do that again", it was a written preference it reads every session.

Most of my setup is just the accumulated residue of that habit. The rules in my notebook are, almost without exception, mistakes that happened once.

## Give the reason, not just the request

"Batch the writes" gets you batched writes. "Batch the writes, because the game's editor recompiles on every change and falls over if it gets eleven in nine seconds" gets you an agent that can apply the same thinking to the next situation you didn't anticipate.

New starters do better work when they understand why. So do agents. It costs a sentence.

## Ask to be argued with

I've started ending a lot of requests with some version of "push back if you disagree". It feels like a small thing. It changes the answers completely.

Ask an agent to make a change and it'll make the change. Ask it to make the change *and tell you if it's a bad idea*, and every so often it does, and it's right. If you never invite the disagreement, you'll never hear it.

## Keep the last step

My agents don't commit, push and publish on their own. They can do a lot of the work leading up to it, but I keep at least one of the final steps for myself, and I read what I'm about to send before I send it.

That isn't distrust. It's the moment where I find out what I'm putting my name to. And I need it, because the misses aren't all the agent's. In the same week as those two mistakes above, I committed a post that was still marked as a draft, which meant that it would never have gone live, and nobody would have noticed. Claude's type error broke this blog's very first deploy; my missed line would have broken the schedule. Keeping the last step doesn't mean that I'm the safer of the two. Two sets of eyes simply miss less than one.

Claude helps me draft and edit these posts, which makes this habit more important, not less: every word that goes out has been through my own read first.

## Mean your own boundaries

Every so often, the most interesting thing you could write, or build, or ship, is on the wrong side of a line you drew earlier. A story that's a little too revealing. A shortcut through a control you put there for a reason.

The agent will happily help you cross it, because you asked. The boundary only holds if *you* hold it, especially on the days it costs you a better paragraph.

## In practice

There's no config for managing. There is a residue, though, and I'd like to show you what it actually looks like. These are real, from my own setup, lightly trimmed.

### A correction, written down

Here are both rules from earlier, the placeholders and the staging, as Claude saved them the day I made them. Claude Code can keep notes like these itself, as *memories*, one small file per lesson, read back in later sessions. (The `!` is how you run a shell command yourself from inside a session.)

```markdown
---
name: commit-handoff
description: "How to hand commits to the developer in this repo: staging-only ! commands, commit message shown as plain text, never a -F file they can't see"
---

When handing over changes to commit, give `!` commands for **staging only** (`git add …`). Show the commit message as plain text in the reply, ready to paste. The developer runs the commit and push themselves.

**Why:** on 2026-11-29 they said they don't like `!` commands for anything beyond staging, and a `commit -F <scratchpad file>` command left them unable to see which message it would use.
**Never offer a commit message for a post that still contains a `[check: …]` or `[your story: …]` marker.** Grep for both first; if any remain, list them and say the post isn't ready to commit. Drafts are built as shareable previews, so a committed marker ships to reviewers.
```

Notice the shape. The rule comes first, then **why**, with a date. The why is the line that earns its keep. A rule on its own gets followed to the letter and nowhere else; a rule with its reason gets applied to the next situation it never named.

### Asking to be argued with

The wording matters more than you'd think. Something like:

```text
Change the retry limit to 10. If you think that's a bad idea, say so and tell me why before you change anything.
```

The last four words are the important ones. Ask for the change and the disagreement in one breath, and the change can land first, at which point the conversation is about undoing it.

### Keeping the last step

When an agent has changed something for me, the change reaches me as a line like this, with the commit message alongside it to read:

```text
! git add src/content/posts/the-part-you-cant-install.md
```

Staging is the agent's job. The commit and the push are mine.

## So what can I actually share?

None of this means that the shared setup is wasted. It's the floor everyone stands on, and it catches a huge amount before any of these habits come into play. But when someone asks me for the rest, this is the best answer I have:

- Stay close enough to the work to notice when it's wrong.
- Every correction should become a rule, so the mistake only happens once.
- When you ask for something, tell it why as well as what.
- Disagreement is worth inviting, and taking seriously when it comes.
- The final step is yours, so read before you send.
- Hold your own lines, especially when crossing them would be better.

You can install my office. The managing, I'm afraid, you'll have to do yourself.

Which of these do you find hardest?
