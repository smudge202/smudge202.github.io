---
title: Nothing tells you the truth
description: Most space games know where everything is and decide how much of it to show you. In Clean Space, nothing knows where anything is except the universe itself, and every craft has to work it out on its own.
pubDate: 2027-02-01
tags: [sensors, beliefs]
section: clean-space
math: true
draft: true
---

Most space games have a radar circle. Anything inside it shows up as a little marker, in the right place, moving the right way, and usually labelled with what it is. Anything outside it is hidden. That's fog of war, and it's a trick. The game knows exactly where everything is, and it's simply deciding how much of the truth to show you.

Clean Space doesn't do that. Only its universe knows the truth, and it isn't telling anyone.

I'll admit that this was never really a "decision". I played Eve Online for about a decade, where what you knew, and what the other side didn't, mattered enormously, and players built whole toolchains and permission schemes to gather, sort and guard it. I've also spent a long time in enterprise development, where a client holding data it has no business seeing is a finding in a threat model. A radar circle that has the whole truth but hides most of it trips exactly that alarm in my head. I know that it isn't a real leak (mostly), but the trust-boundary part of my brain fires anyway.

## What actually arrives

I've been obsessed with the idea of this game for over a decade, and two things I've wanted from the very start are the chance to deceive another player and the chance to sneak up on one. For the longest time I didn't know whether either was possible, because there's effectively no fog in space. Unless something is physically behind something else, it felt like a big enough sensor would simply always know where everything was. Putting real sensors and real physics in, it turns out, has been opening up opportunities on both fronts (in my entirely biased opinion).

A sensor sees light, not objects. In Clean Space, a passive sensor, the kind that only listens, gets light arriving from a direction at a particular moment, and how bright it was in each of the colour bands the sensor was built to see, and nothing more. Nobody tells it how far away the source is, how fast it's moving, or what it is. Brightness hints at distance, if you're willing to guess how bright the thing really is. Colour hints at temperature, but everything in one pixel reads as a single blend, and the sunlit side of a perfectly ordinary rock can look a lot like a radiator.

Light also takes time to arrive. Across the distances of a solar system that's minutes, sometimes hours, so whatever you're looking at is where it *was*, not where it is now. A sensor has no way of telling you how old the light is either. Working that out is part of the conclusion too.

So in Clean Space, the universe only ever tells a sensor what arrived. Everything else is worked out by the craft's own models, the software it carries for turning what it received into what it believes. One observation gives you a direction, so on its own a single sighting is a line through space rather than a point, and a guess at brightness only puts a rough mark somewhere along it. Several sightings over time start to pin something down, faster with a better model and less reliably with a cheaper one.

## A craft believes things

What a craft ends up with is a set of beliefs, each one the craft's best guess at where something is, how it's moving and perhaps what it is, along with how confident the craft is about all of that, and which observations led there.

A belief doesn't point at anything real. It might match an asteroid. It might match another craft. It might be noise that a cheap model with a twitchy threshold decided was something. Nothing in the game records which, and nothing ever steps in to correct it.

That last part is the bit I care about most. If your craft's models conclude that something just moved behind a rock, the game doesn't say "there was nothing there". It shrugs and carries on. You act on what you believe, and the universe decides what actually happens. If you burn towards a contact that was never there, you find out the way anyone does - later, indirectly, or not at all.

I'm ex-military, and I sat through a fair few exercise debriefs where every unit went up on the map at once. From up there, some of the manoeuvres looked like they'd been planned by someone who'd lost the map. Or a bet. It's easy to be an armchair general with the whole picture in front of you, but the people making those moves didn't have it. They had what they'd seen, what they'd been told and what they'd learned, and they acted on it. That's all I want from every craft in Clean Space, and when it goes badly, that's the game working.

## What it looks like

Every picture below comes from a recorded run of the engine, drawn by a view that only I get, because it puts the truth beside what one craft believes. The green diamonds are where things really are. Everything else is what the craft believes, drawn in blue if it was seen at the latest look. The sensor in every picture is a survey telescope that takes about 39 minutes to sweep its whole field, and each sweep is what I'll call a *look*.

### Nobody has guessed yet

After its very first look, a craft coasting towards the asteroid belt holds 265 contacts. Not one of them has a distance yet. Brightness only becomes a range once you know what kind of thing you're looking at, its *class*, and so far nothing has told the craft the class of any of them. So each contact is a line, from about 7.5 million km out to 5 AU, with every distance along it as likely as any other. The 225 objects really out there sit somewhere along their lines.

![Side view of 265 contacts after one look, each a flat line from about 7.5 million km to 5 AU, with the true positions of 225 objects scattered between 1 and 4 AU](../../assets/clean-space/clean-space-unclassified.png)

224 of those contacts are already *established*, after a single sighting each. That sounds like a contradiction, but established only means that the craft is satisfied that a contact isn't noise, and a bright enough sighting can't be. It says nothing about how far away a contact is, or what kind of object it might be.

One more look, 39 minutes later, already rules out the near distances. The craft has moved around 71,000 km in that time, and anything close would have shifted against the background far more than it did.

### Guessing badly

I learned this one the hard way. At one stage every rock in the belt really was 20 km across, laid out in a very obvious grid. There's no *random* in Clean Space (everything is deterministic, which is a chapter unto itself), so when the grid started to bother me, I built a seeded generator for realistic rocks and orbits. The first render afterwards looked great, with not a grid in sight, but every distance was off. The rocks had changed size, and the model was still assuming 20 km.

The quickest way to a distance is to assume a class for everything. Let the same craft keep looking for five days, with a model that calls everything a 20 km rock, and it hands back distances, confidently. That model is wrong about two things at once. Most rocks in the belt are smaller than 20 km, so they're fainter than it expects, which on its own would put them too far away. But it also assumes that every rock sits at an even 175 K, and the side facing the Sun is far warmer than that, and so far brighter, which drags them back too near. The two mistakes partly cancel each other out, and the answer is *still* wrong. The typical rock lands at about four fifths of its true distance.

![Five days of looks with every contact assumed to be a 20 km rock: most beliefs fall short of the true positions, Mars sits alone near 80,000 km, and a column of faint false alarms lines the far edge](../../assets/clean-space/clean-space-classified-badly.png)

Mars is far brighter than any 20 km rock, but the model assumes that it's one anyway, and the only way a 20 km rock could look that bright is to be about 80,000 km away rather than half an AU. It's the lone dot at the far left, and its truth is the marker on the same row near 0.5 AU. The craft loses it and finds it anew at roughly every other one of its 187 looks, because a rock that close should swing across the sky as the craft moves, and Mars stubbornly stays put. I'll admit that the endless rebirths made me laugh. They also showed an obvious hole in my classification, and plugging it is why a contact nobody has classified claims no distance at all, as in the first picture.

The column of dots hard against the right-hand edge is noise. Each is a false alarm, and they're all about equally faint, so the 20 km assumption puts every one of them at the single distance where such a rock would look that faint. The craft can't just drop them as noise, though. A sighting that faint could just as easily be a much larger rock much further away, so they're held as *tentative*, not yet established, until later looks either see them again or don't. The problem isn't what the sensor read. It's the model's naive one-size-fits-all guess.

### Moving instead of guessing

Guessing a class isn't the only way to a distance. The other is to move. The chart below follows one contact, which nobody has classified, through 38 sightings, and the band is the spread of distances the craft holds for it.

![Believed distance of one unclassified contact over 24 hours: a wide band from about 1.3 to 4 AU that barely narrows until our 1 km/s burn at 12 hours, after which it swings out, then closes on the true distance of about 2.5 AU](../../assets/clean-space/clean-space-parallax.png)

Whilst both our craft and the contact coast, the band barely narrows. Something moving at a velocity the craft doesn't know can explain the way its bearing changes at any distance, which is the classic limit of tracking by bearings alone. The craft's best guess even creeps outward, straight past the truth and out the other side, and it has no way of knowing. Distance only becomes measurable once the observer changes its own velocity, so our craft fires its engine between two looks, changing its velocity by 1 km/s across its line of sight, and the band closes on the truth. It isn't instant either. For the next few looks the belief swings further out, drops below the truth, then climbs back towards it. That's parallax, bought with fuel.

When I added that burn, I told a friend that I'd never come across the idea in hard sci-fi, which is odd, because I've read a tonne of it. Their reply was that it follows logically. At any scale, ranging something of unknown size and shape takes enough of a sweep to see it from two directions. It makes total sense. I'd just never done the 2+2, and the first hard sci-fi to use parallax to firm up a track will be getting a good review from me.

### Still not the truth

Neither a class nor a good distance gets you the truth. The first two pictures in this section are staged, in that a craft's course was chosen so that the coincidence would happen. A chance pass that close to a given rock is about a one-in-a-thousand event over five days. Everything after the set-up is the engine's own doing.

Our craft watches two others, with identical radiators, cross paths 10 m/s apart. For 13 looks, about eight and a half hours, they're closer together than its telescope can split, so they're one point of light. Our craft loses both of its contacts, establishes a third on the blend, and then a new one on each craft as they part.

![Three established contacts on two craft: Contacts 4 and 5 sit on the two real craft, whilst Contact 3, the blend, is still held between them, unseen for 2.6 hours](../../assets/clean-space/clean-space-two-craft-cross.png)

The longer it's been since a belief was last seen, the redder it's drawn, and Contact 3, the blend, is the stalest in the picture. Our craft last saw it whilst the pair was still one point of light, just before they parted, 2.6 hours ago. It still believes in it all the same. That's three established contacts on two craft, and nothing links any of them to the two it held before. Established means "not noise", never "the same object as before".

Next, another craft, 4.4 million km from ours, passes in front of a 106 km rock 1.6 AU away. I classified both contacts correctly after the first look, one as a craft and one as a rock. At the pass the two blur into a single sighting, and its colour reads 273 K. The other craft's radiators are at 300 K, but nothing about 273 K gives them away. A sensor sees the sunlit side of a rock, and half of the established contacts in the very first picture read within 20 degrees of that. It's one more slightly warm rock in a belt full of them, and that craft's own contact simply isn't seen at this look.

![A craft hidden by a rock: Contact 1, the rock, seen just now at 0.10 AU reading 273 K, beside Contact 2, the craft, unseen for 39 minutes, with one green marker for both objects](../../assets/clean-space/clean-space-hidden-craft.png)

The single green marker is both of them, less than a hundredth of an arcsecond apart. The rock's contact is wrong as well. It reads 0.10 AU against a true 1.59, because the rock is five times wider than a rock is presumed to be, and warmer by day, so its brightness puts it far too near. Its belief sits beside the marker rather than on it, too. A rock at 0.10 AU should drift across the sky faster than this one does, so our craft trusts its own prediction over the sighting, and ends up confidently wrong about both where the rock is and how far away.

Finally, another craft that has been coasting makes a 1 km/s burn across our line of sight, somewhere between two of our looks. Our craft knew where to expect it, the dashed circle, and it turns up well outside that.

![A craft that burned: the dashed circle where the sensor expected Contact 1, and the craft itself well below it, taken for a new Contact 2](../../assets/clean-space/clean-space-burn.png)

So it's taken for something new, a second established contact born of one craft.

## What falls out of it

I wanted everything that follows, but most of it never needed designing in its own right. It came with the idea.

The AI never needs blinding. I help build AI mods for Arma Reforger, where we split the AI in two. A "director" decides where everyone goes, and the characters themselves are meant to act only on what they could possibly know. Reforger's AI is tightly coupled, and parts of it are a black box, so that boundary only goes so far. In Clean Space it isn't a matter of discipline. There's simply no truth for the AI to peek at. Every craft builds its beliefs the same way, whoever is in charge of it, so when an AI opponent is wrong, it's for real reasons - worse sensors, a cheaper model or an unlucky angle - rather than a difficulty setting that quietly hides things from it. Making an opponent harder, or easier, means changing its equipment and its models.

Take deception. A decoy fools an enemy because nothing tells the enemy that it's been fooled, and it keeps working until the enemy finds better information (a better model, probes sent out, word from other craft nearby, and so on). Without any of those, they believe the false thing, and every decision they make next is built on it. The hidden craft above is the same trick the other way round, a crowd hiding a craft rather than a decoy passing for one. The first thing I want to try with it is shadowing one craft, tucked into its blind spot, to creep up on another. It's a guerrilla tactic straight out of *The Expanse*.

Getting identities wrong needs no scripting. Two craft passing close together can merge into one belief, one craft can split into two, and a track can follow the wrong object away. The crossing craft and the burn above show the first two.

As for cheating, your client receives what your craft believes, plus the raw observations its own sensors made, and never the truth, which leaves a cheat very little to work with.

That also means that you don't have to take my models' word for anything. A player could run models of their own over those observations, or build a whole front end of their own, and it still couldn't show them anything their craft never saw.

## What it costs

None of this is free, and every bit of it has hurt. Deciding whether two sightings are the same object is a whole field of study, and it's the hard part. And because no part of the game checks whether a belief is right, testing it needs the view every picture above was drawn from. That view exists for me as the developer, and it will (hopefully) never reach a player.

The nastiest problem I came across whilst putting this post together was a craft that grew more confident about Mars, and further from the truth, the more often it looked. With a look every six hours, its belief sat about 3 deviations out. With a look every 39 minutes, that rose to 8.6. Plenty of suspects were ruled out along the way, the test itself included. What settled it was running [Stone Soup](https://stonesoup.readthedocs.io/), an open-source tracking framework, over the same sightings. It was overconfident too, but more looks made it *better*, so getting worse with more looks was my own fault. Fortunately, this issue was resolved after a little face-desk-banging.

## In practice

### How long a look takes

For a detector chip $n$ pixels across, with pixels $p$ radians wide, the number of frames needed to cover a cone of half-angle $\theta$ is:

$$
N = \left\lceil \frac{2\pi\,(1 - \cos\theta)}{(n\,p)^2} \right\rceil
$$

One look then takes $N \times (t_\text{exposure} + t_\text{readout})$. With $\theta = 0.3$ rad, $n = 1024$ and $p$ at Nyquist sampling for a 0.1 m² aperture at 11 µm, $N$ comes to 1,127, and $1{,}127 \times 2.06\,\text{s}$ is 38.7 minutes. The chip size and readout time are borrowed from WISE ([Wright et al. 2010, *The Wide-field Infrared Survey Explorer (WISE)*, AJ 140, 1868](https://arxiv.org/abs/1008.0031)), and the 1 s exposure is my own choice, so the sweep time is grounded in a real instrument rather than measured on one.

### When two points become one

The [Rayleigh criterion](https://en.wikipedia.org/wiki/Angular_resolution), $\theta = 1.22\,\lambda / D$ for wavelength $\lambda$ and aperture diameter $D$, gives 7.8 arcseconds for this telescope at 11 µm. Anything closer together than that is one sighting. Its photons are its members' photons added in every band, and its direction is where their light centres, weighted by each one's brightness in the 10-12 µm band. Blends chain, too, so anything within the limit of any member joins, and a chain of three can be wider than the limit.

The engine splits a blend exactly at that limit. That's the design's own approximation, and it hasn't been checked against an instrument. A real fit to a blurred image loses a pair a little further out, by an amount that depends on how bright each member is and how much signal there is, so there's no single edge. If you know how to model that better, I'd like to hear it.

### What a blend's colour reads

The sensor in these pictures has two bands, at 4-5 µm and 10-12 µm. The photons of everything in the blend are added together in each band, and the ratio between the two totals maps back to a single temperature. For the hidden craft above, 300 K radiators in front of a 106 km rock come out at 273 K. Nothing in that one number says that two objects went into it. Telling a blend from one body takes three bands or more, and signal to spare.

### Why one more look rules out the near distances

In 38.7 minutes at 30.7 km/s relative to the Sun, the craft moves about 71,000 km, mostly along the direction it's looking. For a source 0.1 rad off that direction, the sideways part is about 7,100 km, which swings the bearing of something 0.05 AU away (7.5 million km) by about 3 arcminutes, and of something 2 AU away by about 5 arcseconds. A bearing good to an arcsecond tells the two apart at once.

## Where the physics comes from

I'm not a physicist. Where the physics carries real weight in these posts, I'll say where it comes from, and where something is the game's own invention, I'll say that too. If I've got the physics wrong somewhere, please tell me in the comments. I'd much rather hear it now.

Nearly everything else in the game leans on these fundamentals: navigating by where you believe things are, buying information from brokers who might be wrong or lying, even trusting a sensor that's only as good as the ore, refinement and manufacturing behind it. Expect them to keep coming back.

What would you change about them, or hope to see built upon them?
