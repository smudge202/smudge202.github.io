---
title: Who reviews the agent?
searchTitle: Why structure still matters when an AI writes the code
description: An agent wrote most of the code for my MonoGame series, under conventions I've spent years on, and I reviewed every line. What it got plausibly wrong, what caught it, and why structure is how you check code you didn't type.
pubDate: 2027-01-03
tags: [ai, monogame, dotnet]
---

Over the last few weeks I've written a series on [enterprise patterns in MonoGame](/monogame-di/), covering dependency injection, the Generic Host, a scope per frame and `await` in the game loop. Somewhere in the middle of it, I found myself asking a question I'd expect a fair few readers to ask. If an experienced developer can ask their own agent to put all of that structure in place, why should anyone learn the patterns at all?

So let me be plain about how the series was made. An agent wrote most of the sample code, working under the C# conventions I've spent years refining (I wrote about [teaching those conventions](/teaching-conventions/) separately). And I reviewed every line of it.

## Reading it like a junior's

Reviewing every line is the hardest part of all this to describe, and probably the least transferable. An agent's code reads a lot like the code of a junior developer who's only recently joined the team. Every so often it surprises you with something clever, and my first reaction is suspicion. Somewhere along the way a pattern was picked up, from a particularly good Stack Overflow answer or similar, and the question is whether it actually fits this particular puzzle. So I work backwards from the trick to the reasoning that probably produced it, and check that reasoning holds here. I can also read it as if I were the junior. It's a jaded impression, and not an accurate one, but it's close enough to find the questions a junior would ask.

Then I debug every line, in my head. Compiled code doesn't run from top to bottom like a script, so that means jumping up, down and sideways to follow the flow of execution, whilst holding on to the state that matters, if not all of it then at least the parts that smell. It catches more than you'd think. When I end up somewhere grey, that's when the real debugger comes out, or, with an agent to hand, I ask it the question I'd otherwise have stepped through the debugger to answer.

That last part needs care. Ask an agent something that sounds even slightly critical and most will fold straight into compliance, agreeing with whatever they think you're getting at. They're eager to please, and being right comes a distant second. It's the same reason that, as we'll see, I give a reviewing agent a side to argue rather than asking it what it thinks.

How long does all that take? It depends, and the code is the last thing it depends on. First comes how sharp I happen to be that day, what else is going on in my life and what's playing in my headphones, and only then how hard the code is to follow and how much experience I actually have in the area it's working in. In some cases, if not many, it at least *feels* as though reviewing the code takes longer than writing it myself would have. But the goal is the same as it is with a junior. Every mistake I catch goes back into my conventions, the way a junior's mistakes go back into their understanding. An agent doesn't reliably carry lessons from one session to the next, so the conventions have to do its learning for it.

What follows is what that review turned up, and why I think it answers the question.

## Fire and forget?

My conventions are strict about async code and about failures. Never block on async work, never write an empty `catch` (or one that holds nothing but a comment), and the test library I wrote ships analysers that refuse both a discarded test chain and an async delegate that would run as `async void`. The agent followed every bit of it.

So when the sample needed to start loading a saved count without waiting for it, it didn't write `async void`. It wrote this:

```csharp
_ = Load();
```

No `async void`, no empty `catch`, nothing blocking. Rules obeyed, job done?

**Wrong.** The discard is the idiomatic way to say "fire and forget", and it breaks the intent of every one of those rules whilst obeying their letter. A discarded task holds on to any exception it throws, and unless something is listening for unobserved exceptions, nobody ever looks, so the failure disappears. There isn't a `catch` in sight, empty or otherwise, and the exception is swallowed all the same. That's arguably worse than the `async void` the rules were written to prevent, which at least crashes where you can see it.

The same review found its cousin. The save code caught `IOException` and logged it, which is right, but a read-only save folder throws `UnauthorizedAccessException`, which isn't an `IOException`. The first time a player's folder was locked down, saving would have stopped without a word.

What replaced the discard keeps the task and checks it on every update, so an unexpected exception fails loudly on the game thread:

```csharp
private static void RethrowIfFaulted(Task task)
{
	if (task.Exception?.InnerException is { } failure)
		ExceptionDispatchInfo.Throw(failure);
}
```

`RethrowIfFaulted` runs against the load and the save on every update. While a task is still running, or once it's finished cleanly, it does nothing. If the task faulted, `ExceptionDispatchInfo` throws the original exception again, with its stack trace intact, on the game thread where nobody can miss it. The failures the game expects, like a locked or corrupt save file, are caught and logged inside the task itself, so only the surprises get this far.

## Bitten once

I spotted the discard because it's exactly the mistake I'd expect from a junior. Knowing about things like `async void` is surprisingly niche, and I can't fully say why, except that until one of them has genuinely bitten you, it never quite seems to register. It bit me once, in a junior's code that I reviewed and waved through. Had I written it myself I'd have stopped to think, but in a casual review an `async void` simply doesn't stand out. Not long after, I started noticing it in other people's writing, [David Fowler's async guidance](https://github.com/davidfowl/AspNetCoreDiagnosticScenarios/blob/master/AsyncGuidance.md) among it, which put words to an unease I hadn't been able to name.

I'm old enough to have been writing code before .NET existed, and (without meaning any of that to sound as smug, or as decrepit, as it does) I've had to argue for just about every language feature, framework and increment Microsoft has shipped since. MVC, for example, was one of many, *many* such fights. I fought tooth and nail for it, and arguing its merits meant hearing a whole company's worth of objections, every single time. You don't win those arguments without knowing exactly why each new thing exists.

The same goes for my conventions, which record the why behind every rule alongside the rule itself. That's the whole point of [writing them down the way I do](/teaching-conventions/). So the agent had the why. What it didn't have were the bruises, a couple of decades' worth, and the instinct they leave behind for spotting the same danger in a shape the rule never named.

Rules capture what you've learned, and an agent that follows rules finds the next hole along. It's the same reason [my agents work behind guards](/three-guards/) rather than instructions alone. An agent will very helpfully do your bidding by working *around* your rules, so the ones that really matter have to be enforced by something it can't talk its way past.

## Plausible isn't correct

The harder mistakes weren't rule breaks at all. They were claims and designs that came with perfectly reasonable explanations, and were wrong in ways no convention covers.

For part two, the agent described what the two hosting packages on NuGet did, from the code in their GitHub repositories. Both claimed the `MonoGame` namespace without, as far as I could tell, being anything to do with the MonoGame team, and after years of watching supply chain attacks get more common, that alone made me wary. I asked whether anyone had actually decompiled the DLLs, or whether we were assuming that the repositories held what NuGet ships. Neither package could be tied back to its repository, so it was an assumption. The code did match in the end, but only because we went and looked.

The source generator in part three hides the per-frame scope from the code that uses it, and the agent's explanation called that service location "at the engine's edge". Read back, the post was saying that service locators are bad, so here's one that writes itself, with no reason given for why that was any better. There was a good reason, and ASP.NET Core's middleware has been making it for years, but it took asking to find it.

Part three's first sample used a per-frame scope to stop two bounce sounds stacking when the square hit a corner. It read well, but a sound lasts far longer than a frame, so two bounces in consecutive frames would still overlap. Fixing it properly gave the sample a much better reason to have a scope at all.

Then there was the pool. I floated the idea of pooling the per-frame scopes, and the agent built one. But one scope, held for the whole game and reset every frame, is a set of singletons with extra steps, and its isolation is only ever as good as the reset.

No rule would have caught any of those mistakes. Each one took a question, and the questions came from nowhere more special than reading closely. I never actually heard the stacked sounds, because I hadn't played the sample long enough to. I reasoned them out whilst debugging it in my head. The counter-argument for the source generator I already knew; it just wasn't anywhere in the post, so I asked the agent to make it.

Some take longer. In part four, channels were pitched as the natural fit for networking, and something about it simply felt wrong, the way a code smell does before you can name it. It took me a few laps of the building, walking away, walking back and looking again, before I could say what. If a game does networking, its own rules about timing and ordering should pick the plumbing, not the other way round.

## Structure is how you check what you didn't type

The patterns in the series aren't just there for humans. Small classes, constructor injection and game components that don't need a window are what made every piece of the sample testable without running the game, and testability is how you check work you didn't write.

That's where game developers tend to push back. Not that a game can't be tested, but that shaping one to be testable isn't worth the effort. I heard plenty of that when I spent a month [watching game developers stream](/industry/), years ago. With an agent writing the code, I'd argue that it's worth more than ever.

I review the code first, almost always. I need it in my head before I look at the tests, or I can't judge whether they cover it. Then I read the tests far more closely than I read the code. The code is where the meat is, but the tests are where I find out whether the product actually does what it should.

The tests, written before the code they tested, caught real bugs:

- A count of corners taken at the start of a load rather than the end, so a corner hit whilst the load was in flight would never have been saved.
- The hang on exit from [part two](/monogame-generic-host/), reproduced in a test that failed with a five-second timeout before the fix existed.
- A set of tests that had been quietly running "the game thread" on whichever thread an `await` in the test happened to resume on. A guard added to the code exposed it, and the fault was in the tests.

I've written my share of tests that went green or red for the wrong reason, and agents do it even more than I do. Breaking the code on purpose, then checking the tests noticed, caught a test that would have passed with the very bug it was written for still in place. That's [mutation testing](https://learn.microsoft.com/en-us/dotnet/core/testing/mutation-testing), done by hand, and Stryker.NET will do it across a whole codebase if you'd rather not.

An agent needs more of this structure than a junior does, not less. The way it obeys a rule whilst missing its point is different enough from how people go wrong that you have to build for it. If a junior did that as often, I'd probably be justified in letting them go. With an agent, I can at least work backwards to the reasoning, even when I don't agree with it.

Without that structure, I suspect that at least some of those bugs would have shipped.

## Measuring got cheap. Knowing what to measure didn't.

The agent measured things that would each have cost me an evening. Ten simulated minutes of garbage collection at three different budgets, the same again compiled ahead of time, and what each `await` costs through the game loop. Each took minutes, and each settled an argument with numbers.

But the questions were mine. When I asked for the numbers on pooling the per-frame scopes, the question I was really asking was whether a pool was viable at all. The benchmark answered the question I'd typed, and very convincingly, so I asked the question I'd actually intended. Performance alone was never going to settle it.

Deciding what not to measure was mine too. I own an Xbox, one of the recent ones, and it mostly gathers dust. Measuring on it would have meant getting MonoGame's console support, which is only open to approved console developers, and that alone was enough to put me off. If it put me off even slightly, it'll put off most hobbyists, and they're most of the people reading this.

## Review the reviewer

Before any post in the series was done, I handed it to an agent and asked it to argue against what I'd written. Not "review this", which gets you polite agreement, but something closer to a hostile witness with a sense of fairness. A few things made the difference:

- Give it only the post, because a reviewer that already knows the reasoning behind a piece of writing is half persuaded before it starts.
- Ask it to argue, as fairly as it can, for whatever the post argues against. The game developer who thinks enterprise patterns have no place in a game loop, say.
- Every objection has to come with a primary source and a verbatim quote, and anything it can't verify goes in a separate list.
- As well as errors, have it name everything a critic of the post would get right that the post hasn't owned up to.

In part four, the reviewing agent caught the channels sample firing and forgetting its background work, the very thing the same post had just argued against. In part three, its point was that pooling with a reset isn't some fringe idea, because EF Core does it for database contexts, and the post is fairer for saying so. Most of the shaky claims about Godot, Microsoft's container and the consoles that I'll get to later fell to the reviewing agent as well, because it checked each one against its source.

Not all of its findings were real, though. It reported a race condition, with complete confidence, in code that didn't have one. An agent's output, its reviews included, is a claim to check.

## A thinning signal

One more worry. The pieces of it are well researched, but putting them together is my own hypothesis rather than something I can show you. The mistakes I kept catching weren't random. They were the *common* way of doing things, slightly wrong. `_ =` is everywhere in public code. The reasons not to use it are written down far less often.

Models trained indiscriminately on the output of other models [lose the rare parts of what they learned first](https://www.nature.com/articles/s41586-024-07566-y), and the rare parts are exactly where the nuance lives. Meanwhile, the [dark forest theory of the internet](https://www.ystrickler.com/the-dark-forest-theory-of-the-internet/) describes people with something to say retreating to private spaces as the public web fills with noise.

I can vouch for the reading side of that myself. I read far fewer technical posts than I used to, and the reason is AI slop. I couldn't tell you exactly what gives it away. Like a code smell, it's just obvious, and I suspect that not being able to name it is the only reason I can still spot it. The moment someone does name it, the models will learn to stop doing it.

It's become a case of not seeing the wood for the trees, so unless a friend I trust sends me something, I don't read it. That's a shame, because what I used to get from a good post was validation. Finding someone who'd hit the same problem meant that I wasn't alone with it, and once it had a name, I could warn others. Nor am I immune from the other side of it. I read my share of confident summaries written by models, and I can only spot the problems in them because I built up enough experience before all this started.

Put the retreat and the research together and the hard-won "why" gets scarcer in what agents learn from, whilst the plausible "what" gets more common. If that's right, the mistakes I've described will only get more likely.

Which is as good a reason as I know for writing this sort of thing in public, bruises and all, even if the next model to learn from it never says where its bruises came from.

## Go to the source

If the signal is thinning, the answer on the reading side is to go to where it started.

While writing this, I asked whether `ValueTask` would have cut the cost of an `await`. I had a vague memory of reading about some optimisations years ago, and that was all. The agent said it wouldn't, and measured it twice to prove the point. Both measurements agreed with it, because of how it had set them up, in ways that happened to hide the very saving in question. So how much should I trust a memory I couldn't place, against a model trained on today's internet? Neither, as it turned out. Stephen Toub's post on [pooling `async ValueTask` methods](https://devblogs.microsoft.com/dotnet/async-valuetask-pooling-in-net-5/) was the article I'd half remembered, and once the measurement was set up the way game code actually calls an async method, with .NET's pooling builder switched on for that method, it saved about a hundred bytes a call.

Several of its other confident claims fell over the moment they met a primary source. The agent said Godot added its synchronisation context in 2018, and the pull request itself showed that the context already existed and was only being installed earlier. It wrote as though Microsoft's container always refuses a singleton that depends on a scoped service, and Microsoft's own documentation says that check is only on by default in Development. And it claimed that today's consoles are much closer to desktop because MonoGame is moving them to NativeAOT, and MonoGame's issue tracker shows only the Switch confirmed, with the older runtime not yet scheduled to retire.

The claims that held up all came from the source. MonoGame's game loop, decompiled from the shipped assembly. Microsoft's documentation, quoted rather than paraphrased. The .NET Compact Framework team's own 2006 post on how the Xbox 360's garbage collector worked. And when the source didn't settle it, a measurement did.

It's tempting to assume that a model knows history best, since history has had the longest to be written about. I suspect that it's the other way round. Godot's change was eight years old and had already been retold into something it wasn't, and the only reliable account of the Xbox 360's garbage collector was the team's own post from twenty years ago. The older the fact, the more retellings stand between the model and the source.

None of this started with AI, mind. Back in my angrier days, colleagues would greet me in the morning with "have you seen this?", knowingly pointing me at a LinkedIn post by some poor junior or mid-level developer. It would be confidently wrong, in a tone that would mislead every junior who came across it after them, and I'd duly tear it apart in the comments. I've (mostly) learned to leave them be. But those posts never went anywhere. They're part of what the models learned from, and a confident retelling doesn't get any less confident for being repeated.

So going to the source was always good advice. It matters more now, because a confident post at least comes with a name, a date and, now and then, someone like me tearing it apart underneath. A model's summary of it keeps the confidence and loses all three.

## Summary

An agent can write a great deal of good code, and it will follow your rules to the letter. It took my years of mistakes, my conventions and my questions to catch what it got plausibly wrong. If you're handing code to an agent tomorrow, these are the things I'd hold on to:

- Conventions, written down. They'll narrow the mistakes, even if they never end them.
- The reason behind every rule, because the next mistake will find its way round the rule itself.
- Structure that makes code testable, with the tests written first and the code broken on purpose to prove they'd notice.
- A healthy suspicion of every agent's output, its reviews included.
- The source itself, whether that's the code, the official documentation or the words of the people who built it, and a measurement for when none of those settle it.

What did your agent get plausibly wrong this week?
