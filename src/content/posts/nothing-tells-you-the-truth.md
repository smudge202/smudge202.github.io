---
title: Nothing tells you the truth
description: Most space games know where everything is and decide how much of it to show you. In Clean Space, nothing knows where anything is except the universe itself, and every craft has to work it out for itself.
pubDate: 2027-02-01
tags: [sensors, beliefs]
section: clean-space
draft: true
---

Most space games have a radar circle. Anything inside it shows up as a little marker, in the right place, moving the right way, and usually labelled with what it is. Anything outside it is hidden. That's fog of war, and the trick behind it is that the game knows exactly where everything is all along. It's simply deciding how much of the truth to show you.

Clean Space doesn't do that. Only its universe knows the truth, and it isn't telling anyone.

I'll admit that this was never really a "decision". I played Eve Online for about a decade, where what you knew, and what the other side didn't, mattered enormously, and players built whole toolchains and permission schemes to gather, sort and guard it. I've also spent a long time in enterprise development, where a client holding data it has no business seeing is a finding in a threat model. A radar circle that has the whole truth but hides most of it trips exactly that alarm in my head. I know that it isn't a real leak (mostly), but the trust-boundary part of my brain fires anyway.

## What actually arrives

A sensor doesn't see things. It receives whatever happens to reach it. In Clean Space, a passive sensor, the kind that only listens, gets light arriving from a direction at a particular moment, and how bright it was in each of the colour bands the sensor was built to see. That's all it gets. Nobody tells it how far away the source is, how fast it's moving, or what it is. Brightness hints at distance, if you're willing to guess how bright the thing really is. Colour hints at temperature, but everything in one pixel reads as a single blend, and a rock somebody has heated looks a lot like a radiator. Those are clues, and somebody has to draw the conclusions.

Light also takes time to arrive. Across the distances of a solar system that's minutes, sometimes hours, so whatever you're looking at is where it *was*, not where it is now. A sensor has no way of telling you how old the light is either. Working that out is part of the conclusion too.

So in Clean Space, the universe only ever tells a sensor what arrived. Everything else is worked out by the craft's own models, the software it carries for turning what it received into what it believes. One observation gives you a direction, so on its own a single sighting is a line through space rather than a point, and a guess at brightness only puts a rough mark somewhere along it. Several sightings over time start to pin something down. A better model pins it down faster, and a cheaper one gets it wrong more often.

## A craft believes things

What a craft ends up with isn't a list of objects. It's a set of beliefs, each one saying roughly where something is, roughly how it's moving, perhaps what it is, how confident the craft is about all of that, and which observations led there.

A belief doesn't point at anything real. It might match an asteroid. It might match another craft. It might be noise that a cheap model with a twitchy threshold decided was something. Nothing in the game records which, and nothing ever steps in to correct it.

That last part is the bit I care about most. If your craft's models conclude that something just moved behind a rock, the game doesn't say "there was nothing there". It shrugs and carries on. You act on what you believe, and the universe decides what actually happens. If you burn towards a contact that was never there, you find out the way anyone finds anything out, later, indirectly, and possibly never.

I'm ex-military, and I sat through a fair few exercise debriefs where every unit went up on the map at once. From up there, some of the manoeuvres looked like something you'd never want to do. It's easy to be an armchair general with the whole picture in front of you, but the people making those moves didn't have it. They had what they'd seen, what they'd been told and what they'd learned, and they acted on it. That's all I want from every craft in Clean Space, and when it goes badly, that's the game working.

## What falls out of it

I didn't design most of what follows. It came with the idea.

The AI never needs blinding. I help build AI mods for Arma Reforger, where we separate a "director", which tells the AI where to go, from the characters, who are meant to act only on what they could possibly know. Reforger's AI is tied together, and a black box in places, so that boundary only goes so far. In Clean Space it doesn't have to be a convention. Every craft builds its beliefs the same way, whoever is in charge of it, so when an AI opponent is wrong, it's for real reasons: worse sensors, a cheaper model or an unlucky angle, rather than a difficulty setting that quietly hides things from it. Making an opponent harder, or easier, means changing its equipment and its models.

Deception just works, at least until somebody buys a better model. A decoy fools an enemy because nothing tells the enemy it's been fooled. They believe the false thing, and every decision they make next is built on it.

Getting identities wrong needs no scripting. Two craft passing close together can merge into one belief, one craft can split into two, and a track can follow the wrong object away.

Cheating has less to work with. Your client only ever receives what your craft believes, because there's nothing else to send it.

## What it costs

None of this is free. Deciding whether two sightings are the same object is a whole field of study in its own right, and it's the hard part. Memory becomes a hardware limit too, because a craft can only remember as much as it can store, so forgetting old beliefs is a decision with consequences.

And because no part of the game checks whether a belief is right, testing it needs a view that shows the truth beside what each craft believes. That view exists for me as the developer, and it must never reach a player.

The fog itself was never the expensive part. The expense is how much the universe has to precompute, snapshot and simplify behind the scenes so that every sensor still receives what it should.

## Where the physics comes from

I'm not a physicist. Where the physics carries real weight in these posts, I'll say where it comes from, and where something is the game's own invention, I'll say that too. If I've got the physics wrong somewhere, please tell me in the comments. I'd much rather hear it now.

Nearly everything else in the game leans on these fundamentals: navigating by where you believe things are, buying information from brokers who might be wrong or lying, even trusting a sensor that's only as good as the ore, refinement and manufacturing behind it. Expect them to keep coming back.

What's the space game that came closest to this for you, or did any of them?
