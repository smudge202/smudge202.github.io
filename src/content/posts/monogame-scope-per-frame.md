---
title: What lives for one frame?
searchTitle: A dependency injection scope per frame in MonoGame
description: Web apps get a scope per request; a MonoGame game can get one per update. What a scope per frame costs (measured), why I wouldn't pool them, and a source generator that hands each frame's services to your methods.
pubDate: 2026-12-25
tags: [monogame, dotnet, csharp, testing]
series: monogame-di
---

In a web app, every HTTP request gets its own *scope*, anything registered as scoped lives exactly as long as that request, and the container disposes of it when the response goes out. A game has no requests. What it does have is the next best thing, sixty times a second.

The bouncing square from [part one](/monogame-di/) and [part two](/monogame-generic-host/) is about to get a sound. Every time it hits a wall, it goes *boing*. And in the finest tradition of idle DVD players, when it hits a corner exactly, it deserves something better, a chime of its own.

A corner is two walls in the same update. No single hit can tell you that it was a corner. Only the whole update can. So the game needs to know *which walls did the square hit this update?*, and that question only means anything until the update ends. Next update, it starts again from nothing. Which sounds an awful lot like a scope. (Yes, there are other and arguably better ways to do this, but I needed a simple example to show scopes).

So this post gives every frame a scope of its own, measures what that costs (less than I expected), talks me out of an idea I had for making it cheaper, and finishes with a source generator that makes the whole thing pleasant to use. Everything below runs on MonoGame 3.8.6.1 (DesktopGL) and .NET 11, and the full sample is in [the companion repository](https://github.com/smudge202/monogame-dependency-injection/tree/part-3).

## How long is a frame?

Before a frame can have a scope, it needs a beginning and an end, and MonoGame is less tidy about that than you might hope. Here's the heart of `Game.Tick`, trimmed down from MonoGame 3.8.6.1:

```csharp
if (IsFixedTimeStep)
{
	while (_accumulatedElapsedTime >= TargetElapsedTime && !_shouldExit)
	{
		_accumulatedElapsedTime -= TargetElapsedTime;
		DoUpdate(_gameTime);
	}
}
// ...
if (_suppressDraw)
	_suppressDraw = false;
else
	DoDraw(_gameTime);
```

With a fixed timestep, which is the default, one tick runs `Update` as many times as it's fallen behind (up to half a second's worth) and then draws once, unless something called `SuppressDraw`. So "a frame" could mean one `Update`, or everything from one `Draw` to the next.

I've gone with one `Update`. An update is a step of the simulation, and the things I want to keep for a frame are about what happened in that step. A wall hit belongs to the step it happened in, whether or not that step ever gets drawn. A scope that spans every update up to the next draw needs a hook after `Draw`, and has to cope with the draw that never comes.

Why not both, a scope per drawn frame with a scope per update inside it? Because Microsoft's container doesn't nest scopes. A scope created from inside another scope is a sibling, created from the root. It gets its own instances, and disposing the outer scope does nothing to the inner one's. There's no way for the container to hand state from an update to its frame, so one level it is. From here on, *frame* means one `Update`.

## A scope per update

The abstraction is small:

```csharp
public interface FrameScope
{
	const int UpdateOrder = int.MinValue;

	IServiceProvider Services { get; }

	void NextFrame();
}
```

The implementation disposes of the old scope and creates a new one, every frame:

```csharp
internal sealed class RecreatingFrameScope(IServiceScopeFactory scopes)
	: FrameScope, IDisposable
{
	private readonly IServiceScopeFactory _scopes = scopes;
	private IServiceScope _scope = scopes.CreateScope();

	public IServiceProvider Services => _scope.ServiceProvider;

	public void NextFrame()
	{
		_scope.Dispose();
		_scope = _scopes.CreateScope();
	}

	public void Dispose() => _scope.Dispose();
}
```

Something has to call `NextFrame` before any other component updates. That's a game component with the lowest update order there is:

```csharp
internal sealed class FrameScopeComponent(FrameScope frame) : IGameComponent, IUpdateable
{
	public bool Enabled => true;

	public int UpdateOrder => FrameScope.UpdateOrder;

	public event EventHandler<EventArgs>? EnabledChanged { add { } remove { } }

	public event EventHandler<EventArgs>? UpdateOrderChanged { add { } remove { } }

	public void Initialize()
	{
	}

	public void Update(GameTime gameTime) => frame.NextFrame();
}
```

`FrameScopeComponent` implements MonoGame's `IGameComponent` and `IUpdateable` rather than deriving from `GameComponent`, which would need the `Game`. Remember from [part one](/monogame-di/) that resolving the game opens a window. A component that doesn't need the game can be built in a test without one, and that'll matter shortly.

`AddFrameScope`, another extension method of ours, registers both as singletons.

## Who gets the frame's services?

The per-frame state for the wall hits is about as plain as a class gets:

```csharp
internal sealed class WallHits
{
	private readonly HashSet<Wall> _walls = [];

	public int Count => _walls.Count;

	public void Record(Wall wall) => _walls.Add(wall);
}
```

`WallHits` is registered as scoped, so every frame starts with an empty one.

The trouble is getting it into `Bouncer`. `Bouncer` lives for the whole game, because the square's position and velocity have to survive from one frame to the next. The obvious move is to ask for `WallHits` in its constructor. With scope validation switched on, as it is in a Development host and in the test's container, Microsoft's container refuses the moment `Bouncer` is resolved:

> Cannot consume scoped service 'ScopePerFrame.Sample.WallHits' from singleton 'ScopePerFrame.Sample.Bouncer'.

Quite right too. Without validation, which the sample's `Program.cs` doesn't switch on, there's no error at all. `Bouncer` quietly gets a `WallHits` resolved from the root of the container, which lives as long as the container does, so every frame's hits pile into the same one. That's the very bug this post is trying to avoid, with nothing to say it happened, and it's one more reason to keep the composition test from part one. Its container validates scopes on build, so the test fails on it even though the game wouldn't.

The next most obvious move is to inject the `FrameScope` and ask it for this frame's `WallHits` on every update. That works, and it's a service locator, which I [said in part one](/monogame-di/) doesn't belong anywhere but the composition root. `Bouncer`'s constructor would claim that it needs a `FrameScope`, when what it actually needs is somewhere to record what it hit.

What's left is to pass the frame's services in where they're used, as parameters of the method that runs each frame:

```csharp
public void Update(GameTime gameTime, WallHits hits)
```

That's *method injection*. A long-lived class gets its short-lived dependencies on each call, and the signature says exactly what it needs per frame. The only problem is that something has to make the call, with the right `WallHits`, every update.

## Method injection, generated

That something is a source generator. Mark the method with `[EachFrame]`, an attribute of ours rather than MonoGame's, and the generator writes the rest. Here's `Bouncer`, recording each wall it hits:

```csharp
internal sealed class Bouncer(PlayfieldOptions playfield)
{
	private Vector2 _position;
	private Vector2 _velocity = new(playfield.Speed, playfield.Speed);

	public Rectangle Square => new(
		(int)MathF.Round(_position.X),
		(int)MathF.Round(_position.Y),
		playfield.SquareSize,
		playfield.SquareSize);

	[EachFrame(Order = UpdateStages.Simulation)]
	public void Update(GameTime gameTime, WallHits hits)
	{
		var limit = new Vector2(
			playfield.Width - playfield.SquareSize,
			playfield.Height - playfield.SquareSize);
		var next = _position + (_velocity * (float)gameTime.ElapsedGameTime.TotalSeconds);
		(_position.X, _velocity.X) =
			Reflect(next.X, _velocity.X, limit.X, Wall.Left, Wall.Right, hits);
		(_position.Y, _velocity.Y) =
			Reflect(next.Y, _velocity.Y, limit.Y, Wall.Top, Wall.Bottom, hits);
	}

	private static (float Position, float Velocity) Reflect(
		float position,
		float velocity,
		float limit,
		Wall low,
		Wall high,
		WallHits hits)
	{
		if (position < 0)
		{
			hits.Record(low);
			return (-position, -velocity);
		}
		if (position > limit)
		{
			hits.Record(high);
			return ((2 * limit) - position, -velocity);
		}
		return (position, velocity);
	}
}
```

`Bouncer` knows nothing about audio. It reports what happened and leaves what that should sound like to `SoundBoard`, which reads the whole update's hits once `Bouncer` is done with them:

```csharp
internal sealed class SoundBoard(Speaker speaker)
{
	private static readonly TimeSpan _Cooldown = TimeSpan.FromMilliseconds(100);
	private TimeSpan? _lastPlayed;

	[EachFrame(Order = UpdateStages.Audio)]
	public void Update(GameTime gameTime, WallHits hits)
	{
		if (hits.Count == 0)
			return;
		var now = gameTime.TotalGameTime;
		if (_lastPlayed is { } last && now - last < _Cooldown)
			return;
		_lastPlayed = now;
		speaker.Play(hits.Count > 1 ? Sound.Corner : Sound.Bounce);
	}
}
```

You could argue `Bouncer` already knows when it's hit two walls, so it could pick the chime itself. In a game this small, it could. But in a real game, the physics, the enemies and the pickups would all be recording what happened during the update, and the thing deciding what the player hears needs all of it at once. A scope gives every one of them the same `WallHits` for this update, and a fresh one for the next.

Two things in `SoundBoard` are easy to miss.

The first is `Order = UpdateStages.Audio`, which makes `SoundBoard` run after `Bouncer` within the same update, or it would read the hits before anyone had recorded them. `Order` becomes the generated component's `UpdateOrder`, which is how MonoGame decides who goes first. The numbers themselves live in one small class of the sample's own, named for the stages of an update, so the order reads as "simulation, then audio" rather than "0, then 100". The obvious next step would be to declare the dependency itself, something like `[EachFrame(After = typeof(Bouncer))]`, and have the generator work out the order, but that's more machinery than a sample this size needs.

The second is that the cooldown lives in `SoundBoard`, not in the scope. A sound lasts far longer than an update (the bounce is 90 ms, about five updates), so if the square clips one wall in one update and the next wall in the update after, two bounces would start 16 ms apart, which sounds worse than either. *Is something already playing?* is a question that spans updates, so it belongs to something that lives across them. Each piece of state gets the lifetime of the question it answers.

For `Bouncer`, the generator writes the following, tidied here for reading:

```csharp
internal sealed class BouncerUpdateEachFrame : IGameComponent, IUpdateable
{
	private readonly Bouncer _target;
	private readonly FrameScope _frame;

	public BouncerUpdateEachFrame(
		Bouncer target,
		FrameScope frame,
		IServiceProviderIsService registrations)
	{
		if (!registrations.IsService(typeof(WallHits)))
			throw new InvalidOperationException(
				"Bouncer.Update is given a ScopePerFrame.Sample.WallHits each frame, " +
				"but none is registered. " +
				"Register it as scoped, so each frame gets its own.");
		_target = target;
		_frame = frame;
	}

	public int UpdateOrder => 0;

	// ...Enabled, Initialize and the events, as in FrameScopeComponent

	public void Update(GameTime gameTime)
	{
		var services = _frame.Services;
		_target.Update(gameTime, services.GetRequiredService<WallHits>());
	}
}
```

Let's break down what's happening here:

- Like `FrameScopeComponent`, it never touches the `Game`, so a test can build it without a window.
- The frame's services are resolved on every update, from whichever scope `FrameScopeComponent` created at the start of that update. That's still a call to the container, but from wiring code rather than from `Bouncer`, and that's the difference that matters. ASP.NET Core treats [middleware](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/write) the same way. Middleware is built once at start-up too, so scoped services go in the parameters of its `InvokeAsync` method, and the framework resolves them for each request. (ASP.NET Core also offers the opposite, an `IMiddleware` created afresh for every request, which can take scoped services in its constructor. That works because the object is as short-lived as its dependencies, and `Bouncer` isn't.) `Bouncer`'s signature says what it needs, and a test can hand it a `WallHits` without a container in sight.
- Its parameters are checked for registrations when it's built. The container can't validate what generated code will ask a scope for at runtime, so a forgotten `AddScoped<WallHits>()` would otherwise get past `ValidateOnBuild` and blow up on the first update. Instead it fails when the game is composed, with a message that says what to do.

The generator also writes an `AddEachFrameUpdates` extension method that registers every adapter as a game component, so the sample's registrations read like any other feature's:

```csharp
public static IServiceCollection AddBouncingSquare(
	this IServiceCollection services,
	PlayfieldOptions playfield)
	=> services
		.AddSingleton(playfield)
		.AddSingleton<Bouncer>()
		.AddSingleton<SoundBoard>()
		.AddGameComponent<ToneSpeaker>()
		.AddSingleton<Speaker>(provider => provider.GetRequiredService<ToneSpeaker>())
		.AddScoped<WallHits>()
		.AddFrameScope()
		.AddEachFrameUpdates()
		.AddGameComponent<SquareRenderer>()
		.AddGame<BouncingSquareGame>(/* ...back buffer size, as in part one */);
```

Mark a method the generator can't call each frame (static, generic, returning something, or not taking the `GameTime` first) and the build stops rather than quietly skipping it:

```
error SPF0001: 'Bouncer.Update' cannot be called each frame: its first parameter must be the GameTime
```

> *Note: The generator, its tests and the attribute are in the companion repository. It's a sample, not a package, so treat it as a starting point rather than something to depend on.*

## What does it cost?

This section could easily have ended with "don't". MonoGame's own [guidance on preparing for consoles](https://docs.monogame.net/articles/getting_started/preparing_for_consoles.html) says to "avoid allocating anything with the `new` keyword during your game loop", and every `CreateScope` allocates. So I measured it with BenchmarkDotNet, simulating one update that resolves this frame's services and uses them, with and without a disposable among them:

| Each update… | Time | Allocated |
|---|---|---|
| **New scope** (two services / plus a disposable) | 126 ns / 202 ns | 592 B / 704 B |
| One scope held, services reset | 56 ns / 87 ns | 0 |
| Singletons, reset | 23 ns / 35 ns | 0 |
| Injected once into fields, reset | 10 ns / 14 ns | 0 |

Those numbers are from a Ryzen 9 9950X3D on .NET 11. BenchmarkDotNet 0.15, the latest stable release, can't yet generate a project for .NET 11, so the benchmarks run in-process, which is a little less isolated than usual.

Time doesn't matter. Two hundred nanoseconds is about an eighty-thousandth of a 60 fps frame. Garbage might, so I ran ten simulated minutes at 60 updates a second and counted the Gen0 collections. Then, because my machine's default Gen0 budget is generous, I ran it again with the budget pinned small to stand in for a smaller one. `DOTNET_GCgen0size` is undocumented, but the collection counts below show that the runtime honours it:

| Gen0 budget | Garbage in ten minutes | Gen0 collections |
|---|---:|---:|
| My machine's default | 24 MB | 0 |
| 4 MB | 24 MB | 6 |
| 1 MB | 24 MB | 24 |

Even with a deliberately stingy budget, a scope per update costs one Gen0 collection every 25 seconds or so. On desktop, that's noise.

Consoles are where MonoGame's advice is aimed, and the advice has history. On the Xbox 360, XNA games ran on the .NET Compact Framework, whose garbage collector [wasn't generational](https://learn.microsoft.com/en-us/archive/blogs/netcfteam/managed-code-performance-on-xbox-360-for-xna-part-2-gc-and-tools). Every collection was a full one, and one ran after every megabyte allocated, taking longer the more live objects the game held. At 700 bytes an update, that's a full collection every 25 seconds, and in a game with plenty of live objects, a pause you'd feel. No wonder the advice stuck.

Today's consoles are closer to desktop, though not all the way. MonoGame has [started moving its console runtime to NativeAOT](https://github.com/MonoGame/MonoGame/issues/8194), which the Switch already runs on, and NativeAOT shares its garbage collector with the regular .NET runtime. MonoGame's own docs still say that the collector is slower on consoles, and they'd know. So I published the same ten minutes with NativeAOT, and got the same 24 MB and much the same handful of collections. I can't run it on a console, because MonoGame's console support is only open to registered developers, so if that's your target, measure there before you take my word for it.

I can hear the reply already. *Fine, the scope costs almost nothing. So does the next pattern, and the one after that, until the game stutters everywhere and nobody can say where the frame went.* It's a fair worry, and death by a thousand cuts is real. But look at where this cost lands. A scope per update is paid once per update, plus a little for each per-frame service your systems ask for, and never once per enemy, bullet or particle. It does spend the same Gen0 budget as every other small allocation in the frame, so it isn't free, but it's a fixed line in that budget, the same whether there are ten things on screen or ten thousand. The costs that eat frames are the ones multiplied by everything in the scene, and that's exactly where structs, spans, pools and keeping `new` out of the inner loop belong. These patterns sit at the edges of the frame, and the hot loops inside it can be as frugal as you like.

Nor is fast, allocation-free .NET something only games need. I once wrote a full SIP stack (the protocol behind internet phone calls) in .NET, after being told that it couldn't be done without C++. At a previous job, I wrote a Guacamole WebSocket implementation built to allocate next to nothing, on pipelines, pooled buffers and spans, back when spans were brand new. Neither was especially hard. It was just a different style of code, written in the places that needed it.

And the generator? Resolving the frame's services by hand and through the generated adapter came out at 59.2 ns and 58.1 ns, both allocating the same 336 bytes. The generator buys nothing in speed, and costs nothing either. What it buys is the signature.

### What about a pool?

If the garbage still bothers you, the obvious next step is a pool. It was my first thought too, and pooling with a reset is perfectly respectable. EF Core's `AddDbContextPool` resets and reuses contexts, and `Microsoft.Extensions.ObjectPool` has an `IResettable` for exactly this. But Microsoft's scopes can't be reused once disposed, so pooling the *scope* means holding one for the whole game and resetting the services in it every frame. The held-scope row of the first table even backs it up, at twice the speed of a new scope with no garbage at all.

I still wouldn't. Resetting means that every scoped service has to put itself back exactly as it was, every frame. Miss one field and state leaks from one frame into the next, which is precisely the bug a scope exists to prevent. Disposables are never disposed until the game ends. And one scope, held for the whole game, in a loop that only ever runs one frame at a time, is a set of singletons with extra steps. If you're going to have singletons with a reset method, honest singletons are faster still, and at least they don't pretend to be anything else. They even have one thing going for them, which is that the frame boundary becomes a method call you can step through.

Pooling individual objects rather than the scope avoids the disposal problem, but not the reset one, so I'd keep it for the few types a profiler actually points at. And if your game is thousands of entities in an entity component system, per-frame events kept as data and cleared by a system will outscale all of this. Scopes are for a game's handful of systems, not its entities.

A fresh scope per update is cheap enough on desktop that the isolation is worth every byte.

## Testing it

Because neither the generated components nor `FrameScopeComponent` need the game, the sound logic can be tested through the real registrations without a window. A test drives each update the way MonoGame would, starting a new frame and then updating the components in `UpdateOrder`, with a `RecordingSpeaker` standing in for the audio:

```csharp
[Fact]
public Task WhenTheSquareHitsBothWallsOfACornerInOneUpdateThenTheCornerChimeIsHeard()
	=> Context
		.GivenPlayfield(width: 200, height: 200)
		.WhenUpdating(TimeSpan.FromSeconds(2))
		.Then(played => played.Should().Equal(Sound.Corner));
```

The square starts in the top-left corner heading diagonally, so in a square playfield it reaches the opposite corner, two walls in one update, and the test expects the chime. Alongside it sits a test for each lifetime:

```csharp
[Fact]
public Task WhenTheSquareHitsAWallThenTheUpdatesAfterItAreQuiet()
	=> Context
		.GivenPlayfield(width: 200, height: 400)
		.WhenUpdating(
			TimeSpan.FromSeconds(2),
			TimeSpan.FromSeconds(0.2),
			TimeSpan.FromSeconds(0.2))
		.Then(played => played.Should().Equal(Sound.Bounce));

[Fact]
public Task WhenTheSquareHitsAWallInTheUpdateAfterAnotherThenOnlyTheFirstBounceIsHeard()
	=> Context
		.GivenPlayfield(width: 200, height: 201)
		.WhenUpdating(TimeSpan.FromSeconds(1.505), TimeSpan.FromSeconds(1.0 / 60))
		.Then(played => played.Should().Equal(Sound.Bounce));
```

Register `WallHits` as a singleton and the first of those fails, because the hit from the first update is still there in the next two, long after the cooldown. Take the cooldown away and the second fails, because a playfield one pixel taller than it is wide puts the two walls of the near corner in consecutive updates. The test's `When` step also lists `SoundBoard` before `Bouncer` on purpose, so nothing is heard at all unless `Order` sorts them out.

There's a window test too, opted into the same way as part one's, which runs the real game in a small square playfield until the first sound and checks that it was the corner chime.

## One last stutter

The first time I ran the sample with sound, the first bounce stuttered. Every bounce after that was smooth.

`ToneSpeaker`, the `Speaker` that actually makes the noise, built its tone the first time it was asked to play one. So the first bounce paid for generating the samples and for the first sound MonoGame had ever played, inside an `Update`, and that frame ran long. The fix was to make `ToneSpeaker` a game component too, and do both in `Initialize`, which MonoGame calls before the first update:

```csharp
public void Initialize()
{
	_bounce = Tone(frequency: 330, TimeSpan.FromMilliseconds(90));
	_corner = Tone(frequency: 660, TimeSpan.FromMilliseconds(400));
	// The first sound MonoGame plays starts OpenAL, which takes long enough to stall
	// a frame. Playing it once, silently, while the game initialises moves that cost
	// out of the game loop.
	_bounce.Play(volume: 0, pitch: 0, pan: 0);
}
```

Moving both into `Initialize` made the stutter disappear. I didn't dig into which of the two was the bigger share, because the lesson is the same either way. Work that only has to happen once belongs before the loop starts, not on first use inside it.

## Summary

A game has no requests, but an update is close enough to one that per-frame state can be scoped to it. If I were adding per-frame state to a MonoGame game tomorrow, I'd:

- Decide what a frame is. One `Update` is the simplest boundary that holds, and Microsoft's container won't nest a second level inside it.
- Give each piece of state the lifetime of its question. *What happened this update?* is scoped; *is something already playing?* spans updates and lives in a singleton.
- Create a fresh scope every update, and measure before worrying about the garbage. On desktop it's noise.
- Leave scopes unpooled, because resetting services in place gives you singletons with flimsier isolation.
- Pass per-frame services as method parameters, never through a long-lived class's constructor or a service locator, and let a generator write the plumbing.
- Do start-up work at start-up, in `Initialize` or `LoadContent`, not the first time something is needed.

What does your game keep for exactly one frame?
