---
title: Your craft doesn't know it's wrong
description: In most games, the one thing you can always trust is what your own craft tells you about itself. In Clean Space, a safety rule can do its job perfectly and still leave your best camera staring at the Sun.
pubDate: 2027-02-15
tags: [sensors, beliefs]
section: clean-space
math: true
draft: true
---

Games lie to you about plenty of things, but rarely about yourself. The enemy might be hidden and the map might be blank, but your own heading, speed and position are simply *correct*. The game knows them, so it prints them on the screen.

In Clean Space, <!-- live:nothing-tells-you-the-truth -->[nothing tells you the truth](/nothing-tells-you-the-truth/) about anyone else, and<!-- else -->nothing tells you the truth about anyone else, and<!-- end --> it doesn't make an exception for you. Which way your craft is pointing is something that it works out from its instruments, exactly as it works out where everybody else is. So it can be wrong about that, too, and it won't know.

## Never look at the Sun

The best infrared cameras are fragile things. They have to be kept extremely cold, some of them within a few degrees of absolute zero, and they must never, ever look at a star from as close as you are to the Sun. A telescope pointed at the Sun does what a magnifying glass does to a dry leaf, except that the leaf is the most expensive thing you own.

So you fit a shutter. Easy. Give the craft a rule that says "close the shutter whenever the Sun is in view", and get on with your day. Job done, right?

**Wrong.** How does the craft know that the Sun is in view?

## A turn nobody planned

A craft usually keeps track of its heading with two kinds of instrument. Gyros feel it turning, many times a second, but they drift. Star trackers look at the stars and say exactly which way it's facing, but less often, and now and then they get it wrong. So the craft uses the stars to work out how far its gyros are drifting, and corrects for it.

In the run below, I gave a craft a bad estimate of that drift, and one that's stuck. It believes that it's turning when it isn't, corrects for a turn that never happened, and so starts a real one. From then on it's rotating slowly, and is quite certain that it's holding still. Its star trackers can see what's going on. They report the truth, over and over, and the craft throws every report away because it disagrees with what the craft already believes.

Meanwhile, a cooled camera on its side is swinging towards the Sun.

I ran the same turn four times, with a different way of closing the shutter each time.

![Light reaching the camera at each sweep over four hours: all four creep up together until the Sun comes within reach at about 17 minutes, then a wide blue band for no shutter leaps above the level that brings silicon to its melting point with the orange dashes of the standing rule running along its middle, whilst the shutters on a Sun sensor and on an explosive backup stay far below it](../../assets/clean-space/clean-space-shutters.png)

For the first 17 minutes or so, all four cameras are wide open and there's nothing to choose between them. The light creeping up is stray sunlight, scattered around inside the camera by its own mirrors as the Sun gets closer. It's a warning, if anybody is listening. Then the Sun itself comes within reach, and between one sweep and the next the light leaps by a factor of several million.

The wide blue band is a camera with no shutter at all, taking the focused Sun on every sweep. The dashed line just beneath it is there for scale, and marks the energy it would take to bring a chip like this one to its melting point. The camera is getting more than twice that. The orange dashes running along the middle of the band are the camera protected by the rule. They're *identical*. The rule never fires, because the craft believes that the Sun is somewhere else entirely, and the rule only ever asked what the craft believes.

Nothing in it malfunctioned. The shutter worked, and so did the rule. You could test that rule all day long and it would pass.

The green line is the same shutter (the *blade* in the picture), closed by a small Sun sensor sitting beside the camera. It has no idea which way the craft is pointing and doesn't care. It sees bright light, so it shuts, and about a millionth of the energy gets through. The simple, stupid sensor beats the clever rule because it's looking at the Sun rather than at an opinion about the Sun.

The last one, in yellow, leaves the shutter to the crew, with an explosive, single-use backup behind them. The backup fires at the first flash and saves the camera, but leaves it blind until somebody can refurbish the shutter and re-arm it. Still, that beats having to replace the sensor. The crew close the shutter by hand about 42 minutes later. Better late than never, I suppose, although in this case not by much.

As for the rule, I've passed an inspection much like it. Surviving the army is all about learning how to fake it, and finding the loopholes. The first time we were allowed out during my phase 1 training, we were given a two-pint rule, which I chose to interpret as two pints of tequila. I arrived back at base well past curfew, and well past being steady on my feet. I was told to turn up for a punishment duty first thing the next morning. My platoon knew that if three people tipped up for that duty, the best dressed of them would be let off. So the lad with the cleanest, most beautifully ironed kit in the platoon, the sort that passed every inspection with flying colours, lent it to me for the day. It didn't fit, but even then, I flew through the inspection and got sent away again.

The Sergeant who'd given me the duty was absolutely furious, but you can only be punished once per mishap, so that was that. There was nothing wrong with the inspection. It just never asked whose kit it was.

These days I run into the same thing almost daily as a developer, to the point that I write my tests and my code as though the two are out to get each other. I'll write a test, take a breath, sit back down and stare at it for a moment, and then write something that passes the test whilst being as far from what I meant by it as I can manage. If it passes, the test needs more work. The shutter rule asks "does the craft believe that the Sun is in view?", and gets a perfectly good answer.

## This really happened

I didn't invent that stuck estimate. In March 2016, Japan's space agency, JAXA, lost an X-ray telescope called Hitomi, about five weeks after launch, and the turn in my run uses the rate from [their report](https://www.jaxa.jp/press/2016/05/files/20160531_hitomi_01_j.pdf) (it's in Japanese, so I'm relying on a translation).

After a routine manoeuvre, Hitomi's estimate of its gyros' drift stuck at 21.7° an hour, and it used its reaction wheels to stop a turn that wasn't there, which set it rotating. Its star tracker had the right answer. But the software had been told to reject any reading more than one degree away from its own estimate, so that a single noisy reading couldn't upset its aim, and by then the two were further apart than that. The truth was rejected for being too different from a belief.

There was a safety check for precisely this. If Hitomi strayed too far from the Sun, it was supposed to notice and put itself somewhere safe. It carried Sun sensors, too, but the check didn't use them. Their field of view was narrower than the range of angles that the telescope was allowed to work at, so the check used the craft's own calculated heading instead. According to that heading, everything was fine.

What finally destroyed it was a second mistake. With its wheels close to their limit, Hitomi gave up on them and fell back on its thrusters, and those had been given the wrong settings. They spun it faster instead of slowing it down, until parts of it broke away. The person preparing those settings didn't know that some of the numbers had to have their signs flipped by hand, because the tools were the developers' own, with no manual and no training for anybody else. The new settings should have been simulated before they were sent. Somebody did ask for that, out loud, and the message didn't get across. By JAXA's estimates, it took about six and a half hours from the first wrong turn to the break-up.

I'd never heard of Hitomi until the game led me to it, and I've read and watched a fair bit about it since. I can't decide whether it's death by committee or plain bureaucratic nonsense. There were presumably a lot of smart people around, and each problem looks fine when you take it by itself, but there seem to have been nearly a dozen of them, and they added up. I'm keeping it in mind as the game grows.

Hubble's safety check looks at the Sun itself. The door on the front of the telescope answers to the telescope's Sun sensors, and starts to close once the Sun comes within 35° of where it's looking. Even that isn't foolproof. In March 2021, a software fault put Hubble into safe mode and [the door didn't close](https://spaceflightnow.com/2021/03/12/hubble-resumes-science-observations-after-software-error/), so the team ended up switching it over to its backup motor.

## Where you park

A camera can be defeated without anything going wrong at all. Put one whose face must be kept very cold (6.7 K) in orbit 400 km above Mars, and give it a perfectly good cooler.

![Temperature of a cooled sensor's cold face over two orbits of Mars: in an ordinary orbit it climbs to around 274 K on the day side and only reaches its working 6.7 K briefly in shadow, whilst in a dawn-dusk orbit it stays at 6.7 K throughout](../../assets/clean-space/clean-space-parking.png)

In an ordinary orbit, with the camera kept turned away from the Sun but not from Mars, it's blind for 193 of the 237 minutes shown. The day side of a planet is itself a heater, and from that close it fills most of the sky beneath you. The cold face climbs to 274 K, about the temperature of a fridge, and only gets cold enough to work for a short while in the planet's shadow.

The dashed line across the picture is where *dark current* takes over. A detector like this one works by counting the electrons that light knocks loose, but heat knocks them loose as well, and the detector can't tell which is which. The warmer it gets, the more it "sees" with no light arriving at all, which is why these cameras have to be so cold in the first place. Above that line, heat alone fills every pixel within a second, and there's no room left for a picture.

I'd had a gut feeling that this would matter, and that games, to my knowledge, never model it. It took days of atmospheric calculations to prove it. What I'd expected, though, was a camera that shuts its eyes for part of the orbit and recovers once the day side is out of view. I hadn't accounted for the cooling needing time to catch up. In that ordinary orbit the camera spends about 42 minutes at a time in the planet's shadow, and only around 22 of them are any use.

Now move the same camera, with the same cooler, to an orbit that follows the line between day and night, where it can face away from both the Sun and the planet. It never warms up at all. NASA's WISE telescope flew that kind of orbit around the Earth, and [its designers' reason](https://arxiv.org/abs/1008.0031) was that looking at the Earth would "both blind the detector arrays and overwhelm the cryogenic system".

A slightly better cooler won't get you out of that, so you'll have to point the camera somewhere else, or park somewhere else.

I fully expect players to end up crowding into the good orbits, and not always because they've worked out why. In the absence of some sort of Planetary Traffic Control, it's human nature. You arrive at a planet, see that everybody is on a certain type of orbit, have no idea what they know that you don't, and join them.

## What it changes for you

Neither the bad turn nor the bad orbit is fixed by buying a better camera. Two captains can fly with the same camera, and one of them has a blind craft because of where they parked, or because of what they let the shutter listen to.

When your craft says that all is well, it's only telling you what it believes.

I've sat inside something like that. I was once the gunner in the lead tank of a convoy sent to evacuate a palace in the middle of a city, which is not what main battle tanks are made for. There was nowhere for us to sit back and watch over everybody else, so we stuck with the convoy all the way in, mounted everyone up, and left. Or nearly left. On the way out, our driver clipped the metal gates, which were a good 15 to 20 feet high. We didn't even feel it. As far as our tank was concerned, everything was fine, right up until the order came for the convoy to stop, because everything behind us that wasn't a tank was now stuck at a collapsed gate.

We at least had somebody behind us to say so. The most dangerous moment is when your craft has stopped listening to the one instrument that disagrees. In the run above, that was the star trackers.

They were ignored because the craft had been told to ignore them. Nearly everything about how a craft behaves is up to its owner and crew, and those standing instructions are its *doctrine*. What closes the shutter is doctrine, and so is how far a star tracker can disagree before it's no longer believed. To make that turn go as badly as it did, I had to make a few assumptions that are probably false, and play the part of a crew member who'd changed the settings to something that's, by any conventional measure, pretty wrong.

The craft will warn you about poor doctrine at the point that you set it. After that, it does as it's told. If you've told it to throw readings away, it throws them away, and if you want to know what they said, you'll have to go and find them yourself.

## In practice

### What the focused Sun does to a camera

A lens can't make the Sun's surface any brighter than it is, but it can make it fill much more of the view. For a source that shows a disc, as the Sun does, the power landing on each square metre of the detector depends on only two things (ignoring losses in the lens), the brightness of the source $L$ and the camera's focal ratio $N$:

$$
E = \frac{\pi L}{4 N^2}
$$

The Sun's brightness averages about 20 MW per square metre per steradian, so at $f/2$ that's roughly 3.9 MW/m², or 3.9 MJ/m² over a one-second exposure. Warming half a millimetre of silicon from 40 K to its melting point takes about 1.6 MJ/m². That comparison is a worst case. It assumes that the chip absorbs all of the light and keeps the heat where it lands, whereas in a real chip the heat spreads sideways within that second, so a small image of the Sun might not melt it at all.

Distance isn't in that equation. Further from the Sun its image is smaller, but every bit as fierce, for as long as the camera can still see it as a disc. The smaller spot is easier to cool, but distance alone doesn't make it safe to look back.

### What the lines count

Before the Sun comes within reach, the lines show stray light, nearly all of it sunlight scattered by the camera's own mirrors, and it climbs about eightfold as the Sun gets nearer. Afterwards they count the Sun's light alone. Stars, planets and rocks are left out, because each would light only a pixel or two.

The leap really is that sudden. The Sun takes about a minute to cross the edge of the frame, and the camera only looks every three.

### The planet as a heater

The sunlit side of a planet gives back, as reflected light and heat, about as much as it takes in. For Mars, that's a few hundred watts for every square metre. The cooler in that run had about 15 *milliwatts* to spare.

### What's real here

The Sun, Mars, the rate of Hitomi's turn and WISE's choice of orbit are real. The camera, its shutters and its cooler are plausible inventions, assembled from the sort of parts that exist. Hitomi and WISE show that the problems are genuine, but they don't check my numbers.

Hitomi's sequence of events comes from JAXA's report, which marks parts of it as estimated, because the craft was out of contact for much of the time. The angles for Hubble's door are from [NASA's guide to the telescope](https://lhea.gsfc.nasa.gov/archive/sm3b/art/pdf/media-guide/sec5.pdf).

## Over to you

I'm not a physicist, or a spacecraft engineer, so if I've got any of this wrong, please tell me in the comments.

I'd also like to hear about your own version of that shutter. What's the best safety check you've seen that worked perfectly, and protected nothing?
