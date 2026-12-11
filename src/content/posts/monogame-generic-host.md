---
title: Who owns the main thread?
searchTitle: MonoGame with the .NET Generic Host
description: The Generic Host gives a MonoGame game logging, configuration and background services, and the obvious way to wire it up hangs on exit. Why the game has to own its thread, and how to stop the host only once the game has gone.
pubDate: 2026-12-18
tags: [monogame, dotnet, csharp, testing]
series: monogame-di
---

In [the last post](/monogame-di/) a service container built our MonoGame game, injected its dependencies and drew a square bouncing around the window. That's the composition sorted. But a real game wants more than a container. It wants somewhere to log, settings it can read and validate, and potentially some work running in the background while the game runs. Everywhere else in .NET, from web apps to worker services, that comes from the Generic Host.

So you reach for `Host.CreateApplicationBuilder`, register the game, start the host, run the game, and it all works beautifully right up until you close the window and the process never exits.

Everything below runs on MonoGame 3.8.6.1 (DesktopGL) and .NET 11, on Windows, and the full sample is in [the companion repository](https://github.com/smudge202/monogame-dependency-injection/tree/part-2).

## The obvious versions

There are two obvious ways to put a game and a host together. The first starts the host, runs the game, and waits for the host once the game is done:

```csharp
var running = host.RunAsync();
game.Run();
await running;
```

The second hands the game to the host, running it as soon as the host reports that it's started. That's what the two hosting packages I could find on NuGet appear to do:

```csharp
lifetime.ApplicationStarted.Register(() => game.Run());
await host.RunAsync();
```

Both look reasonable, so I ran each of them two ways, once with the game closing itself, and once with the host being asked to stop, which is what Ctrl+C or a background service calling `StopApplication` does. Each run had one background service whose start-up genuinely awaited something, as real ones tend to:

| | The game closes itself | The host is asked to stop |
|---|---|---|
| **Run the game, then await the host** | Hangs on exit | Hangs, after the host disposed the game while it was still running |
| **Run the game when the host has started** | Works, though the game ran on a thread-pool thread | Hangs, because the game never hears about it |

Three hangs out of four. Disposing the game myself before awaiting the host just swapped the hangs for a crash, because the host and I were disposing it at the same time. So neither works, and as we'll see later, the packages I found on NuGet that look to provide Generic Host compatibility for MonoGame have problems that would give an enterprise developer a cold sweat regardless.

## Whose thread is it anyway?

So why are we hanging and crashing? Two things are going on, and the first is inside MonoGame. It has the idea of a *UI thread*, and it decides which thread that is in the simplest way possible, by picking whichever thread first touches its internal `Threading` class.

```csharp
static Threading()
{
	_mainThreadId = Thread.CurrentThread.ManagedThreadId;
}
```

On DesktopGL, graphics work requested from any *other* thread isn't refused. It's queued for the UI thread, and the calling thread waits for it:

```csharp
// If we are already on the UI thread, just call the action and be done with it
if (IsOnUIThread())
{
	action(state);
	return;
}
```

The queue is worked through by the game loop. So while the game is running, a stray call from another thread is merely slow. Once the loop has finished, nothing will ever work through that queue again, and anything that disposes a texture or the graphics device from another thread waits for an answer that never comes. That's the hang on exit.

If that sounds familiar, it should. WinForms has `Control.Invoke`, WPF has `Dispatcher.Invoke` and UWP had `CoreDispatcher`, all for the same reason. A UI belongs to one thread, and everything else has to ask it nicely. MonoGame's queue is the same idea, with one difference that matters here. Those frameworks also install a `SynchronizationContext`, so an `await` on the UI thread comes back to the UI thread. MonoGame doesn't, so the moment code on the game's thread awaits something unfinished, the rest of it carries on wherever the thread pool puts it.

The second thing is the host. `RunAsync` stops the host and disposes everything it built the moment shutdown is requested. It has no idea there's a game loop, so it doesn't wait for one. That's how it managed to dispose the game while the game was still drawing.

And the version that runs the game when the host has started? It worked on Windows even though the game ended up off the main thread, which is to its credit. It only lands there because the host finishes starting on whichever thread completes the last start-up task, so one background service that awaits during start-up is enough to move your game loop somewhere you didn't choose. Its real problem is the other column. It wires up "game closed, so stop the host", but nothing goes the other way.

## Before you add that package

Before writing any of this myself, I did what most of us would and went looking on NuGet for something that already does it. Both packages I found sit under the `MonoGame.` prefix, which MonoGame has reserved, so neither carries the checkmark that MonoGame's own packages get. That on its own isn't damning. Community packages under a project's prefix are common enough, `MonoGame.Extended` being the obvious example. It does mean that the name tells you nothing about who published it.

So I dug a little further, and that's where it got murky. Neither package records the commit it was built from, and neither uses SourceLink, so there's no way to tie the DLL you'd download back to the source on GitHub. In one of them, the DLL isn't even named what its repository would build, and the repository was created minutes *after* the package was published. There's very likely an innocent explanation, but "very likely" isn't something I want inside a game I'm shipping. I did decompile them in the end, and the code matches, but that's an evening most people won't spend on every package they add, and it guarantees nothing about the next version.

These are the checks I run before taking on a package I don't know:

- A checkmark beside the package. If a project has reserved its prefix, its own packages show it, and no checkmark means that somebody else published it.
- A repository and a commit in the nuspec, or SourceLink. Without one, the source on GitHub is a claim you can't verify.
- What's in the package. One assembly is what you'd expect, whereas install scripts, `.targets` or `.props` files that run commands, or DLLs nobody mentioned deserve a closer look.
- Whether the dates line up, since a package published before its repository existed was built from something you can't see.

As for the pattern, I tested a reproduction of it rather than the packages themselves. The source in both repositories runs the game from `ApplicationStarted` and never tells the game when the host stops, though for the reasons above, that's only as good as the link between a repository and its DLL. Both are small, and both have been quiet since 2021 and 2023. If your game is always what ends the process, the pattern gets you a long way. But a host can be asked to stop, and something has to tell the game when it is.

## Owning the game's whole life

The fix is to stop treating the game as one of the host's services and give it what it actually needs, which is one thread that builds it, runs it and disposes it, with the host started before and stopped after. Here's the extension method that does it:

```csharp
public static async Task RunGame(
	this IHost host,
	CancellationToken cancellationToken = default)
{
	// MonoGame expects one thread to create, run and dispose the game, and the host
	// disposes its services as soon as it's asked to stop, without waiting for the
	// game loop. So the host is started without awaiting (keeping this thread), and
	// only stopped once the game has gone.
	var starting = host.StartAsync(cancellationToken);
	if (starting.IsFaulted)
		await starting;
	var lifetime = host.Services.GetRequiredService<IHostApplicationLifetime>();
	using (var game = host.Services.ResolveGame())
	using (lifetime.ApplicationStopping.Register(game.Exit))
		game.Run();
	await starting;
	await host.StopAsync(cancellationToken);
}
```

Let's break down what's happening here:

- The host is started, but not awaited. An `async` method runs on its caller's thread until its first `await` on something that hasn't finished. Nothing is awaited until after the game has gone, so the game is built, run and disposed on the thread that called `RunGame`.
- If start-up has already failed, that's rethrown straight away. Awaiting a task that's already finished doesn't change threads, so if the host fails while starting, before anything awaits, you find out before a window ever opens.
- Stopping works from the host's side too. `ApplicationStopping` fires when anything asks the host to stop, and `Game.Exit` is safe to call from any thread, because all it does is set a flag the game loop checks.
- The `using` disposes the game on its own thread the moment the loop finishes. When the host later disposes its services, the game is already gone, so there's nothing left for anyone to wait on.
- Only then is the host stopped, giving background services their stopping signal and their chance to finish.

`ResolveGame` is our own private helper, doing what part one's `RunGame` did before calling `Run`. It resolves the graphics device manager, then the game, then hands the game its components.

With that in place, `Program.cs` looks like any other host's:

```csharp
var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
{
	Args = args,
	ContentRootPath = AppContext.BaseDirectory,
});
builder.Services.AddBouncingSquare(builder.Configuration.GetSection("Playfield"));

using var host = builder.Build();
await host.RunGame();
```

`Main` is asynchronous, and nothing blocks on async work, but the game still gets the main thread, because the first real `await` comes after the game has finished. The content root is set to the build output so that `appsettings.json` is found however the game is launched. Both ways of stopping now exit cleanly, and the game runs on the main thread every time.

## What the host buys you

With the plumbing sorted, here's what we came for.

### Settings that are checked

The playfield's size and the square's speed now come from `appsettings.json`, are validated, and are unwrapped so the game's classes keep asking for a plain `PlayfieldOptions` rather than an `IOptions<PlayfieldOptions>`:

```csharp
services
	.AddOptions<PlayfieldOptions>()
	.Bind(playfield)
	.Validate(
		options => options.Width > 0 && options.Height > 0 && options.Speed > 0,
		"The playfield needs a positive width, height and speed.")
	.Validate(
		options => options.SquareSize > 0 &&
			options.SquareSize < options.Width &&
			options.SquareSize < options.Height,
		"The square must fit inside the playfield.")
	.ValidateOnStart();
```

`ValidateOnStart` is what makes `RunGame`'s early rethrow earn its place. Launch the game with a square too big for the playfield (`--Playfield:SquareSize=900` on the command line) and it fails before a window ever appears:

```
fail: Microsoft.Extensions.Hosting.Internal.Host[11]
      Hosting failed to start
      Microsoft.Extensions.Options.OptionsValidationException: The square must fit inside the playfield.
```

### Background work that stays in its lane

The host's other big offer is background services. Ours reports the frame rate once a second, and it's a good excuse to set the one rule that matters. **A background service never touches a MonoGame object.** It runs on the thread pool, and we've just seen what MonoGame does with work from other threads. So the game and the service share nothing but a plain, thread-safe counter:

```csharp
internal sealed class FrameTally
{
	private long _frames;

	public long Frames => Interlocked.Read(ref _frames);

	public void Increment() => Interlocked.Increment(ref _frames);
}
```

A game component bumps `FrameTally` every time it's drawn:

```csharp
internal sealed class FrameCounter(Game game, FrameTally tally)
	: DrawableGameComponent(game)
{
	public override void Draw(GameTime gameTime) => tally.Increment();
}
```

And the background service reads it once a second:

```csharp
internal sealed partial class FrameRateReporter(
	FrameTally tally,
	TimeProvider time,
	ILogger<FrameRateReporter> logger)
	: BackgroundService
{
	private PeriodicTimer? _timer;
	private long _previous;

	public override Task StartAsync(CancellationToken cancellationToken)
	{
		_timer = new PeriodicTimer(TimeSpan.FromSeconds(1), time);
		_previous = tally.Frames;
		return base.StartAsync(cancellationToken);
	}

	public override void Dispose()
	{
		_timer?.Dispose();
		base.Dispose();
	}

	protected override async Task ExecuteAsync(CancellationToken stoppingToken)
	{
		var timer = _timer ?? throw new InvalidOperationException(
			"The reporter must be started before it can run.");
		while (await timer.WaitForNextTickAsync(stoppingToken))
		{
			var current = tally.Frames;
			LogFrameRate(current - _previous);
			_previous = current;
		}
	}

	[LoggerMessage(
		EventId = 1,
		Level = LogLevel.Debug,
		Message = "Drawing {FramesPerSecond} frames per second")]
	private partial void LogFrameRate(long framesPerSecond);
}
```

You might wonder why the timer is created in `StartAsync` rather than at the top of `ExecuteAsync`, where it would look more natural. I had it there first, and the tests caught it. Since .NET 10, `BackgroundService` [runs the whole of `ExecuteAsync` on a background thread](https://learn.microsoft.com/en-us/dotnet/core/compatibility/extensions/10.0/backgroundservice-executeasync-task), so by the time anything in it runs, the game may already have drawn frames that the reporter never saw start. Anything that must exist when start-up returns belongs in `StartAsync`, before calling `base`, which is exactly what Microsoft's notice recommends.

A report every second is noise most of the time, so it logs at `Debug`, and the sample's `appsettings.json` turns that one category up. Run the game, and alongside the host's own start-up messages you get:

```
dbug: GenericHost.FrameRateReporter[1]
      Drawing 59 frames per second
```

## Testing it

Most of this can be tested without a window, using the same [FluentGwt](https://github.com/smudge202/fluentgwt) fixtures as part one. Settings come through the fixture's configuration, so a bad playfield is a one-line test:

```csharp
[Fact]
public Task WhenTheSquareIsWiderThanThePlayfieldThenThePlayfieldIsRejected()
	=> Context
		.GivenTheBouncingSquare()
		.GivenSetting("Playfield:SquareSize", "700")
		.WhenResolvingThePlayfield()
		.ThenThrows<OptionsValidationException>(
			failure => failure.Message.Should().Contain("square must fit"));
```

The reporter is tested on fake time. The fixture's clock only moves when the test moves it, so a second passes exactly when the test says so:

```csharp
[Fact]
public Task WhenASecondPassesThenOnlyThatSecondsFramesAreCounted()
	=> Context
		.GivenTheReporterIsRunning()
		.GivenFramesDrawn(60)
		.GivenASecondPassed()
		.GivenFramesDrawn(45)
		.WhenASecondPasses()
		.Then(message => message.Should().Be("Drawing 45 frames per second"));
```

There's one wrinkle. The report is written on the thread pool *after* the clock moves, so the test has to wait for it rather than assume it's there. FluentGwt's `WaitForLog` (new in 1.6) does exactly that:

```csharp
public static When<FrameRateReporterTests.Fixture, string> WhenASecondPasses(
	this Given<FrameRateReporterTests.Fixture> given)
	=> given.When(async x =>
	{
		x.Time.Advance(TimeSpan.FromSeconds(1));
		var report = await x.WaitForLog(record => record.Id.Id == _FrameRateEvent);
		return report.Message;
	});
```

`WaitForLog` only counts records written since the step began, so an earlier second's report can't satisfy it, and if the report never comes it fails after a few seconds, listing what *was* logged instead.

What can't be tested without a window is `RunGame` itself, meaning the game on its thread, the host stopping it and everything shutting down cleanly. That's an integration test, opted into the same way as part one's, and this time MonoGame shapes it in two ways. Every window test has to run on the same thread, because MonoGame's UI thread belongs to the whole process. And there can only be one per process, because once a game has been disposed, DesktopGL can't create a graphics device for another. So the sample has exactly one. It stops the host mid-game, which exercises the whole of `RunGame`, and checks that the square was drawn.

## Summary

The host and the game each want to be in charge of how the process ends, and only one of them knows there's a game loop. If I were putting a MonoGame game on the Generic Host tomorrow, I'd:

- Give the game one thread for its whole life, so it's built, run and disposed by the thread that calls `RunGame`.
- Start the host without awaiting it, and stop it only once the game has gone.
- Wire stopping both ways, so the game ending stops the host and the host stopping ends the game.
- Keep background services away from MonoGame objects, sharing only plain, thread-safe state.
- Set up anything a background service needs in `StartAsync`, not at the top of `ExecuteAsync`.

What's running in the background of your game?
