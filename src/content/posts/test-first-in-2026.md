---
title: "Test-first in 2026: test the application, not the classes"
description: Eleven years on from my first rant about testing, I still write the test first. What changed is what I test. Component tests through the real host, mocks only at the edge, and a Given/When/Then DSL that keeps them readable.
pubDate: 2026-12-06
tags: [testing, tdd, aspnet, dotnet]
---

In April 2015 I wrote a post about testing. It told you that skipping tests was unprofessional, that you were to blame, and asked whether you needed a slap. I've re-read it. I'd like to apologise to anyone who read it.

The tone has aged badly. The two rules at the heart of it haven't aged at all:

> There should always be at least one failing test before you write any implementation detail, and the implementation should never exceed the bounds of the test.

I still work that way, every day. What's changed over eleven years is *what* the test is pointed at. In 2015 it was a class. Today it's the application.

## The class-shaped test

Early in my career I worked with a developer whose code was unlike anything I'd seen - impossibly complex behaviour out of tiny, readable classes. They set me on the road to clean code and testing, and like a lot of people in that era, I took "unit" to mean *class*. One test class per production class. Every dependency mocked. Every method verified.

It works, for a while. Then you refactor. You split a class in two, or merge two services, or move a responsibility somewhere it belongs. The behaviour hasn't changed one bit, and yet forty tests go red, because they weren't testing behaviour. They were testing the *shape* of the code, and you've just changed the shape.

Worse, they all pass when the shape is wrong in ways that matter. Every class works in isolation, each with its dependencies lovingly mocked, and then the application falls over at startup because nobody registered one of them in the container. Each mock had confirmed a guess about how its neighbour behaves, and nothing ever checked the guess. Or a dependency changes its behaviour, and every mock still modelling the old one carries on reporting "good to go" until the real thing ships and it all falls apart.

## The application-shaped test

So these days the unit I test is a piece of behaviour, through the same front door a user would come through. For a web API, that means:

- The application runs on the real host, started the way it is in production - real `Program.cs`, real container, real middleware, routing, model binding and authorisation - all in memory, with no network involved.
- Wherever I own a collaborator, the test uses the real one, so my own services, my own mapping and my own validation all run.
- Mocks go only at the edge, on things I *don't* own and can't run in a test, such as someone else's API, a payment provider or an identity provider. Where I can run the real thing cheaply, I do; the database, for example, runs in a container rather than behind a mock.
- I assert on what a caller would see (status codes, response bodies, the message that got published), not on which private method was called how many times.

You might call these integration tests. I call them *component* tests, because they test one component end to end, and they're fast enough to run on every build. The name matters less than the property, which is that **you can rewrite everything behind the endpoint, and as long as the behaviour holds, not a single test changes.**

That's the property that makes test-first sustainable. When tests don't break on refactoring, you stop being scared of refactoring, and the code actually gets cleaned up.

## Still test-first

None of this loosens the discipline. The loop is the same one I wrote about in 2015:

1. Write a test for one behaviour, at the boundary. Watch it fail, and check it fails *for the right reason*.
2. Write the least code that makes it pass.
3. Refactor, with every test still green.

What helps is that the first failing test is usually the *composition* test. Can the application even build the thing? A real container gives a straight answer, and it fails loudly the day someone forgets a registration, rather than the day it reaches production.

## Making it readable

Component tests have a reputation for being long, and fair enough. Starting a host, arranging a user, stubbing an outbound call and making a request is a lot of ceremony to repeat in every test. The answer is what we'd do in production code - give the ceremony a name, and move it out of the way.

I've been doing that with a Given/When/Then pattern for years, and in October I finally published it as a library, [**FluentGwt**](https://github.com/smudge202/fluentgwt).<!-- live:given-when-then-without-the-gherkin --> [How it got there](/given-when-then-without-the-gherkin/) is a story of its own.<!-- else --><!-- end --> It's on NuGet, targets both .NET 10 and .NET 11, and runs on xunit v3. Each fact is a single expression that reads like the behaviour it pins down.

Say we have an endpoint, `GET /orders/{id}`. Orders come from another team's order history service, and a customer may only see their own. Here are the behaviours:

```csharp
public sealed partial class GetOrderTests
{
	private Fixture Context { get; } = new();

	[Fact]
	public Task WhenCustomerPlacedTheOrderThenResponseIsOk()
		=> Context
			.GivenOrderPlacedBy("C-1")
			.GivenClaim("customer_id", "C-1")
			.WhenGettingOrder()
			.Then(response => response.StatusCode.Should().Be(HttpStatusCode.OK));

	[Fact]
	public Task WhenAnotherCustomerPlacedTheOrderThenResponseIsForbidden()
		=> Context
			.GivenOrderPlacedBy("C-2")
			.GivenClaim("customer_id", "C-1")
			.WhenGettingOrder()
			.Then(response => response.StatusCode.Should().Be(HttpStatusCode.Forbidden));

	[Fact]
	public Task WhenCallerIsAnonymousThenResponseIsUnauthorized()
		=> Context
			.GivenOrderPlacedBy("C-1")
			.GivenAnonymousUser()
			.WhenGettingOrder()
			.Then(response => response.StatusCode.Should().Be(HttpStatusCode.Unauthorized));
}
```

Notice what isn't there. No host bootstrapping, no token generation, no mock setup, no JSON. Just the behaviour. The test names follow the same shape, so the test runner's output reads as a specification.

The ceremony lives in two partial files beside it. The fixture declares the application under test as follows:

```csharp
public sealed partial class GetOrderTests
{
	internal sealed class Fixture : ServiceFixture
	{
		public Fixture() => Api = ApplicationHost.For<Program>(this);

		public ApplicationHost Api { get; }

		public string OrderId { get; } = "O-1";
	}
}
```

`ApplicationHost.For<Program>` starts the real application in memory (it's built on `WebApplicationFactory`), once per test, so tests never share state. And the steps are plain extension methods:

```csharp
internal static class GetOrderTestsFluent
{
	public static Given<Fixture> GivenOrderPlacedBy(this Fixture fixture, string customerId)
		=> fixture.Given(x =>
		{
			x.Api.ConfigureServices(services => services
				.RedirectHttp<OrderHistory>()
				.RespondingWith(_ => new HttpResponseMessage(HttpStatusCode.OK)
				{
					Content = JsonContent.Create(new { x.OrderId, CustomerId = customerId }),
				}));
		});

	public static When<Fixture, HttpResponseMessage> WhenGettingOrder(this Given<Fixture> given)
		=> given.When((x, cancellationToken) => x.Api.CreateClient().GetAsync($"/orders/{x.OrderId}", cancellationToken));
}
```

Let's break down what's happening here.

`RedirectHttp<OrderHistory>()` catches the application's own typed `HttpClient` for the order history service and answers it in memory. That's the one mock in the whole test, and it sits at the edge, on something we don't own. Point it at a client the application never registered and the test fails, rather than letting a request slip out onto the network.

`GivenClaim` comes with the library. It swaps the handler behind every authentication scheme the application registers for a stub, keeping the scheme names, so `[Authorize]` and your policies behave as written. No tokens, no identity provider, no signing keys. Its sibling GivenAnonymousUser stubs the schemes the same way but signs nobody in, which is how the third test gets its 401.

Everything else is real. Routing, binding, the authorisation check that actually returns the 403, the mapping, the composition. Restructure all of it and these three tests don't change.

> *Note: the library does a fair bit more that I'll resist listing here - fake time, captured logs, seeded test data with a replayable seed when a test fails, and integration tests that must say why they need real I/O. The [README](https://github.com/smudge202/fluentgwt#readme) covers the lot.*

## Setting it up on .NET 10 or 11

A test project needs very little:

- `xunit.v3`, `AwesomeAssertions`, and `FluentGwt.Xunit` plus `FluentGwt.AspNetCore` (and `FluentGwt.Http` for `RedirectHttp`).
- `<OutputType>Exe</OutputType>`, because xunit v3 test projects are executables now.
- A `global.json` at the repository root opting into the new test platform:

  ```json
  { "test": { "runner": "Microsoft.Testing.Platform" } }
  ```

- Run it with `dotnet test --solution YourSolution.slnx`.

> *Note: xunit v3's default package runs on Microsoft.Testing.Platform rather than VSTest, so leave out `Microsoft.NET.Test.Sdk`. And the root really does mean the root, not beside the solution, because `dotnet` looks for `global.json` from the directory you run from, upwards. Each of those cost me a failed run to find, so you don't have to.*

## When a unit test still earns its place

I'm not dogmatic about this. Some code really is a pure function with a lot of edge cases - a pricing rule, a parser, a date calculation. Driving forty variations of that through HTTP would be slow and noisy, so I test it directly, with a theory and a table of cases. The rule of thumb is to test at the boundary of the *behaviour*, and occasionally the behaviour's boundary is a single method.

What I've stopped doing is mocking my own code to make that possible. If a class is hard to test without mocking its siblings, that's the class telling me something about its design.

## Summary

Your mileage will vary, so don't take any of this for gospel. But if I were starting a test suite tomorrow, I'd:

- Write the test first. That part is still non-negotiable.
- Test behaviour through the real host, not classes through their mocks.
- Only mock what you don't own, and run the real thing wherever it's cheap.
- Give the ceremony names, so a test reads as the behaviour it protects.

And if you're stuck with a suite that goes red every time you refactor, I'd like to hear about it. The comments are below.
