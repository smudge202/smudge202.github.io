---
title: Who builds the Game?
searchTitle: Dependency injection in MonoGame
description: MonoGame's Chicken vs Egg; GraphicsDeviceManager needs Game which needs the GraphicsDeviceManager - the loving stackoverflow of your average DI container. However, this is how to make DI work in MonoGame, and why.
pubDate: 2026-12-11
tags: [monogame, dotnet, csharp, testing]
series: monogame-di
---

If you write .NET for a living, you probably haven't constructed a service by hand in years. You register things, the container builds them, and the only `new` left in `Program.cs` is the `ServiceCollection`, if that. But should you foray into a MonoGame project, the template hands you this:

```csharp
using var game = new Game1();
game.Run();
```

Inside its constructor, `Game1` creates a new `GraphicsDeviceManager`, and anything else it needs comes from a bag called `Services`. If you try to register `Game1` in a container and inject something useful into it, things quickly go awry.

Let me be clear about where I'm coming from. I build enterprise software - loosely coupled, testable code is the entry barrier, and the UI is typically a thin layer, so when I talk to game developers I'm guilty of calling Unity, Godot and friends *rendering engines*. That's unfair, and I know it. They handle audio, input, physics, asset pipelines and, in some cases, an entire architecture of their own. But the jibe gets at what I want from them. They're the thing that puts my game on the screen. They aren't my game.

None of that makes engine code badly written; it's simply written for different priorities, like frame budgets and memory layout, and in MonoGame's case for faithfulness to the XNA API it grew out of, which is where `Services` comes from. Those are good reasons. They just aren't mine, and they usually leave the engine owning the lifecycle of everything, which is precisely what fights a container.

So I find myself in a balancing act. Pull as much of *my game* out of the engine's grip as I can, into plain classes I can construct, inject and test using my hard-won enterprise experience, and make the engine's side of the line a little less grimy where I can't. MonoGame makes the first half easier than most, because strictly speaking it's a framework rather than an engine. It hands you `Program.cs` and lets you decide what happens in it. The container is only involved during composition, so the game is handed its dependencies once, at startup, and keeps them in fields of its own. Sixty frames a second later, using a dependency is a field read like any other, and the container is never asked again. The costs that do matter inside a game loop, like allocation and memory layout, are a different conversation I'll leave for another day.

For MonoGame there's one knot to untie, and once you know where it is, it takes a handful of lines. Everything below runs on MonoGame 3.8.6.1 (DesktopGL) and .NET 11, and the full sample, tests included, is in [a companion repository](https://github.com/smudge202/monogame-dependency-injection/tree/part-1). (If you were after the UWP-era version of this post, it's [archived here](/monogame-di-2019/).)

## Chicken, meet egg

The knot is the `GraphicsDeviceManager`. Here's the end of its constructor, straight from [MonoGame's source](https://github.com/MonoGame/MonoGame/blob/v3.8.6.1/MonoGame.Framework/GraphicsDeviceManager.cs#L55-L97):

```csharp
public GraphicsDeviceManager(Game game)
{
	// ...defaults omitted
	if (_game.Services.GetService(typeof(IGraphicsDeviceManager)) != null)
		throw new ArgumentException("A graphics device manager is already registered.  The graphics device manager cannot be changed once it is set.");
	_game.graphicsDeviceManager = this;

	_game.Services.AddService(typeof(IGraphicsDeviceManager), this);
	_game.Services.AddService(typeof(IGraphicsDeviceService), this);
}
```

This manager needs the `Game` to exist, and then it registers *itself* with that game through an `internal` property you can't touch sans reflection, and into that `Services` bag I mentioned earlier. Meanwhile the game needs the manager to exist before it runs, or there's no graphics device to draw with.

So the obvious move of asking for a `GraphicsDeviceManager` in `Game1`'s constructor can't work. To build the game the container needs a manager; to build the manager it needs the game. If you were to wire that into Microsoft's DI container, it would spot the loop and refuse with *"A circular dependency was detected"*, which is at least more helpful than a stack overflow.

It's also worth naming what `Services` is. `Game.Services` is a `GameServiceContainer`, but despite the name it's no DI container. It's a bag of objects keyed by type that any code holding the game can rummage through. That's a [service locator](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/), and I've [said before](/abstraction-without-the-i/) that the only place your application should ask a container for things is the composition root. MonoGame uses it internally, and we'll come back to that, but it's not where *our* dependencies belong. So whenever I say *the container* from here on, I mean Microsoft's, never MonoGame's `Services`.

## Order is everything

The thing is, the game doesn't actually need the manager in its constructor. It needs it **before anything asks for the graphics device**. Presumably for a more authentic XNA taste, or perhaps to keep DI out of MonoGame's barrier to entry, the template instantiates it in `Game1`'s constructor. But look at how `Game` actually uses that `IGraphicsDeviceService`:

```csharp
public GraphicsDevice GraphicsDevice
{
	get
	{
		if (_graphicsDeviceService == null)
		{
			_graphicsDeviceService = (IGraphicsDeviceService)
				Services.GetService(typeof(IGraphicsDeviceService));

			if (_graphicsDeviceService == null)
				throw new InvalidOperationException("No Graphics Device Service");
		}
		return _graphicsDeviceService.GraphicsDevice;
	}
}
```

`Game` is looking the device up lazily, the first time anything asks, and unless your own code asks sooner, the first thing to ask is `Game.Run()`. It checks for a device before doing anything else, and asks the manager to create one if there isn't one yet. That also means the device doesn't exist until `Run` starts, so nothing could have used it any earlier, with or without us introducing a container.

And that's all the room we need. The container can build the game first, with whatever constructor you like, and the manager can come afterwards, as long as it's in place before `Run`. Stripped right back, the whole trick is three lines:

```csharp
var game = provider.GetRequiredService<Game1>();
_ = new GraphicsDeviceManager(game);
game.Run();
```

The manager doesn't even need assigning anywhere; its constructor has already registered it with the game. Admittedly the `_` discard on the `new` in that snippet looks odd, but we'll tidy it away shortly.

It's worth knowing that there are a couple of things you can easily get wrong messing with game initialisation:

- If you forget the manager completely then `Game.Run()` throws `No Graphics Device Service` the moment it starts, from inside MonoGame's own initialisation, before any of your code has run. At least it fails at startup, but nothing in the message says that you needed to create the manager, or at what point in the flow it needed doing.
- If you don't remove the template's creation of the `GraphicsDeviceManager` *and* create one in a composition root, the second one throws `A graphics device manager is already registered`. If you're converting an existing project, delete `new GraphicsDeviceManager(this)` from the game first.

## Let the container own it

A discard in `Program.cs` works, but it means the composition root has to remember an ordering rule that has nothing to do with *your* game. We can tidy that up with a pair of extension methods though - one to register the game, and one to run instantiation in the correct order:

```csharp
public static IServiceCollection AddGame<Implementation>(
	this IServiceCollection services,
	Action<GraphicsDeviceManager, IServiceProvider>? configureGraphics = null)
	where Implementation : Game
	=> services
		.AddSingleton<Implementation>()
		.AddSingleton<Game>(provider => provider.GetRequiredService<Implementation>())
		.AddSingleton(provider =>
		{
			var graphics =
				new GraphicsDeviceManager(provider.GetRequiredService<Game>());
			configureGraphics?.Invoke(graphics, provider);
			return graphics;
		})
		// ...plus forwards for MonoGame's own services, which we'll come to shortly

public static void RunGame(this IServiceProvider services)
{
	// MonoGame's GraphicsDeviceManager registers itself with the Game it is given, so
	// it can't be a constructor dependency of that Game. It has to exist before Run,
	// so resolve it first.
	// https://github.com/MonoGame/MonoGame/blob/v3.8.6.1/MonoGame.Framework/GraphicsDeviceManager.cs
	_ = services.GetRequiredService<GraphicsDeviceManager>();
	var game = services.GetRequiredService<Game>();
	foreach (var component in services.GetServices<IGameComponent>())
		game.Components.Add(component);
	game.Run();
}
```

Let's break down what's happening here:

- **The game is registered once**, as its own type, and `Game` is forwarded to that same instance. Our `RunGame` extension only ever needs to know it's running *a* game, not which one.
- **The graphics device manager is built by a factory** from the registered game, so the container owns it and disposes it alongside everything else when the provider goes away.
- **`configureGraphics` exists because the game can't receive the manager.** This action lets you set things like the back buffer size and does the configuration at the correct point in the sequence.
- **`RunGame` resolves the manager before running.** That's the ordering rule, written down once, with the one comment in the sample explaining why. I don't write many comments, but that discard will look weird to me when I come back to it in three months and don't remember why.
- **`RunGame` also hands the game its components.** Ignore that loop for now; it'll earn its place below.

With that in place, the game's own registrations look like a typical .NET module registration:

```csharp
public static IServiceCollection AddBouncingSquare(
	this IServiceCollection services,
	PlayfieldOptions playfield)
	=> services
		.AddSingleton(playfield)
		.AddSingleton<Bouncer>()
		.AddGameComponent<SquareRenderer>()
		.AddGame<BouncingSquareGame>((graphics, provider) =>
		{
			var options = provider.GetRequiredService<PlayfieldOptions>();
			graphics.PreferredBackBufferWidth = options.Width;
			graphics.PreferredBackBufferHeight = options.Height;
		});
```

`AddGameComponent` is another extension method of ours rather than MonoGame's, and it's the other half of that loop in `RunGame`. We'll come to both shortly when we're ready to draw something on the screen.

As for `Program.cs`, it's back to being boring, which is exactly what you want from it:

```csharp
using var services = new ServiceCollection()
	.AddBouncingSquare()
	.BuildServiceProvider();

services.RunGame();
```

The game itself takes what it needs through its constructor, like everything else in your codebase:

```csharp
internal sealed class BouncingSquareGame(Bouncer bouncer) : Game
```

`Bouncer` is the whole of the game's logic - a square bouncing around the window, in the finest tradition of idle DVD players. It knows nothing about MonoGame's graphics. Drawing the square is not *my game's* job; we'll get to how we hand that off shortly.

## One game per process

There's one more thing about `Game` you need to know before registering it. Here's the start of its constructor:

```csharp
public Game()
{
	_instance = this;

	LaunchParameters = new LaunchParameters();
	_services = new GameServiceContainer();
	_components = new GameComponentCollection();
	_content = new ContentManager(_services);

	Platform = GamePlatform.PlatformCreate(this);
	// ...
}
```

Constructing a game isn't free. It records itself in a static, and it creates the *platform*, which on desktop means the window. So:

- **A game is always a singleton.** Register it as transient and every resolution constructs another game, with another platform, and the static quietly switches to the newest one.
- **Resolving it has side effects.** Anything that resolves the game, a test included, opens a window. Hold that thought.

## What about MonoGame's own services?

Sooner or later something in your game needs one of MonoGame's own objects, like the `ContentManager` to load a texture, the `GameWindow` to react to a resize, or the graphics device to draw anything at all. It's tempting to wrap that `Services` bag up as a fallback for whatever Microsoft's container can't find. Before you do, look at what's actually in there, though. On desktop, MonoGame registers exactly three things - the platform, which is `internal`, so you shouldn't be messing with it, plus the graphics manager, twice, under two interfaces. Everything else you'd want hangs off the game as a public property, and exists as soon as the game does.

So forward them explicitly instead. These are the lines I skipped when we first looked at `AddGame`:

```csharp
.AddSingleton<IGraphicsDeviceService>(
	provider => provider.GetRequiredService<GraphicsDeviceManager>())
.AddSingleton(provider => provider.GetRequiredService<Game>().Content)
.AddSingleton(provider => provider.GetRequiredService<Game>().Window);
```

Now any class can ask for a `ContentManager` the way it asks for anything else.

### The catch

Every one of those hangs off the game, so nothing the game takes in its *constructor* can depend on them, because building them needs the game, which is itself still waiting to be built. Give `BouncingSquareGame` a renderer that takes `IGraphicsDeviceService`, and the chicken and the egg are back, one step removed. The moment the game is resolved:

> A circular dependency was detected for the service of type 'Microsoft.Xna.Framework.Game'.

The good news is that it happens at startup, with a clear message, before a window has even opened. The bad news is that the composition test we'll meet shortly *won't* catch it. The container can only validate what it can see, and factory registrations like these forwards are taken on trust.

There's a second, quieter problem: there's no graphics device at all before `Run`, so anything that grabs it in a constructor finds nothing there.

### Let components do the drawing

MonoGame already has a way out of both, and it's game components. A `DrawableGameComponent` depends on the game, rather than the other way round, so there's no cycle, and MonoGame calls its `LoadContent` once the device exists and its `Draw` every frame. So the drawing lives in a component that the container builds:

```csharp
internal sealed class SquareRenderer(Game game, Bouncer bouncer)
	: DrawableGameComponent(game)
{
	private SpriteBatch? _spriteBatch;
	private Texture2D? _pixel;

	public override void Draw(GameTime gameTime)
	{
		if (_spriteBatch is null || _pixel is null)
			return;
		_spriteBatch.Begin();
		_spriteBatch.Draw(_pixel, bouncer.Square, Color.OrangeRed);
		_spriteBatch.End();
	}

	protected override void LoadContent()
	{
		_spriteBatch = new SpriteBatch(GraphicsDevice);
		_pixel = new Texture2D(GraphicsDevice, 1, 1);
		_pixel.SetData([Color.White]);
	}

	protected override void Dispose(bool disposing)
	{
		if (disposing)
		{
			_spriteBatch?.Dispose();
			_spriteBatch = null;
			_pixel?.Dispose();
			_pixel = null;
		}
		base.Dispose(disposing);
	}
}
```

Registering a component with the container is a two-liner, and the loop we skipped over in `RunGame` hands every registered component to the game before it runs:

```csharp
public static IServiceCollection AddGameComponent<Component>(
	this IServiceCollection services)
	where Component : class, IGameComponent
	=> services
		.AddSingleton<Component>()
		.AddSingleton<IGameComponent>(
			provider => provider.GetRequiredService<Component>());
```

`SquareRenderer` gets its `Bouncer` the same way the game does, and the game's constructor stays exactly as small as it was.

> *Note: The game disposes its components, its `Content` and its graphics manager when it's disposed, and the container disposes them too, because it built them. Everything here copes with being disposed twice (it's why `SquareRenderer` sets its fields back to `null`), but if a breakpoint in `Dispose` gets hit twice, that's why.*

### Wrapping and falling back

There are two things I'd steer clear of. The first is wrapping `ContentManager` in an interface of your own so you can fake it in tests, something like this:

```csharp
public interface TextureLoader
{
	Texture2D Load(string assetName);
}
```

It looks sensible until you try to write the fake. It has to hand back a `Texture2D`, and every way of making one needs a `GraphicsDevice`, which is exactly what the test was trying to avoid. You've bought a layer of indirection and no testability at all.

If your logic needs something from an asset, abstract it in your game's terms instead:

```csharp
public interface LevelSource
{
	Level Load(string name);
}
```

A test can hand back a `Level` it built itself, and the real implementation, the only one that knows `ContentManager` exists, sits at the engine's edge alongside `SquareRenderer`.

The second is falling back to `Services` for anything Microsoft's container can't find, the temptation this section started with. Beyond there being almost nothing in there to fall back to, it would hide dependencies from that container's validation, and whether something resolved would depend on *when* it was asked.

`Services` is MonoGame's internal plumbing; the game's constructor even builds its `ContentManager` on it, as we saw earlier. Leave it to the framework that owns it, and keep your dependencies in Microsoft's container and in constructors, where you can see them.

## Testing without a window

Now for the payoff. Because `Bouncer` arrives through the constructor rather than being built inside the game, a test can resolve it from exactly the registrations `Program.cs` uses, with no mocks standing in, and without a window, a graphics device or a game in sight:

```csharp
[Fact]
public Task WhenSquarePassesTheFarEdgeThenItBouncesBack()
	=> Context
		.GivenPlayfield(width: 200, height: 200, squareSize: 50, speed: 100)
		.WhenAdvancing(TimeSpan.FromSeconds(2))
		.Then(square => square.Location.Should().Be(new Point(100, 100)));
```

That's [FluentGwt](https://github.com/smudge202/fluentgwt), my own Given/When/Then library<!-- live:given-when-then-without-the-gherkin -->, which I've [written about separately](/given-when-then-without-the-gherkin/)<!-- else --><!-- end -->. The `Given` calls the same `AddBouncingSquare` that `Program.cs` does, and the `When` resolves `Bouncer` from the container those registrations produce.

Remember the side effect, though. You can't resolve the *game* in a test that runs on every build, because that opens a window, and most CI agents don't have a screen to open it on. What you can do is let the test's container check the game's constructor without calling it:

```csharp
[Fact]
public Task WhenComposedThenEveryRegistrationValidates()
	=> Context
		.GivenTheBouncingSquare()
		.WhenValidating()
		.Then(valid => valid.Should().BeTrue());
```

FluentGwt builds its container with `ValidateOnBuild` switched on, so the first resolution of anything checks that every type registered *by type*, `BouncingSquareGame` and `SquareRenderer` included, can have its constructor satisfied. Nothing is constructed, so no window opens. (Factories, as we saw, are taken on trust.) Delete the `Bouncer` registration and the test fails, naming the culprit:

> Unable to resolve service for type 'ConstructorInjection.Bouncer' while attempting to activate 'ConstructorInjection.BouncingSquareGame'.

Compare that with `Services`, where you'd get nothing at all until the game is running and something asks for the missing service. Constructor injection moves that mistake from "the game crashed on my machine" to "the build failed", which is a trade I'll take every time.

Actually running the game, window and all, is an integration test. It's worth having, but not on every build, so FluentGwt makes it opt-in and makes it say why:

```csharp
[IntegrationFact(
	IntegrationJustification.Display,
	"Opens a real window and reads back what it drew")]
public Task WhenTheGameRunsThenTheSquareIsDrawn()
	=> Context
		.GivenTheBouncingSquare()
		.GivenAProbeThatExitsOnceItHasLooked()
		.WhenTheGameRuns()
		.Then(orangePixels => orangePixels.Should().Be(50 * 50));
```

The probe is one more game component, registered by the test alongside the real ones. It draws last, and after thirty frames it reads back what's on screen, counts the orange pixels and exits the game. Build without `-p:FluentGwtIntegration=true` and the test is skipped, with its justification and reason in the skip message, so every build says what it didn't test and why.

## Summary

MonoGame's graphics device manager will always need the game before the game can run, so the trick isn't to fight that, it's to do things in the right order. If I were setting up a new MonoGame project tomorrow, I'd:

- **Let the container build the game**, and take the game's dependencies through its constructor, like everywhere else.
- **Create the `GraphicsDeviceManager` after the game and before `Run`**, once, in an extension method that says why.
- **Register the game as a singleton**, and never resolve it anywhere a window would be unwelcome.
- **Forward MonoGame's own services explicitly**, and keep anything that needs them out of the game's constructor. Components are made for it.
- **Leave `Services` to MonoGame** and keep your own dependencies out of it.
- **Validate the container in a test**, so a missing registration fails the build rather than the game.

Have you been using the `Services` bag? Anything you're doing with that bag you couldn't do with dependency injection?
