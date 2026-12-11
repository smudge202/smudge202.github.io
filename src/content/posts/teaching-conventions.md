---
title: Teaching an agent how I write code
searchTitle: "Teaching an AI coding agent your coding conventions"
description: A pasted style guide goes stale and an agent left to guess copies whatever it read last. How I built a conventions skill from a decade of my own code, and the habit it taught me for keeping any agent's knowledge honest.
pubDate: 2026-12-23
tags: [ai, claude, csharp, workflow]
---

Point an AI agent at a codebase and ask for a new feature, and it'll write code that works. It just won't be *your* code. It'll copy whichever files it happened to read first, fall back on whatever the internet does most often, and leave you correcting the same things, review after review - the comments you didn't want, the exceptions where you'd have returned a result, the test names that describe a method instead of a behaviour.

In [an earlier post](/ai-isnt-the-problem/) I mentioned that my C# conventions, written down for the agent, run to nearly a thousand lines. This is how that file came to exist, and why I think that the method matters more than the file.

## Don't write it from memory

The obvious approach is to sit down and write a style guide. I'd advise against it, for a slightly uncomfortable reason. You don't actually know how you write code. You know how you *think* you write code, which is a different and much tidier thing.

So I didn't write mine. I had Claude derive it from more than a decade of code I'd actually written - old open-source projects, personal libraries, technical tests, this blog, and my own commits in work codebases, attributed by the version history so a teammate's habits didn't get mistaken for mine. Then I read what it found and argued with it.

That second step turned out to be the important one.

## Your old code is lying to you

A corpus of your own code is better evidence than your memory, but it doesn't tell the whole truth either. Old code records three things that aren't preferences at all:

- Some of it was forced. A framework that insists on creating your objects itself gets a parameterless constructor, however much you'd rather inject. A project stuck on an old language version can't use the feature you'd have reached for.
- Other code was diplomatic. In a technical test, explaining why you don't follow the common convention can burn half the interview. So you follow it, and the test sits in your history looking like evidence.
- A codebase shaped by a house style, a review process or a client's rules records the team, not you.

And then there's age. My readable code ran from eleven years ago to present. A decade-old repository is full of things that were simply how C# was written at the time, and some of those early years didn't have patterns I learned and introduced later.

## Principle, then convention

The fix that made the whole thing work was splitting every rule in two:

- The principle is *why* I want something. It comes from my own words and my own code, and it's durable. "A test describes a behaviour, so that it survives a refactor."
- A convention is *how* that principle is expressed in today's language, on today's framework. It's derived from the principle, not copied from old code.

My preferences hadn't changed in years. The way C# expresses them had changed completely. Keeping the two apart meant that the agent could write modern code that still sounded like me, rather than faithfully reproducing 2015-era syntax because that's what the evidence said.

In the file, an entry looks something like this:

```markdown
## Interface naming

**Principle:** an abstraction is named for what it is; a prefix is noise. [blog, ruled 2026]

**Convention:** the abstraction takes the clean name; the implementation is named for its mechanism.
`public interface OrderStore;` and `internal sealed class SqlOrderStore : OrderStore;`
```

Every rule carries a tag saying where it came from, whether an old blog post, a particular year's code, or a ruling I made directly. When a rule looks odd six months later, I can see whether it was inferred by AI from evidence or directly from my own words.

There's also a short list of **era artefacts**, things that appear all over the old code and are deliberately *not* conventions. Patterns the language has since made redundant, test libraries I've moved on from, workarounds for problems that no longer exist. Writing them down stops the agent rediscovering them and helpfully putting them back.

## The rulings log

The part I'd keep if I could keep only one is that every correction gets written down, with a date.

The agent drafts; I rule. Every answer I give goes into a rulings table at the bottom of the file. Some rulings confirmed a rule. Some reversed one. All of them stick, because a correction that only exists in the chat is gone by the next session.

The best example is the one it got backwards.

Early on, the draft used a simple tiebreaker: where my blog said one thing and my code said another, the code wins, because code is what I actually did. It sounds sensible. It produced a single rule, and that rule was wrong. My old code was full of `I`-prefixed interfaces, so the draft concluded I prefer the `I`. I don't, as anyone who's read [my post on it](/abstraction-without-the-i/) will know. Every one of those prefixes was either a framework's interface I couldn't rename, or an interview test where it wasn't worth the argument.

So the tiebreaker went. When my old code and my stated principle disagree now, the agent asks me, and the file keeps a note that it once had this one backwards, so nobody's tempted to bring the tiebreaker back.

## Where does the experience go?

If you've ever collaborated or worked in a team on a codebase for long enough to be able to look at code and know, without `git blame`: "looks like Charlie wrote that, and possibly Sam added that bit at the bottom", you'll know what I mean by recognising the way people write code. There's an argument to be made that having AI write everyone in the team's code in the bland, conventional way makes the codebase more consistent. But then, where does the actual discussion go? If Sam writes it one way and you'd write it another, what happens to those watercooler discussions where you hash it out? Where do your years of experience as a developer (or insert other profession) actually go when AI assistance steps in?

For me, the answer is the thing this whole post has been circling. It goes in the file. Written down, it stops being "the way Charlie does things" and becomes something you can point at, question and change. Sam's convinced results beat exceptions? Lovely. That's a ruling, with a reason, and anyone can argue with it.

## When the repository disagrees

My file stays mine, though. In someone else's codebase, their conventions win, even where I'd do it differently; a repository's own rules outrank my preferences, the same way a house style outranks anyone's habits. If anything, having my preferences written down makes it easier to notice when I'm about to impose them where they don't belong. And if a team wanted the same thing, the watercooler debate wouldn't vanish. It would move to a shared conventions file, changed through pull requests, where the argument happens once, gets settled with a reason, and stays settled until someone comes up with a better one. That's a far better home for it than a hundred review comments, and a much better one than everyone's agent writing it their own way without anyone noticing.

There's a catch, though, and it took me a while to see it. If Sam writes down "results, not exceptions" and Charlie approves the change because he doesn't much mind either way, Sam's convention now outranks mine in every session I run, and the conversation still never happened. It's just been swapped for a merge button. So two things matter. On the repository's side, a change to the shared conventions should need more than one indifferent approval, the same as a change to the build or the security settings would. And on my side, my agent shouldn't follow the repository *silently*. It follows the repository, and then it tells me: "this codebase throws for not-found; your conventions prefer a result type; worth raising?" My file stops being a list of rules that lose, and becomes a list of things I'd want to talk about.

Talk about *once*, mind you. Being poked every time the agent meets an exception in a codebase I made my peace with months ago would be its own special kind of noise. So each repository (or a whole workspace, where a company's code shares the same habits) keeps a short register of the disagreements I've already had: "exceptions for not-found here; discussed, accepted, November 2026". The agent checks the register before it raises anything. A new disagreement gets raised once, I decide, the decision goes in the register at whichever level it applies to, and from then on the agent follows the house style without a word.

And once you're in the habit of writing down what you do, along with why and who decided, it turns out to be useful well beyond code style.

## It's not just for code style

At heart, it's a way of keeping any body of knowledge an agent relies on trustworthy. Say where each piece came from, keep a record of where it proved wrong, and never let a correction live only in the chat.

The place I've pushed it furthest is my game mod. The game's own editor is a moving target. Large parts of how it behaves are undocumented, and every game update can change, without warning, something we'd learned the hard way. So the notes my agents keep about it carry one more piece of provenance than my conventions do - *what it was proven against*.

- Every skill says which build of the game it was verified on, and anything without a more specific stamp is only known to hold for that build.
- Findings learned since carry the build they were proven on, right next to the heading.
- When the game updates, everything becomes unverified again. Not wrong, just unproven, and the notes say so rather than pretending otherwise.
- No finding gets a new stamp until someone has actually re-proven it, and the notes are blunt about why. Stamping everything the day after an update would destroy the only signal the system has about what's still been checked.
- Retractions stay visible. "An earlier version of this note claimed…" is a perfectly respectable sentence in my skills.
- And if the notes and reality disagree, the notes are wrong. Always.

The agents maintain most of this themselves. When a session discovers that something no longer holds after an update, or that it still does, the note gets updated and stamped there and then, and the next new starter inherits the result.

You can apply the same idea to anything an agent learns that depends on something outside your control: a vendor's API, a cloud service's quirks, a framework you're on a particular version of, or your own codebase as it evolves. **Stamp each fact with the version it was proven on, and treat an upgrade as the moment everything needs proving again.**

## Keeping it alive

A conventions file isn't finished; it's maintained, the same way the code is.

When the language moves, the file gets a dated ruling. When C# 15 shipped, I sat down with the agent, decided which new features I'd adopt and how, and recorded it. The file says which rules only apply on the newer language, so a project that hasn't moved still gets the older form.

When the agent gets my style wrong, I fix the file as well as the code, in the same session. Otherwise I'll be making the same correction next week.

When a formatter or analyser can check something, the formatter does it. The file is for the things a tool can't enforce. Tabs belong in an `.editorconfig`, not in prose.

The conventions file is also only loaded when it's needed. A file that size is a lot to carry around, so it lives as a *skill*. The agent sees a one-line description all the time and reads the whole thing only when it's about to write or review C#.

## In practice

Most of what follows is lifted straight from my own conventions skill and repositories rather than written for the post, trimmed to fit. The git commands and the build check I re-ran whilst writing this, and both turned up something worth knowing.

### Gathering the evidence

The corpus is only worth having if it's really yours, and git can do most of the filtering. Something like the following:

```bash
git log --no-merges --before=2025-01-01 --author=you@example.com --author=you@old-job.example --stat
```

Two traps, both of which I walked straight into on this very blog's history.

The first is that you've committed under more than one address. Filtering this blog by the address I use now finds *none* of my commits from before 2025; every one of them was made under an older address. Git takes as many `--author` flags as you like and matches any of them, so list every address you've ever used.

The second is that your name isn't always your hand any more. Commits made with an agent's help go in under your name. A trailer such as `Assisted-by:` marks them, and git can leave those out, but every tool and team marks them differently, if at all. The only filter I trust completely is a date: pick the point you started working with an agent and stop there. That's why my skill's newest evidence is from 2024.

For a file shared with teammates, `git blame` counts the lines each author wrote:

```bash
git blame --line-porcelain src/Thing.cs | grep '^author-mail' | sort | uniq -c
```

### A prompt to start from

With the evidence gathered, a starting brief might read as follows. It has the lessons from this post baked in, including the tiebreaker that went wrong:

```text
I want a conventions skill for how I write C#, derived from my own code rather than my memory.

Evidence: the repositories below, using only commits by these addresses, made before 2025-01-01. In shared repositories, use git blame so a teammate's lines aren't mistaken for mine.

For every rule, write a principle (why I want it) and a convention (how it's expressed in C# today). Tag each rule with where it came from: a repository and year, a blog post, or "derived" if it follows from a principle with no evidence behind it.

Anything forced by a framework, written for an interview or a client, or that was simply how C# was written at the time is an era artefact, not a preference. List those separately.

Where my code and my words disagree, don't pick a winner. Ask me, and record my answer in a dated rulings table at the bottom.
```

### What the file looks like

The provenance tags sit at the top, so every rule can say where it came from in a word or two. Trimmed, mine read like this (it calls me "the developer" throughout, which I've grown oddly fond of):

```markdown
Provenance tags: **[blog]** smudge202.github.io 2015–17 · **[2018]** two libraries the developer led · **[2019–20]** the developer's own slices of a large multi-service team platform · **[2024]** the developer's most recent own-hand code, a web application · **[2026]** ruled by the developer on 2026-08-31 · **[derived]** followed from a principle, no corpus evidence.
```

The era artefacts are a single paragraph near the end, because all they need to do is stop the agent bringing them back:

```markdown
## Era artefacts — seen in the corpus, not conventions

`ConfigureAwait(false)` in application code · injecting `IOptions<T>` without unwrapping · mutable `{ get; set; }` results and public unsealed options · block-scoped namespaces · `Startup` classes · FluentAssertions ≤5, xunit v2, `Microsoft.NET.Test.Sdk` · SpecFlow (tried in 2019 and dropped within weeks for the C# DSL) · `// TODO`s and `// ReSharper disable once` comments in work-in-progress team code · extension classes in Microsoft's namespaces.
```

And the rulings log. Here are a few rows from the first two sittings, including the one this whole post was about, and two more the draft had backwards:

```markdown
## Rulings — 2026-08-31

| | Ruling |
|---|---|
| Interface `I` prefix | **Anti-`I`.** Corpus prefixes are forced or diplomatic. Previous entry reversed. |
| Age artefacts | **Not conventions.** Preferences stand; their C# expression gets modernised. |

## Rulings — 2026-10-08

| | Ruling |
|---|---|
| Indentation | **Tabs.** The earlier "4 spaces" was wrong. |
| Primary constructors on classes | **Preferred.** The earlier derived ban is reversed. |
```

The register of settled disagreements from earlier is itself just a ruling, telling the agent where to keep it:

```markdown
| A repository's convention contradicts a principle here | **Follow the repository, and tell the developer**, naming the rule and the principle it overrides. Never override silently. |
| Repeated divergences | **Raise each once.** Decisions go in a divergence register in the workspace's memory, at repository or workspace level; registered divergences are followed without comment. |
```

### Stamped findings

The notes on my game mod carry their provenance as a version rather than a source. The real ones are full of a game editor's internals, so I've moved the same shape somewhere more familiar. Picture notes on a cake recipe that relies on a shop's own-brand flour, where the shop can change what's in the bag without telling anyone.

The header says what the whole page was last proven against:

```markdown
> **Verified against:** the corner shop's own-brand self-raising flour, **blue bag**. Unstamped notes hold for that bag and are **unverified on any later one**.
```

Each finding learned since carries its own stamp, beside the note:

```markdown
- **One teaspoon of baking powder, not two.**  [green bag] The new bag already has more raising agent in it; two teaspoons dome and crack the top.
```

And when a finding turns out wrong, the correction says so, in plain sight, so nobody rediscovers the old mistake:

```markdown
This note used to say the green bag needs more milk; that was wrong, and the mistake is easy to repeat because the first green bag we tried was past its date.
```

Swap the flour for a library, a service or a game, and the bag for a version number, and that's how mine read.

### Let the tools enforce what they can

Tabs, and a good few other rules besides, live in an `.editorconfig` instead. This excerpt is from my FluentGwt repository:

```ini
root = true

[*]
indent_style = tab

[*.cs]
csharp_style_namespace_declarations = file_scoped:error
csharp_style_var_for_built_in_types = true:error
csharp_style_var_when_type_is_apparent = true:error
csharp_style_var_elsewhere = true:error
```

On its own, an `.editorconfig` mostly informs your editor. These two lines in a `Directory.Build.props` make the build enforce it:

```xml
<Project>
	<PropertyGroup>
		<EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
		<TreatWarningsAsErrors>true</TreatWarningsAsErrors>
	</PropertyGroup>
</Project>
```

To check, I wrote a small class the 2015 way, block-scoped namespace and explicit types, and built it against those settings on .NET 11. The build refused it with two errors (IDE0161 and IDE0007); the same class written today's way built cleanly. That's two rules an agent can't get wrong for longer than one build.

## Summary

You don't need a thousand lines to get most of the benefit. If you wanted to try this tomorrow, I'd:

- Derive your conventions from your own code, not from memory, and only from code that's yours alone.
- Throw out what was forced, diplomatic or the team's, however often it appears.
- Split every rule into a principle and a convention, so your preferences survive the language changing under them.
- Keep a rulings log, including the rules it got wrong.
- Stamp anything that can go stale with the version it held true for, and re-prove it when that changes.
- Let tools enforce what tools can, and keep the file for everything else.

So what would your agent get wrong about you?
