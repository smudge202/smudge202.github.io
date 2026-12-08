---
title: Abstraction without the I
searchTitle: "C# abstraction and interfaces without the I prefix"
description: What "abstraction" actually means, why constructor injection is the means rather than the end, and why my interfaces don't start with an I.
pubDate: 2026-12-13
tags: [csharp, dotnet, architecture]
---

"Abstraction" is one of those words we all use and rarely stop to define. Look it up and you'll find it as an adjective, a verb and a noun, each with more than one meaning, so it's no wonder conversations about it go in circles.

It isn't the `abstract` keyword, for a start. That's related, but when people talk about "adding an abstraction", they rarely mean a class you're forced to inherit from. So what *do* we mean?

## Messages, not method calls

I find the best place to start is with [Alan Kay](https://en.wikipedia.org/wiki/Alan_Kay), one of the fathers of object-orientated programming, who described it like this:

> OOP to me means only messaging, local retention and protection and hiding of state-process, and extreme late-binding of all things.

Messaging is the part that matters here. When you send someone a message, you don't know what they'll do with it. All you can observe is their reply. You don't know who'll answer, or how they'll go about it, and you shouldn't need to.

That, for me, is the heart of abstraction, and it's the definition I've used for over a decade:

> Abstraction is the technique employed to remove unnecessary implementation detail in order to provide a relevant, clean context for consumers.

The consumer gets to say *what* it needs. Who answers, and how, is somebody else's problem.

## A small example

Here's some code that works perfectly well, and that most of us have written at some point:

```csharp
internal sealed class PlaceOrder
{
	public void Place(string[] args)
	{
		var order = new ArgumentParser().Parse(args);

		using var database = new OrdersDatabase();
		database.Store(order);

		Console.WriteLine($"Order {order.Id} has been placed");
	}
}
```

It reads nicely. The details of parsing and storing are tucked away inside `ArgumentParser` and `OrdersDatabase`, so you could argue it's already abstracted.

But look at what `PlaceOrder` still knows. It knows the *names* of the classes that do the work. It knows how to construct them. It knows the database needs disposing. And it knows that "telling someone" means writing to the console. Change any of those and `PlaceOrder` changes too, even though placing an order hasn't changed at all. In Alan Kay's terms, it isn't sending messages. It's walking over to the other desk and doing the job itself.

## Saying what you need

Here's the same thing, with `PlaceOrder` only saying what it needs:

```csharp
internal sealed class PlaceOrder(OrderParser parser, OrderStore store, ILogger<PlaceOrder> logger)
{
	public async Task Place(string[] args, CancellationToken cancellationToken = default)
	{
		var order = parser.Parse(args);
		await store.Store(order, cancellationToken);
		logger.LogInformation("Order {OrderId} has been placed", order.Id);
	}
}
```

`PlaceOrder` now asks for something that can parse an order, something that can store one, and somewhere to say it's done. It doesn't know what's behind any of them. Store it in SQL, in a queue, in a test's in-memory list: `PlaceOrder` never finds out, and never needs to change.

You'll have noticed the dependencies arrive through the constructor. That's *dependency injection*, and it's worth being clear about its role. It isn't the goal. It's the most straightforward way to *get* the goal, which is a consumer that only knows what it needs. You can inject concrete classes all day long and still have code that knows far too much.

## So who does know?

Somebody has to decide that `OrderStore` means SQL today. That decision gets made in exactly one place: the *Composition Root*, a term I'll happily credit to [Mark Seemann's write-up](https://blog.ploeh.dk/2011/07/28/CompositionRoot/), which is still the clearest explanation I know of.

In a modern .NET application the root is `Program.cs`, and each feature contributes its own registrations through an `AddX` method, the same way Microsoft's own libraries do:

```csharp
public static class DependencyInjection
{
	public static IServiceCollection AddOrdering(this IServiceCollection services)
	{
		services.TryAddTransient<OrderParser, ArgumentOrderParser>();
		services.TryAddTransient<OrderStore, SqlOrderStore>();
		services.TryAddTransient<PlaceOrder>();
		return services;
	}
}
```

`TryAdd` means a host that registers its own `OrderStore` wins, which is exactly what you want when a test, or a different application, needs a different answer.

The one rule I'm strict about: **only the root asks the container for things.** A class that reaches into the container to fetch its own dependencies has quietly gone back to knowing what it needs *and* where to get it. That's the *service locator*, and it undoes everything above.

## Things you have to dispose

The original example had a `using`, and that's worth a moment. `PlaceOrder` was responsible for creating the database connection *and* disposing of it. If the container injects one instead, who disposes it, and when?

For anything with a lifetime the consumer should control, I reach for a factory: an abstraction whose job is to make a fresh one on request. Happily, for the most common case Microsoft now ships one, so the SQL implementation can look like this:

```csharp
internal sealed class SqlOrderStore(IDbContextFactory<OrdersContext> contexts) : OrderStore
{
	public async Task Store(Order order, CancellationToken cancellationToken = default)
	{
		await using var context = await contexts.CreateDbContextAsync(cancellationToken);
		context.Orders.Add(order);
		await context.SaveChangesAsync(cancellationToken);
	}
}
```

The store owns its context's lifetime, start to finish, and `PlaceOrder` is none the wiser.

## Where are the I's?

If you've been squinting at the code wondering whether `OrderStore` is an interface or an abstract class, good. That's the point.

```csharp
public interface OrderStore
{
	Task Store(Order order, CancellationToken cancellationToken = default);
}
```

I don't prefix interfaces with an `I`, and I'll be honest that this puts me in the minority; Microsoft's own guidelines say to use one. My reasoning is simple. An abstraction should be named for what it *is*: an `OrderStore` stores orders. How it happens to be declared is exactly the kind of implementation detail the consumer shouldn't care about, and the `I` puts it right at the front of the name. Uncle Bob makes the same argument in *Clean Code*, preferring to leave interfaces unadorned.

What I do instead is name the *implementation* for its mechanism: `SqlOrderStore`, `ArgumentOrderParser`. The abstraction gets the clean name, because that's the one every consumer reads, and the implementation says how it differs from any other.

That has a side effect I've come to value even more than the naming. The `I` makes it effortless to write `Repository : IRepository`, a pair of names that tells you nothing except that somebody split them. I've lost count of the codebases where every class had a matching interface, not because anything needed one, but because that's what you were told to do. Take the `I` away and you can't name the pair until you've answered a question: what makes *this* implementation different from any other? If the answer is "SQL", you've got `SqlOrderStore`. If you can't come up with an answer at all, that's worth listening to. There may not be a reason for the abstraction yet. You'll still see `ILogger` and `IServiceCollection` in my code, mind you. When a framework has already named its interface, that's its name, and renaming it would just confuse everyone.

If your team uses the `I` and is happy with it, I'm not going to tell you you're wrong. Consistency within a codebase matters far more than which side of this you land on. But if you've never questioned it, it's worth asking what the `I` actually tells you that the name doesn't.

## Summary

None of this is new, and that's rather the point: it's been good advice for a long time. If I were explaining it to a new team tomorrow, I'd say:

- **An abstraction removes detail the consumer doesn't need,** and nothing more.
- **Constructor injection is the means, not the end.** Injecting concrete classes doesn't make code abstract.
- **Make every wiring decision at the root,** and keep the container out of everything else.
- **Give things with a lifetime a factory,** so the consumer controls when they're created and disposed.
- **Name the abstraction for what it is,** and the implementation for how it does it. If there's no difference worth naming, question whether you need the split.

Where do you stand on the I?
