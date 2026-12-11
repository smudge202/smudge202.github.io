---
title: Given/When/Then without the Gherkin
description: I liked what Gherkin did for requirements and disliked what it did to test code. How a test pattern that followed me across two jobs and a stalled open-source attempt finally became a package I use at work and at home.
pubDate: 2026-12-30
tags: [testing, bdd, csharp, dotnet]
---

Back in 2016 I wrote [a post about a space game](/clean-space-worst-enemy/) and its requirements, and I wrote those requirements in Gherkin. The very first one looked like this:

```gherkin
Scenario: Name is unique
Given the name "HMSC Enterprise" has not been used before
When a user tries to name their vehicle "HMSC Enterprise"
Then the vehicle name "HMSC Enterprise" is allowed to be registered
```

I still think that's a good requirement. One behaviour, stated plainly, readable by anyone. Underneath it, though, there was a note I'd quite forgotten writing:

> _In case you wonder why names are repeated across all the steps, it's because each line of a scenario is a method call by the test runner._

That's the whole of this post in one line. The *shape* of a Gherkin scenario is brilliant. The machinery that turns each line into a method call is where the cost lives, and for most of the teams I've worked in, nobody was getting enough value to justify paying for that machinery.

It's a timely thing to think about, too. Tricentis [retired SpecFlow](https://reqnroll.net/news/2025/01/specflow-end-of-life-has-been-announced/) at the end of 2024, and a lot of .NET teams found themselves migrating to [Reqnroll](https://reqnroll.net/news/2024/02/from-specflow-to-reqnroll-why-and-how/), the community fork, whether they'd planned to or not. If you're one of them, it's a fair moment to ask whether you need the `.feature` files at all.

## What Gherkin gets right

Let me be clear - my argument isn't that there's anything wrong with Gherkin. There's a lot I like about it:

- Each scenario holds one requirement. Given some state, when something happens, then this should be true. It forces you to say what you actually mean.
- It's a shared language. A product owner can read it. A tester can write it. A developer can argue with it in sprint planning, and I usually did.
- The specification and the test are the same artefact (sort of), so they're living documentation that can't drift apart without something going red.

I'll admit the Given/When/Then shape has been the backbone of how I write tests for years.

## What it costs

There's a bit that doesn't make the brochure, and it's one that two of the three people around a scenario rarely see. The product owner writes the story, the tester writes the scenario (in my experience, scenarios were handed over far more often than written together), and both quite reasonably consider the requirement done. The developer is the one who pays the greater cost (in my plentifully biased opinion).

Every line of that scenario needs a binding - a method, tagged with a pattern, that the runner matches the line against. Something like the following:

```csharp
[Binding]
public sealed class VehicleNamingSteps(NamingContext context)
{
	[Given("the name {string} has not been used before")]
	public void GivenTheNameHasNotBeenUsedBefore(string name)
		=> context.Registry.Release(name);

	[When("a user tries to name their vehicle {string}")]
	public async Task WhenAUserTriesToNameTheirVehicle(string name)
		=> context.Result = await context.Naming.Register(name);

	[Then("the vehicle name {string} is allowed to be registered")]
	public void ThenTheVehicleNameIsAllowedToBeRegistered(string name)
		=> context.Result.Should().Be(Registration.Allowed(name));
}
```

As you can see, there's now a layer of patterns between the requirement and the code. In my SpecFlow days those were regular expressions, which are one of my least favourite things to write. Whilst I can cobble them together in basic form, I'll always reach for a cheat sheet to confirm the syntax I loosely recollect. Reqnroll defaults to the far friendlier Cucumber Expressions these days, as above, which spares me the cheat sheet. It doesn't change the bigger cost, though. Every step is now a string that has to match another string, and only the test runner checks that it does.

That string-matching layer gives me a few qualms compared with my day-to-day code.

The compiler can't see through the strings. The IDE extensions have come a long way, and Go to Definition works, and unbound steps get highlighted once you've built. But rename a step in the `.feature` file and nothing fails to build; by default, the scenario just runs as pending. Rename a step with parameters and you're updating both sides by hand.

Variation means more phrases. Granted, state travels through a context object you can't see from the scenario, and the fluent tests I'll show later carry theirs on a fixture too, so that alone isn't the difference. The difference is that a Gherkin step can only vary by what its phrase carries, so a new variation tends to mean a new phrase, and often a new binding.

Steps want to be reused, and phrasing fights it. "a user tries to name their vehicle" and "the player tries to name their vehicle" are two bindings unless somebody notices and adds an alternation. So somebody has to keep noticing, forever.

The shared step classes grow, too. Give it a year and `CommonSteps.cs` is the junk drawer of the test suite.

And that's assuming the scenario arrives in a shape the developer is happy to bind. A scenario written for people often reads more like this:

```gherkin
Scenario: Name is unique
Given a vehicle name nobody has used
When the user names their vehicle
Then the name is accepted
```

It reads perfectly well, and it's bindable, too. The Given can pick an unused name and put it in the context, and the When and the Then can read it back from there. Cucumber's own guidance prefers that declarative style. But now the name lives somewhere the scenario doesn't show, and whether that's acceptable is a call the developer has to make.

Where I worked, we tended to make it the other way, and rewrote scenarios so their values travelled visibly from line to line. The tester then had to either accept the rewrite at face value or contest it, and the pair went through the same rigmarole again next sprint. That's the tedium not every stakeholder sees, and it's why my 2016 scenarios said "HMSC Enterprise" three times. It was a choice, not a rule of Gherkin, but it was a choice we kept having to make, and explain.

None of that is a reason to never use it. It's a price. The question is whether you're getting enough for it.

## Where SpecFlow earns its keep

At one previous job, I'd say we were. Or, at the very least, it kept a decent-sized test team very busy, because they'd been taught SpecFlow's syntax. They wrote `.feature` files themselves, based on the product owner's user stories, and those files constantly needed correcting by developers so the steps stayed reusable, which is the phrasing problem above with real people attached.

There was a pattern in who needed the fewest corrections, too. The testers who wrote the best Gherkin were the ones who'd worked out how a value travels from one step to the next, because they could see the development flow behind the syntax as well as the plain English test. By that point, they were halfway to being developers themselves. More than a few of them made the move. Good for them, but it meant that the people best at writing scenarios kept leaving the team that wrote them.

Still, the price was worth paying there, because the scenarios were being read and written by people who weren't writing the code. The shared language was actually being shared.

That's the test I'd apply to any team - **Gherkin pays for its wiring when somebody other than the engineers reads or writes the scenarios.** If your developers are writing the Gherkin, you're maintaining a translation layer for an audience that isn't there.

## The demo nobody needed

At a later job, said audience was indeed not there. The team was a product owner, a handful of developers and a couple of server admins, and no testers at all.

Having used SpecFlow extensively before, I put together a demo to see whether the team wanted it - a few feature files with their bindings, tagged `@ignore` from the very first commit, every step a placeholder. It was a proposal, not a test suite.

It never got past the proposal, and rightly so. The one person who might have read the scenarios had nowhere near the time to learn the syntax, let alone the dev-friendly nuances, and certainly not enough to make the cost of the wiring worthwhile. Engineers were going to be the ones translating user stories (or vague whims from above, \*/cough\*) into tests either way, so it made far more sense to give the engineers a language *they* could wire in quickly.

So that's what we used. Each test class became a partial class split across files, with the facts in one, a fixture holding the test's state in another, and the Given and When steps as extension methods in a third. A test from that era read something like this:

```csharp
[Fact]
public async Task EmptyEmailReturnsBadRequest() => await GivenDefaultConfiguration()
	.GivenUserIsAuthenticated()
	.Given(fixture => fixture.Email = string.Empty)
	.GivenRequest()
	.WhenSubscribing()
	.Then(response => response.StatusCode.Should().Be(StatusCodes.Status400BadRequest));
```

Same shape as the Gherkin. One behaviour, readable top to bottom. But every step is a method that the compiler knows about, so a rename is a rename, and a test that calls a step that doesn't exist doesn't build. The fixture carries the state, so nothing needs repeating. And when a step needs a variation, the test says so inline with a lambda rather than growing another binding.

The new test projects that followed were all written that way. The demo stayed where it was, ignored.

## Starting again, on purpose

When I left, the library stayed behind. I'd written most of it, but it was written for that company, on their time, so it was theirs. I don't take a company's code with me when I go, however much of it is "mine".

So in 2021 I started again from an empty repository, with nothing in it but a licence and a README. I'll admit there's a commit in that first month titled "add missing tests (rider tripping balls)". Not every day is a good IDE day.

Starting from nothing was a principle, but it was also an opportunity. The first version had grown out of greenfield codebases, iteratively, which meant that a few things had been bolted on later rather than designed in. The obvious one was that it only ever started from a fixture. There was no plain Given/When/Then you could use on its own, with nothing set up. This time I wanted the generic chain first, and the fixture-based style built on top of it.

The other was a method called `.Postpone()`. Some steps couldn't run in the order they were written. You can't resolve a service from a container whilst you're still registering services into it, so a step that resolved something had to be pushed back until the registrations were done. `.Postpone()` postponed execution of the preceding line, so it could land later, once the fixture was in the state you needed. If you found that sentence tricky to parse, agreed; it always felt awkward, and I assumed that, starting from scratch, I'd find a better way.

I'll come back to whether I did...

## State and transitions

By 2023 I had a different problem. In trying to appease a fictional mass of users instead of writing against an iterative codebase, I'd been too generous with overloads. `Given` could take a lambda that did something, or a value to store, or a name and a value, or a key and a value, on a chain that did or didn't have a target. Several of those overlapped, and working out which one the compiler would pick took more thought than the free time I had to spare for it.

The fix was to admit that `Given` had been doing two different jobs:

- *State* is a value the test stores on the chain to use later, such as `Given(value)` or `Given(name, value)`, read back with `Get<Value>(name)`.
- A step that changes the world, such as `Given(x => ...)`, a lambda that does something, is a *transition*.

Once those had names, the overloads could be sorted into two families that don't trip over each other. A step that needs both reads like this:

```csharp
public static Given<Fixture> GivenCustomer(this Given<Fixture> given, string tier)
	=> given
		.Given("tier", tier)
		.Given((x, state) => x.Customers
			.Setup(m => m.Tier(x.Order.CustomerId, It.IsAny<CancellationToken>()))
			.ReturnsAsync(state.Get<string>("tier")));
```

The first `Given` stores the tier; the second is a transition that sets up a mock to return it. Even now there's one corner that needs a rule, because a method group has a natural delegate type, so it fits the store-a-value overload as well as the transition one. The library ranks the state overload below every transition, so a method group is always treated as a step. That's the kind of decision that used to take me an entire evening, and a glass of wine, staring at a wall to reach. Writing down the distinction is what made it quick.

## Years on a shelf

And then it sat there, for years.

Not because I didn't want it. It simply wasn't published anywhere I could use it, and making it publishable (versioning, packaging, documentation, CI, a README a stranger could follow) was a chunk of work I never had the time for. There were edge cases that still weren't resolving in the direction I wanted, and the mass-appeasing extensibility meant that any modification required a large cognitive ingest just to open the solution, let alone make a change.

So in the meantime I went back to good old arrange, act, assert - plain xunit tests, two or three blocks of code, with the arrange optional, along these lines:

```csharp
[Fact]
public async Task UnusedNameIsAllowed()
{
	var naming = new VehicleNaming(new InMemoryRegistry());

	var result = await naming.Register("HMSC Enterprise");

	result.Should().Be(Registration.Allowed("HMSC Enterprise"));
}
```

I've no problem with that. It's a tried and true pattern, and as long as the blocks stay small, I can scan it nearly as quickly as a fluent chain. Not everybody reads tests that way, though, and when the blocks couldn't be kept small, I ended up writing fluent-sounding methods to encompass them.

What changed this year was AI. More specifically, getting an AI agent to the point where I trusted it to help me build a library *my* way - my conventions, my coding and test style, my idea of done. I've written about how that works in [Teaching an agent how I write code](/teaching-conventions/), and in [several other related posts](/tags/ai/). The short version is that the loose ends that had sat on my list for years became work I could actually get through at last.

So the library got a name, FluentGwt, and went onto NuGet in October. It now runs on .NET 10 and 11 with xunit v3, and I use it in both my day job and my hobby projects. If you want to see what it looks like in a real test suite, [Test-first in 2026](/test-first-in-2026/) walks through one - component tests against the real host, with the ceremony hidden behind named steps.

## And `.Postpone()`?

I said I'd come back to it. Two jobs and a complete rewrite later, it's still there. It's called `.Deferred()` now:

```csharp
public static Given<Fixture> GivenOrderOnFile(this Given<Fixture> given)
	=> given
		.Given(async (x, cancellationToken) =>
		{
			await using var scope = x.Resolve<IServiceScopeFactory>().CreateAsyncScope();
			var orders = scope.ServiceProvider.GetRequiredService<OrderStore>();
			await orders.Save(x.Order, cancellationToken);
		})
		.Deferred();
```

So no, I didn't find a way to make it disappear. What I found was two ways to need it less.

The most common reason to defer is gone. Starting the application host used to be a step you had to defer yourself, and every step that seeded the running host had to be deferred after it. Now the host starts automatically, after every immediate step and before every deferred one, however the chain is written.

Forgetting to defer is now a compiler warning, too. The package ships an analyser. Resolve from the container in an immediate step and then register a service later in the same chain, and you get a warning on the line, with a code fix that appends `.Deferred()` for you. You used to get an exception at run time, so far from the line that caused it that you'd spend all afternoon kicking yourself, trying to work out what had actually gone awry.

Sometimes the better way isn't removing the awkward thing. It's making sure you only reach for it when you actually need it, and the tools tell you when you've forgotten to do so.

## Singing from the same hymn sheet

There's a problem I haven't mentioned yet, and no syntax fixes it. Writing a scenario down doesn't mean that everyone agrees on what it says. That's true even of the product owner and tester who wrote it, never mind the developer who has to build it.

Many a time, in my experience, a developer has read a spec differently from how it was intended. They're the one writing the code behind it, so they make the test go green on *their* interpretation. That passes review more often than not, because the reviewer has spent the day chipping away at the marketing upload APIs and hasn't stopped to think about how warehouse stock refills should actually work. They lack the context to question it, let alone correct it.

The testers don't necessarily catch it either. A different tester picks up the scenario, reads it the way the first tester meant it, and goes to ask the developer why the system doesn't do that. The developer confidently corrects them: "no, no, it works this way." Depending on how the team works, how the company's practices are defined, and whether it rained last Tuesday, that interpretation could well be what ships, despite it not being what the user wanted.

Every link in the chain (user, product owner, tester, developer, tester, maybe the product owner again, and back to the user) can get it wrong, and it takes a lot of checks and balances to catch it when one does. Switching to FluentGwt or its ilk doesn't catch those cases, of course. Moving where the conversations happen may or may not help. BDD's own answer is the *three amigos*: product owner, tester and developer at one table, writing the scenarios together. It's a good practice, and I've also watched three amigos have that very conversation and walk away with three interpretations. It doesn't guarantee anything either. What does help is shortening the distance between the person with the expectation and the test that claims to meet it.

## The shared language, the other way round

One observation has held from that first fluent library to the present. In almost every company I've worked for, there's been at least one person outside engineering who's curious how things actually work. Where I am now, it's a colleague on the operations side. When they ask me how something behaves, I don't describe it from memory. I open the tests.

Take the example from the FluentGwt README:

```csharp
[Fact]
public Task WhenStockIsAvailableThenOrderIsAccepted()
	=> Context
		.GivenOrdering()
		.GivenStock(5)
		.WhenPlacingOrder(x => x.Quantity = 2)
		.Then(result => result.Status.Should().Be(PlacementStatus.Accepted));
```

I can paste that as it is, and it mostly reads. If I've got a minute, I put the spaces back, so it reads *given ordering, given 5 in stock, when placing an order for 2, then the order is accepted*. That's a scenario. It came out of the code rather than going into it, so it describes what the system does today, not what somebody remembers asking for.

And it doesn't stop at reading. Once someone can read a scenario, the next thing they say is "what if…?" What if there are only 2 in stock and they order 3? Often the steps are already there - `.GivenStock(2)`, `.WhenPlacingOrder(x => x.Quantity = 3)`, run it, and they have their answer in less time than it took to ask.

Sometimes the step isn't there. They ask about a customer whose account is on hold, and there's no `GivenAccountOnHold()` to reach for. That gap is telling in its own right, because they've asked after a case I hadn't accounted for. So I write the step and the test. Even if the behaviour turns out to be just what they'd hoped and nothing needs to change, they clearly had an expectation, and a test that pins it down protects it from whoever changes that code next. It proves nothing new today. It might save someone a bad day later.

In fairness, Gherkin has an answer here too, and in one way a better one. A Scenario Outline with an Examples table lets someone add that row themselves, 2 in stock and an order of 3, without touching a binding. With FluentGwt, they have to ask me. Which suits better depends on who's asking: someone who'll happily edit a table gets more from Gherkin, and someone who'd rather ask gets a quick answer either way. And yes, putting the spaces back is a translation of sorts, but it's one I do on demand, not a layer everyone has to maintain.

That's the shared language Gherkin promised, just flowing in the opposite direction. I'm no longer asking people to write a syntax I'll have to rewrite. I'm handing them sentences the code already wrote.

## Summary

Your team isn't my team, so don't take any of this for gospel. But if you're weighing up Gherkin, or whether to stay on it after the SpecFlow migration, I'd:

- Keep the shape, since Given/When/Then is the best way I know to write a requirement down, in any syntax.
- Only pay for the wiring if someone's reading. If testers or product owners read and write your scenarios themselves, Gherkin earns its keep. If it's only engineers, write the steps in the language the engineers already use.
- Name steps for the reader. A test should read as the behaviour it protects, whatever it's written in. Then the people who'll never write a test can still read one, and ask it "what if?"
- When a helper keeps following you between codebases, make it a package. It took me far too long to take my own advice on that one.

And if your team is happily running Gherkin with no testers in sight, I'd like to hear how. The comments are below.
