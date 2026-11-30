---
title: The part you can't install
description: People keep asking me to share my AI setup so theirs stops making the mistakes mine avoids. I already have. What's left over isn't a file you can copy; it's how you manage the new starter.
pubDate: 2026-12-27
tags: [ai, claude, workflow]
---

I get asked the same thing a lot now, at work and in the modding group: "can you push your skills to us, so our AI stops making all the mistakes yours seems to avoid?"

The honest answer is that I already have. The skills are shared. The workspaces are set up. The guards, the clerk and the whiteboard are all there for anyone to use, and I've written [a whole series](/ai-isnt-the-problem/) explaining what each of them is for. If the difference were in the files, it would be gone by now.

It isn't gone. So it isn't in the files.

## The office is installable. The manager isn't.

If you've followed the series, you'll know I think of every AI session as a new starter: bright-eyed, well read, and oblivious to your house rules until somebody writes them down. Everything I've built since is the office around them. The notebook, the locks, the desks, the clerk at the filing cupboard, the whiteboard.

You can copy an office. You can hand someone my notebook, my badge readers and my filing clerk, and they'll get real benefit from all of them. What you can't hand over is how I manage the new starter once they're sat at the desk. And as best I can tell, that's where most of what's left of the difference lives.

## Not a vibe coder

In [the first post](/ai-isnt-the-problem/) of the series I said, a little cheekily, that despite paying for the top-tier plan I don't consider myself a *vibe coder*. It's worth saying what I meant. The term comes from [Andrej Karpathy](https://en.wikipedia.org/wiki/Vibe_coding), who described giving in to the vibes and forgetting the code even exists: say what you want, accept whatever comes back, and don't look too closely. It's astonishingly fast. For a throwaway weekend prototype, it's a perfectly reasonable way to work.

For anything someone else will rely on, though, it hands the one thing you can't delegate to the one participant who can't hold it: responsibility. The agent can't answer for the code. It won't be at the incident review, it won't remember writing it, and it never knew why it mattered in the first place. Somebody has to answer for it, and I'd rather that was me. So everything below is really about one question: how do you stay responsible for work you didn't type?

I should be careful here, because this is easy to get smug about, and I'm in no position to be. These are habits I've picked up mostly by getting them wrong first, and I still get them wrong. So, with some honesty about both sides, here's what I think they are.

## Know enough to notice

This is the big one, and it's the least fair, because it isn't a habit at all. It's experience.

An agent's mistakes come out in exactly the same confident tone as its best work. Just this week, while helping me write about my own tools, Claude described how my file-staging system works, fluently and plausibly, and wrongly. It had the changes being handed over at the wrong step. A little later it misunderstood what my task board actually *is*, and wrote a whole section on that basis. Neither mistake was obvious. Both read beautifully.

I only caught them because I built those things. If I hadn't, they'd have gone out.

That's the uncomfortable truth behind "why does yours make fewer mistakes?" Often, it doesn't. I just notice more of them, because I know the ground. The best thing you can do about it is to stay close to the work you hand over: if you couldn't have written it yourself, at least be able to tell whether it's right.

## Fix the process, not the instance

When the agent gets something wrong, the instinct is to correct it and move on. Do that, and you'll be correcting the same thing next week.

So I try to make every correction twice: once in the work, and once in the notebook. When a draft went out for review with a placeholder still in it, I didn't just remove the placeholder; I added a rule that no change gets handed over for committing while any placeholder remains. When the agent kept handing me commands that committed and pushed, when all I wanted was to stage the changes and do the rest myself, the fix wasn't "please don't do that again", it was a written preference it reads every session.

Most of my setup is just the accumulated residue of that habit. The rules in my notebook are, almost without exception, mistakes that happened once.

## Give the reason, not just the request

"Batch the writes" gets you batched writes. "Batch the writes, because the game's editor recompiles on every change and falls over if it gets eleven in nine seconds" gets you an agent that can apply the same thinking to the next situation you didn't anticipate.

New starters do better work when they understand why. So do agents. It costs a sentence.

## Ask to be argued with

I've started ending a lot of requests with some version of "push back if you disagree". It feels like a small thing. It changes the answers completely.

Ask an agent to make a change and it'll make the change. Ask it to make the change *and tell you if it's a bad idea*, and every so often it does, and it's right. If you never invite the disagreement, you'll never hear it.

## Keep the last step

My agents don't commit, push and publish on their own. They can do a lot of the work leading up to it, but I keep at least one of the final steps for myself, and I read what I'm about to send before I send it.

That isn't distrust. It's the moment where I find out what I'm putting my name to. And I need it, because the misses aren't all the agent's. In the same week as those two mistakes above, I committed a post that was still marked as a draft, which meant it would quietly never have gone live. Claude's type error broke this blog's very first deploy; my missed line would have broken the schedule. The point of keeping the last step isn't that I'm the safer of the two. It's that two sets of eyes miss less than one.

Claude helps me draft and edit these posts, which makes this habit more important, not less: every word that goes out has been through my own read first.

## Mean your own boundaries

Every so often, the most interesting thing you could write, or build, or ship, is on the wrong side of a line you drew earlier. A story that's a little too revealing. A shortcut through a control you put there for a reason.

The agent will happily help you cross it, because you asked. The boundary only holds if *you* hold it, especially on the days it costs you a better paragraph.

## So what can I actually share?

None of this means the shared setup is wasted. It's the floor everyone stands on, and it catches a huge amount before any of these habits come into play. But when someone asks me for the rest, this is the honest answer:

- **Stay close enough to the work to notice when it's wrong.**
- **Turn every correction into a rule,** so the mistake only happens once.
- **Tell it why,** not just what.
- **Invite the disagreement,** and take it seriously when it comes.
- **Do the final step yourself,** and read before you send.
- **Hold your own lines,** especially when crossing them would be better.

You can install my office. The managing, I'm afraid, you'll have to do yourself.

Which of these do you find hardest?
