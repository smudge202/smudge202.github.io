---
title: Where does an await come back to?
searchTitle: async and await in the MonoGame game loop
description: MonoGame has no SynchronizationContext, so the code after an await runs on the thread pool, racing the game. A context that brings it back to the game thread at the start of the next update, a corner count saved without a lock, and channels as the alternative.
pubDate: 2027-01-01
tags: [monogame, dotnet, csharp, testing]
series: monogame-di
draft: true
---

The bouncing square from [part three](/monogame-scope-per-frame/) now plays a chime whenever it hits a corner exactly. It'd be nice to know how many times it's managed to hit one, and nicer still if the count survived closing the game. That means reading a file when the game starts and writing one every time the square finds a corner.

Disk I/O inside `Update` is exactly the kind of work that stalls a frame, and part three already showed what that looks like (the first bounce stuttered while the audio warmed up). If you've ever seen a game stutter, or pause altogether, while it autosaves, you've probably seen this in practice. To avoid it, the file has to be read and written without the game thread waiting on it. There's more than one way to do that, from a dedicated thread with a queue of work, to starting a task and checking on it every update, to the channels we'll come to later. The one C# builds into the language is `await`, so that's where this post starts. What happens if we use it in MonoGame?

Everything below runs on MonoGame 3.8.6.1 (DesktopGL) and .NET 11, and the full sample is in [the companion repository](https://github.com/smudge202/monogame-dependency-injection/tree/part-4).

## Where does the await come back to?

If `await` is new to you, here's the short version. Reading a file takes the disk a while, and a thread that sits and waits for it is a thread doing nothing, which on the game thread means no frames. `await` lets a method pause at that point instead. The thread goes off and does other work (in a game, it carries on running the loop), and the rest of the method is set aside until the file has been read. Then the rest of the method runs, picking up exactly where it left off, local variables and all.

Despite its reputation, `await` isn't multithreading. It doesn't start a thread of its own, and waiting for a network, or for a disk on Windows, needs no thread at all, because the operating system says when the work is done. Windows does that through [I/O completion ports](https://learn.microsoft.com/en-us/windows/win32/fileio/i-o-completion-ports), and on Linux and macOS, .NET still borrows a thread-pool thread for file I/O, but never the game's. A thread is only needed to run the rest of the method, and which thread that is turns out to be the whole question. Microsoft's [introduction to asynchronous programming](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/) covers the detail.

So *where* does the rest of the method run? That's up to whatever `SynchronizationContext` was current when the method awaited (or, more rarely, the current `TaskScheduler`).

A `SynchronizationContext` represents a place that work can be sent to run, usually one particular thread, and knows how to get work there. It's been around since .NET 2.0, so that general-purpose code, from `await` itself to any library you pull in, can hand work back to the right place without knowing which framework it's running in. It simply calls the context's `Post` method, and each framework supplies its own answer. WinForms posts the work to its message loop, and WPF to its `Dispatcher`, so code that awaits on the UI thread comes back to the UI thread. (Stephen Cleary's [It's All About the SynchronizationContext](https://learn.microsoft.com/en-us/archive/msdn-magazine/2011/february/msdn-magazine-parallel-computing-it-s-all-about-the-synchronizationcontext) is still the best tour of the idea.)

As [part two](/monogame-generic-host/) found, MonoGame doesn't install one at all. So in a MonoGame game, the code after an `await` runs on whichever thread finished the work, usually one of the thread pool's, while the game loop carries on beside it. That matters as soon as the code after the `await` touches game state. Here's a simplified sketch of how the sample saves its corner count (the real thing, `CornerKeeper`, comes later):

```csharp
if (_saving)
{
	_saveAgain = true;
	return;
}
_saving = true;
await store.Save(Corners, cancellationToken);
_saving = false;
```

Without a context, the last line runs on a thread-pool thread at some arbitrary point, while the game thread might be halfway through the `if` above it for the next corner. Two threads working on the same state at once, with the outcome depending on which happens to get there first, is what's known as a race condition.

In a real game, you'll rarely recognise that as a race, because nothing about it says so. Picture a game, not this one, that loads its next wave of enemies with `await LoadWave()` and then adds them to a list, which its `Draw` method walks every frame to draw them. What you'll see is "Collection was modified; enumeration operation may not execute", thrown from the `foreach` in that `Draw`, because the code after the `await` added enemies to the list while `Draw` was walking it. To check, I wrote a small experiment that does exactly that on purpose, adding to a list from the thread pool while another thread enumerates it, and nearly every enumeration that overlapped an add threw (an unluckier one can corrupt the list without a word). In a game, where the two only overlap now and then, it's the crash nobody can reproduce. Or it's the ball that [hops up instead of moving diagonally](/game-loop/) for a single frame, because `Draw` read its new X and its old Y. Or it's a texture loaded after an `await`, which on DesktopGL quietly waits for the game thread to do the graphics work, as part two found, and hangs if the game is already on its way out. None of them points back at the `await` that caused it, and they're shy of debuggers too. Pause on a breakpoint to investigate and the timing changes enough to make most of them go away. Even without one, a debug build running under your IDE is slower and timed differently from the game your players run, so a race that crashes their game every so often might never happen on your machine at all.

All of that might lead you to conclude that `await` and games don't mix, and to drop it altogether. You wouldn't be alone, as one answer on [MonoGame's own forum](https://community.monogame.net/t/can-i-make-protected-override-void-update-async/12601), to a question about making `Update` async, was to avoid it like the plague. The more useful answer in the same thread is to keep the task in a field and check on it every update, which works, and which `CornerKeeper` ends up doing for its failures anyway. But dropping `await` altogether puts the file I/O straight back inside `Update`, and the stutter with it.

Or you can put a lock around the state, and around every other bit of game state that's ever touched after an `await`, but now the game loop takes locks every frame and my caffeine-deprived 4AM brain has to remember which state needs one. For a single counter, `Interlocked` or a brief lock costs nanoseconds and is perfectly reasonable. It's "every bit of game state" that doesn't scale.

Not every `await` is at risk, mind. Code after an `await` that only touches its own locals, like writing a file or parsing a response, is better off on the thread pool, where it costs no frame of latency and takes no time from the game. That's what `ConfigureAwait(false)` is for, and it stays useful even with a context installed, because it makes not coming back a deliberate decision rather than an accident. Strictly, it promises not to come back rather than to leave, so if the work had already finished, the code carries on right where it is.

## A context for the game loop

The answer to all this potential inconsistency, that many other UI frameworks chose, is to give the game thread a `SynchronizationContext` that queues the code after each `await`, and run that queue at a known point in every update:

```csharp
public sealed class GameLoopSynchronizationContext : SynchronizationContext
{
	private readonly ConcurrentQueue<(SendOrPostCallback Callback, object? State)>
		_pending = new();
	private int _gameThread;
	private bool _running;

	public override void Post(SendOrPostCallback d, object? state)
	{
		ArgumentNullException.ThrowIfNull(d);
		_pending.Enqueue((d, state));
	}

	public override void Send(SendOrPostCallback d, object? state)
	{
		ArgumentNullException.ThrowIfNull(d);
		if (Current != this)
			throw new NotSupportedException(
				"Waiting on the game loop from another thread could stall a frame. " +
				"Post the work instead.");
		d(state);
	}

	public override SynchronizationContext CreateCopy() => this;

	public void RunPending()
	{
		var thread = Environment.CurrentManagedThreadId;
		if (_gameThread == 0)
			_gameThread = thread;
		else if (_gameThread != thread)
			throw new InvalidOperationException(
				"Only the game thread can run the game loop's queue, " +
				"and another thread ran it first.");
		if (_running)
			throw new InvalidOperationException(
				"The game loop's queue is already running, " +
				"so work it runs cannot run it again.");
		var remaining = _pending.Count;
		if (remaining == 0)
			return;
		var previous = Current;
		SetSynchronizationContext(this);
		_running = true;
		try
		{
			for (; remaining > 0 && _pending.TryDequeue(out var work); remaining--)
				work.Callback(work.State);
		}
		finally
		{
			_running = false;
			SetSynchronizationContext(previous);
		}
	}
}
```

Let's break down what's happening here:

- **`Post` only queues.** Whichever thread finishes the I/O hands what's left of the method to the queue and goes back to the pool.
- **`RunPending` runs only what was queued before it started.** If the code it runs awaits something that hasn't finished, that continuation lands in the queue for the *next* update, so a chain of awaits can't keep one frame busy waiting. There's no time budget, though, so heavy work after an `await` still costs the frame it runs in.
- **`RunPending` makes the context current while it runs.** Without that, code resuming here that awaits again wouldn't see the context, and would escape back to the thread pool. A test caught exactly that before this line existed.
- **Only the game thread runs the queue, and only once at a time.** The first thread to run it becomes the game thread, and any other thread is refused, as is work from the queue trying to run the queue again. The first of those earned its place straight away, catching tests that were quietly running "the game thread" on whichever thread an `await` in the test happened to resume on.
- **`Send` refuses to block.** Another thread waiting synchronously on the game thread is a frame stall waiting to happen, so it gets told to post instead.
- **An idle update allocates nothing.** There's a test for that too, since part three made a fuss about garbage.

Two small pieces put it to work. A game component calls `RunPending` at the start of every update, at whatever update order the composition root gives it. The sample puts it just after part three's frame scope moves on, and before anything else:

```csharp
.AddGameLoopContext(FrameScope.UpdateOrder + 1)
```

The context's library knows nothing about part three's frame scope, so where the two go relative to each other is the game's decision, made in the one place that knows about both. The composition root also installs the context on the game thread before the game starts, which in the sample repo is one more line in `RunGame`:

```csharp
services.InstallGameLoopContext();
game.Run();
```

From then on, any code that awaits from inside the game loop comes back to the game thread, at the start of a later update.

So why doesn't MonoGame ship something like this? As far as I can find, nobody has ever said, or even asked. Other engines do. [Godot installs one before any game code runs](https://github.com/godotengine/godot/pull/18889), and [Unity installs its own](https://docs.unity.com/en-us/engine/current/manual/scripting/programming-distribute-work-threads/async-await-support/async-awaitable-continuations), and is candid about what it costs. The code after an `await` waits for the next update, a frame of latency for every `await` that has to wait, so a chain of ten takes ten frames. For saving a file that's nothing, and for something the player is waiting on it might matter. It also turns one bad habit into a hang. Block on a task from the game thread, with `.Result` or `.Wait()`, and if that task needs the game thread to finish, it never will. And there's some overhead, which I measured (the code is in the companion repository's benchmarks). An `await` that has to wait allocates 200 bytes with no context at all, for the task and the async machinery's own bookkeeping, and 304 bytes through this one, so the game loop adds about a hundred bytes, and only when an `await` actually has to wait. A save once per corner won't notice. Last, only one thing can own the game thread's context, which is why it belongs to the game's composition root rather than to any library the game uses.

## Keeping count

Here's `CornerKeeper`, which counts the corners, loads the saved count on the first update and saves after every corner. The logging, and the closing code we'll come to, are trimmed for space:

```csharp
internal sealed partial class CornerKeeper(
	CornerStore store,
	ILogger<CornerKeeper> logger)
	: IDisposable, IAsyncDisposable
{
	private readonly CancellationTokenSource _stopping = new();
	private Task? _loading;
	private Task _saving = Task.CompletedTask;
	private bool _loaded;
	private bool _saveAgain;

	public int Corners { get; private set; }

	[EachFrame(Order = UpdateStages.Persistence)]
	public void Update(GameTime gameTime, WallHits hits)
	{
		_loading ??= Load();
		RethrowIfFaulted(_loading);
		RethrowIfFaulted(_saving);
		if (hits.Count < 2)
			return;
		Corners++;
		Save();
	}

	private static void RethrowIfFaulted(Task task)
	{
		if (task.Exception?.InnerException is { } failure)
			ExceptionDispatchInfo.Throw(failure);
	}

	private async Task Load()
	{
		var countedWhileLoading = 0;
		try
		{
			var saved = await store.Load(_stopping.Token);
			countedWhileLoading = Corners;
			Corners += saved;
		}
		catch (Exception failure) when (failure is IOException or
			UnauthorizedAccessException or FormatException)
		{
			LogLoadFailed(failure);
		}
		// ...cancellation is caught and logged
		_loaded = true;
		if (countedWhileLoading > 0)
			Save();
	}

	private void Save()
	{
		if (!_loaded)
			return;
		if (!_saving.IsCompleted)
		{
			_saveAgain = true;
			return;
		}
		_saving = SaveUntilCurrent();
	}

	private async Task SaveUntilCurrent()
	{
		do
		{
			_saveAgain = false;
			var corners = Corners;
			try
			{
				await store.Save(corners, _stopping.Token);
			}
			catch (Exception failure) when (failure is IOException or
				UnauthorizedAccessException)
			{
				LogSaveFailed(corners, failure);
			}
		}
		while (_saveAgain);
		// ...cancellation is caught and logged
	}
}
```

There isn't a lock in sight, and there doesn't need to be. Every line of `CornerKeeper`, including everything after each `await`, runs on the game thread, so `_saving`, `_saveAgain` and `Corners` only ever have one thread looking at them. Corners that arrive while a save is in flight set `_saveAgain`, and when the save finishes, the loop saves whatever the count is by then, once. Three corners during one slow save means one more save, not three.

`Load` is worth a second look, because it's easy to get subtly wrong. A corner can arrive while the load is in flight, and it has to be added to the saved count rather than lost. It's tempting to write that as `Corners += await store.Load(...)`, and it's wrong. A compound assignment reads `Corners` *before* the `await`, so a corner counted during the load is overwritten when the result lands. I ran it to be sure, with one corner counted during a load of seven, and got seven. Hence the separate line. 

`CornerKeeper` never says `ConfigureAwait(false)`, because everything after its awaits touches game state. The file-based `CornerStore` is the opposite, and the one place in the sample that does:

```csharp
public async Task<int> Load(CancellationToken cancellationToken)
	=> File.Exists(path)
		? int.Parse(
			await File.ReadAllTextAsync(path, cancellationToken)
				.ConfigureAwait(false),
			CultureInfo.InvariantCulture)
		: 0;
```

Parsing a number touches nothing but its own locals, so there's no reason to queue it for the game thread and make it wait a frame. And `ConfigureAwait(false)` only affects the `await` it's written on, which is easy to forget. `CornerKeeper`'s own `await store.Load(...)` doesn't have it, so the keeper still comes back to the game thread before it touches `Corners`. There's a test for that too, opted into because it reads a real file.

### Don't forget the tasks

`Update` can't await `Load` or `SaveUntilCurrent` (we'll see why shortly), so it starts them and carries on. The tempting way to do that is `_ = Load()`, the usual way to say "fire and forget", and it's more dangerous than it looks. A discarded task holds on to any exception it throws, and nobody ever looks. .NET does raise it once more, through an event, when the task is garbage collected, but that event does nothing unless you've subscribed to it, so in practice the exception disappears. It's arguably worse than `async void`, which hands its exception to the context instead. With our context installed, that means it's thrown out of `Update` on the next update, and the game crashes where you can see it. Without a context, it's thrown on a thread-pool thread, where no `try` in the game can catch it, and .NET ends the process on the spot. I tried it in a small experiment, and the stand-in game loop got two frames further before the whole thing vanished. That's loud, at least, but it's a crash nobody can recover from, with a stack trace that starts nowhere near the game loop.

So `CornerKeeper` keeps its tasks and checks them on every update. The failures it expects are caught inside, logged as warnings, and retried on the next corner, and those include `UnauthorizedAccessException` from a read-only save folder, which is easy to miss because it isn't an `IOException`. Anything else is a bug, so `RethrowIfFaulted` throws it on the game thread at the next update, original stack trace and all. A crash is a better outcome than a game that silently stops saving the player's progress.

### When the game closes

The last thing a game should do is lose the corner it counted just before you closed it, so `CornerKeeper` waits for a save in flight when it's disposed, for up to two seconds. Waiting for it nearly reintroduced [part two](/monogame-generic-host/)'s hang on exit. The rest of that save is queued for the game-loop context, and once the loop has stopped, nothing will ever run the queue. So the context gets one more method, which the composition root calls when the game loop ends:

```csharp
public void Complete()
{
	_completed = true;
	HandToThreadPool();
}
```

`Complete` hands anything still queued to the thread pool, and `Post` does the same for anything that arrives afterwards. There's no game loop left to protect, so the thread pool is exactly where it should go, and with nothing else running by then, `CornerKeeper` still doesn't need a lock. The sample's `Program.cs` disposes its services with `await using`, which gives `CornerKeeper` the chance to wait, and a save that fails while it waits is logged rather than thrown, because a dispose that throws helps nobody.

### Not across frames

Notice that `Update` itself isn't `async`. It's marked `[EachFrame]`, from part three, which hands it this frame's `WallHits`, and that's precisely why it can't await. Part three's frame scope is disposed at the start of the next update, so anything after an `await` in `Update` would be holding a `WallHits` that's already been thrown away. It's a cautious rule, since an async method could read its `WallHits` safely before the first `await`, but one careless line after it is all it takes, so the generator refuses the lot:

```
error SPF0002: 'CornerKeeper.Update' cannot be asynchronous: anything after an await would run in a later frame, after this frame's scope and its services have been disposed
```

So `Update` reads what it needs from this frame (one `int`'s worth, in this case) and starts the asynchronous work with values, never with frame-scoped services. Capture values across an `await`, not services from a scope that's about to end.

## The channels version

There's another way to keep I/O away from the game loop that doesn't need a custom context at all. Let the I/O live on its own thread entirely, and pass values to and from it through channels, a thread-safe queue from .NET's own [`System.Threading.Channels`](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels). Here's the same keeper built that way, with logging, error handling and a few fields trimmed:

```csharp
internal sealed partial class ChannelCornerKeeper(
	CornerStore store,
	ILogger<ChannelCornerKeeper> logger)
	: IDisposable
{
	private readonly Channel<int> _loaded = Channel.CreateBounded<int>(1);
	private readonly Channel<int> _toSave = Channel.CreateBounded<int>(
		new BoundedChannelOptions(1)
		{
			FullMode = BoundedChannelFullMode.DropOldest,
			SingleReader = true,
			SingleWriter = true,
		});

	public void Update(GameTime gameTime, WallHits hits)
	{
		_loading ??= Task.Run(LoadInBackground);
		_saving ??= Task.Run(SaveInBackground);
		RethrowIfFaulted(_loading);
		RethrowIfFaulted(_saving);
		if (!_isLoaded && _loaded.Reader.TryRead(out var saved))
		{
			_isLoaded = true;
			var countedWhileLoading = Corners;
			Corners += saved;
			if (countedWhileLoading > 0)
				_toSave.Writer.TryWrite(Corners);
		}
		if (hits.Count < 2)
			return;
		Corners++;
		if (_isLoaded)
			_toSave.Writer.TryWrite(Corners);
	}

	private async Task SaveInBackground()
	{
		await foreach (var corners in _toSave.Reader.ReadAllAsync(_stopping.Token))
			await store.Save(corners, _stopping.Token);
	}
}
```

`ChannelCornerKeeper` keeps its background tasks and rethrows their surprises the same way `CornerKeeper` does, and when it's disposed, it completes the save channel, so the saver writes whatever's left and stops, and it waits for that within the same two seconds.

The channels version has real advantages. The game thread and the I/O share nothing but the channels, so there's nothing to synchronise. And the save channel holds one value and drops the oldest when it's full, which gives the "only save the latest count" behaviour for free. `CornerKeeper` needed `_saving` and `_saveAgain` to do the same.

It costs something too. The background work has to be started off the game thread deliberately (that's what the two `Task.Run` calls are for), the load result has to be fetched from a channel rather than landing in the field that needs it, and the logic is split across two threads instead of reading top to bottom. Testing it is harder too. With the context, a test decides exactly when the queued work runs by calling `RunPending`. With channels, the saver runs whenever the thread pool gets to it, so the tests have to wait for a save to be asked for, with a timeout, rather than know. (You can design a channel-based keeper so the test drives the reader itself, but this one, like most, starts its own.)

The real difference is who decides when a result is dealt with. With the context, the code after the `await` decides, and it runs at the start of the next update. With a channel, the game decides, by when it reads. For saving a count, either works, and the context lets the logic read top to bottom. For anything with timing rules of its own, netcode being the obvious one, those rules should decide, and the right plumbing is whichever serves them, whether that's a channel, a coroutine or a job system you already have. Don't shape the game around the tool.

## Testing it

The tests use a fake `CornerStore` whose loads and saves only finish when the test says so, and finish on another thread, the way real I/O does. In a test, the test's own thread plays the game thread, and each update runs the same steps MonoGame would: start a new frame, run the pending queue, then update `CornerKeeper`. Here's the test that matters most:

```csharp
[Fact]
public Task WhenASaveFinishesOnAnotherThreadThenNothingHappensUntilTheNextUpdate()
	=> Context
		.GivenTheGame()
		.GivenTheGameHasStarted()
		.GivenTheSavedCountLoaded(7)
		.GivenACornerWasHit()
		.GivenACornerWasHit()
		.WhenTheSaveFinishesBetweenUpdates()
		.Then(corners => corners.Saved.Should().Equal(8));
```

The first corner starts a save of 8, the second sets `_saveAgain`, and the save of 8 then finishes on another thread between updates. Nothing should happen until the next update runs the queue, so the follow-up save of 9 hasn't been asked for yet.

Here's the uncomfortable part. Take the context away, and that is the *only* test that fails. All the others still pass, because without a context the code after each `await` simply runs on whichever thread finished the I/O, and in a test, nothing happens to be racing it. The behaviour looks right. It's just running on the wrong thread, beside the game loop, and a race that only shows up when the timing is unlucky is exactly what tests are worst at catching. Channels avoid the race too, and so does polling a task, so this isn't an argument against either of those. It's an argument against leaving the code after an `await` wherever it happens to land, because bringing it home to the game thread turns a bug no test can reliably find into one that can't happen.

There's a window test as well, opted into the same way as part one's. It runs the real game with a store that takes a moment to load 41 corners, waits for the square's first corner, and checks the count that's saved is 42.

## Summary

MonoGame leaves the code after an `await` to the thread pool, and game state doesn't like being touched from two threads at once. If I were adding asynchronous I/O to a MonoGame game tomorrow, I'd:

- **Install a `SynchronizationContext` on the game thread**, in the composition root, and run its queue once at the start of every update.
- **Run only what was queued before the update began**, so a chain of awaits can't keep a frame waiting.
- **Never await inside a method that's given this frame's services.** Capture values, start the work, and let it come back in a later update.
- **Catch inside any task you discard**, and log what you catch.
- **Let the game decide when results are dealt with.** The context suits straight-line logic like this; anything with timing rules of its own, like netcode, should pick whatever plumbing serves those rules.

What's your game waiting on?
