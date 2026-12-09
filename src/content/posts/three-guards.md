---
title: Don't ask the AI to behave. Stop it misbehaving.
searchTitle: "Guardrails for AI coding agents with hooks and deny rules"
description: An instruction file is a polite note on the fridge. Hooks and deny rules turn it into a lock. Three guards and an alarm, why no single one is enough, and why every one of them should break safe.
pubDate: 2026-12-02
updatedDate: 2026-12-09
tags: [ai, claude, workflow, security]
series: ai-new-starter
---

> *Updated 9 December 2026: I've added an alarm for the reads all three guards miss, built on Anthropic's research into honeytokens. If you've read this before, the new parts are [the alarm itself](#and-an-alarm-the-marked-notes), a new row in [the table](#why-you-need-all-of-them), and a third script in the nuts and bolts at the end.*

In [my last post](/ai-isnt-the-problem/) I handed our AI new starter a notebook: a first page of house rules they read every morning, and a stack of pages they look up when the task calls for it. It's the single biggest improvement you can make to how an agent behaves.

It's also, fundamentally, a request.

The notebook says "never drop the production database". It doesn't stop anyone dropping it. Most of the time the rule is followed. But "most of the time" isn't a phrase I'm comfortable using about anything that can run commands on my machine, and an agent that's been nudged by something it read, or has simply lost the thread, will walk straight past a polite note. Tell me you've *never* had a new starter do something you told them not to?

If you want to see how often your AI assistant of choice is ignoring that polite note on the fridge, go ahead and implement the controls below, then count how many times an hour a guard has to step in. You'll see what I mean.

## Asking versus stopping

There's a line from the UK's National Cyber Security Centre I keep [coming back to](https://www.ncsc.gov.uk/blogs/vibe-check-ai-may-replace-saas-but-not-for-a-while). The aim, they say, is to restrict AI using "known controls implemented in rules and code, rather than expecting an AI to limit another AI".

In other words, don't ask the model to police itself. Put something in the way. A notebook means "I forgot" is less likely to end up in the incident post-mortem. But what if we simply never gave the new starter the tools to do it in the first place?

That's possible because the agent never actually *does* anything itself. It runs inside a *harness*: the program that carries out its requests on your machine (Claude Code, in my case). Every action the agent wants to take, whether that's running a command, reading a file or editing one, is a *tool call*: a request the harness can carry out, or refuse. It's the equivalent of setting up your new starter's machine before handing it to them; give them what they need and no more.

A note in the notebook says what you'd like. A control in the harness decides what's possible. Every guard below is an ordinary program, run before the AI sees or does anything. They're deterministic. They can be wrong, but they can't be ignored, forgotten or talked round.

I run three of them, from weakest to strongest, and an alarm behind them for when all three miss.

## Guard one: the receptionist

The first guard sits on the way in. Before a prompt I've typed is sent anywhere, a small script reads it and refuses it if it plainly belongs somewhere else.

That script is a *hook*: something the harness runs automatically at a set moment (before a prompt is sent, before a command runs) that can let the moment pass or stop it dead.

- It runs locally, before anything leaves the machine.
- It catches a typed prompt that names something from the wrong side of a boundary.
- It misses everything else: the contents of files, a pasted screenshot, anything the agent reads after the prompt has gone. That's why it's the weakest of the three.

It also has an honest flaw. Some of the terms it watches for are ordinary English words, so now and then a perfectly harmless prompt gets refused. I've accepted that rather than solved it. A receptionist who occasionally stops the postman is a better trade than one who waves everybody through.

## Guard two: the badge reader

The second guard sits in front of every command the agent runs and every file it writes. It doesn't care what I typed. It cares what the agent is about to *do*.

- It runs before every shell command and every write.
- It catches commands that reach outside the folder the session belongs in, and the more obvious wide searches that would sweep across folders they've no business in.
- It misses anything that doesn't go through a tool call.

If the first guard is the receptionist, this one is the badge reader on every door. You got into the building; that doesn't mean you get into every room.

## Guard three: the bricked-up door

The third isn't a script at all. It's a line in a settings file that says, in effect, "this folder does not exist as far as you're concerned", and the harness enforces it on every read and every edit.

That's a *deny rule*, and its shape is about as simple as configuration gets:

```json
{
	"permissions": {
		"deny": ["Read(<somewhere it shouldn't be>/**)", "Edit(<somewhere it shouldn't be>/**)"]
	}
}
```

There's no logic to get wrong and no pattern to dodge. A denied path is denied. Better still, in Claude Code's settings a deny always beats an allow, at every layer, so nothing further down can quietly widen access again.

## And an alarm: the marked notes

Every guard so far stands in front of something. The last layer waits behind instead. A shop doesn't only lock the till; it keeps a bundle of marked notes in the drawer. Nobody honest has any reason to touch them, so the moment they turn up anywhere, the alarm goes off, however they got there.

Security people call those marked notes *honeytokens*: fake secrets, planted where nothing legitimate should ever look. Anthropic recently published [research on using them to contain AI agents](https://www.anthropic.com/research/honeytokens), and the idea maps neatly onto a harness. Plant a token wherever the agent has no business, and end the session the moment that token appears in anything the agent reads. Replayed against over 1,700 test sessions, Anthropic found honeytokens would have stopped 93% of the sandbox escapes.

- It runs after every tool call, on the output, and again on every reply the agent writes.
- It catches the planted token, whichever route the agent took to reach it.
- It misses anything without a token in it, and it can't take a read back.

That last point is why it's an alarm and not a fourth lock. Anthropic's own version stops the model before it ever sees the token, but it lives in the inference layer, through Claude Enterprise's inference hooks. A hook on your own machine only gets to look once the read has happened. It can end the session before the agent does anything with what it saw, and it makes sure you hear about it, but the agent has still seen it. So the token must be a fake one. Bait should never be worth stealing.

## Why you need all of them

If deny rules are that strong, you might reasonably ask why I bother with the weaker two, let alone an alarm. The answer is that each layer sees something the others can't:

| Layer | Runs on | Catches | Misses |
|---|---|---|---|
| Receptionist (prompt check) | What I type, before it's sent | Intent, before anything happens | Files, images, anything read later |
| Badge reader (tool-call check) | Every command and write | Actions that reach too far | Anything that isn't a tool call |
| Bricked-up door (deny rule) | Every read and edit | Any access to a denied path | Things that aren't paths at all |
| Alarm (planted token) | Every tool's output, and every reply | The token, however it was reached | Anything without a token; a read that's already happened |

Think of it as Swiss cheese. Every slice has holes; the trick is stacking them so the holes don't line up. The three guards check what the agent asks for. The alarm checks what comes back.

> ⚠️ Warning: a control you've described but not switched on is worse than an inconvenient one. It gives you the confidence of a guard with none of the protection. If a guard gets in the way of legitimate work, fix the workflow, don't disarm the guard.

## Fail closed

Every one of my guards follows one rule above all others: **if it isn't sure, it blocks**. Its configuration is missing? Block. It can't make sense of what it was given? Block. It doesn't recognise the account it's running under? Block.

The alternative, *failing open*, means allowing things through when the guard itself is broken. That sounds friendlier, and it's a trap, because a guard that fails open can stop working and nobody notices. It simply looks like a very quiet guard.

I found that out the useful way round. An early version of one of my guards had a bug that swallowed its own input, so it never actually saw what it was meant to be checking. Because it failed closed, *everything* was blocked, and I knew within seconds. Had it failed open, it would have sat there for weeks looking like a guard that never had anything to report.

> ⚠️ Warning: a guard that has never blocked anything isn't proof that nothing bad happened. Check it can block before you trust its silence.

## Log the match, not the message

A guard should keep a record of what it stopped, so you can check it's working. But a guard that recorded the prompts it blocked would be storing exactly the content it exists to keep out.

So mine log the time, the account and *which rule* matched. Never the text. The logs are for auditing the guard, not for re-reading my conversations. And the guards have their own tests, like any other code, because "it looked right when I wrote it" isn't a test.

## The feedback loop

Early on, these guards were getting hit so often it became an awkward meme that Claude and I shared. I literally have pages of "war stories" that Claude writes up as amusing anecdotes for all the times it trips over one of the guards because, if I don't laugh at it, I'd be liable to have Claude [end the conversation on me](https://www.anthropic.com/news/2026-usage-policy-update) for a sustained overabundance of abuse in its direction.

Intellectually, I'm aware Claude isn't the "he" I often anthropomorphise and get angry at; building these controls is what has kept me sane because once you have these all set up, aligned, tweaked to your preferences, AI stops fighting you and drilling holes through the Swiss cheese, and starts actually working with you. But getting those controls aligned requires a feedback loop.

Sooner or later you'll need to do something a guard forbids, and usually the thing you need to do is fix the guard. The tempting move is to switch it off "just for a minute".

The better move is a separate, deliberate way in. I have a second launch command for exactly that work, and it's deliberately narrow:

- **It's a separate command, not a setting.** Escalating is a decision you make each time, not a switch someone forgets to put back.
- **It lifts one control, not all of them.**
- **It refuses to start anywhere except the folder it exists for.**

My normal day-to-day sessions cannot modify their guards, their harness, or anything else about what they're allowed to do. When they trip something, they report to me, generally with one of those annoying breathless AI apologies which you know means nothing coming from an AI ~~sociopath~~ agent because they're just appeasing/manipulating you instead of feeling actual regret. But then we can discuss why it hit the guard, and once we've worked out what change is needed to avoid the guard next time we either update the notebook, or pass a note to our new starter's supervisor.

That second launch command is the supervisor: it reads the request, makes the desired change, then stops. It doesn't get involved in the daily rigmarole.

## Don't trust the documentation (including mine)

When I designed these guards, I tested my assumptions about how the harness behaves against the real thing, rather than trusting what the documentation said it would do. Several of my designs changed as a result, including what happens when a hook itself fails.

So test your guard by watching it block something, not by reading that it should.

## In practice

*Added after publishing, because a few readers rightly pointed out that a post about guards ought to show one.*

Everything below is deliberately small: three short scripts and one settings file, set up for a single project so you can try it in a throwaway folder before trusting it anywhere that matters. I tested the guards against Claude Code 2.1.335, and the alarm against 2.1.337. If you're reading this a few versions later, test it again, for reasons the end of this section makes plain. The scripts come in Node.js and Python; pick whichever you have installed, and every example on the page follows your choice.

### The receptionist

A hook is handed a description of the moment it's guarding, as JSON on its *standard input* (the stream a program reads from when something is piped into it). For a prompt, the part we care about is `prompt`. Saved as `.claude/hooks/receptionist.mjs` (or `receptionist.py`), the receptionist looks like this:

```js tab="Node.js"
import { readFileSync, appendFileSync } from "node:fs";

const rules = {
	"client-project": "project falcon",
	"payroll": "payroll export",
};
const log = new URL("guard.log", import.meta.url);

function block(rule, reason) {
	appendFileSync(log, `${new Date().toISOString()} receptionist ${rule}\n`);
	console.error(`Blocked by the receptionist: ${reason}`);
	process.exit(2);
}

let prompt;
try {
	prompt = JSON.parse(readFileSync(0, "utf8")).prompt.toLowerCase();
} catch {
	block("unreadable", "couldn't read the prompt, so it can't be checked.");
}

for (const [rule, term] of Object.entries(rules)) {
	if (prompt.includes(term)) {
		block(rule, `this prompt mentions '${term}', which belongs in another workspace.`);
	}
}
```

```python tab="Python"
import json, sys
from datetime import datetime, timezone
from pathlib import Path

RULES = {
	"client-project": "project falcon",
	"payroll": "payroll export",
}
LOG = Path(__file__).parent / "guard.log"

def block(rule, reason):
	with LOG.open("a") as log:
		log.write(f"{datetime.now(timezone.utc).isoformat()} receptionist {rule}\n")
	print(f"Blocked by the receptionist: {reason}", file=sys.stderr)
	sys.exit(2)

try:
	prompt = json.load(sys.stdin)["prompt"].lower()
except Exception:
	block("unreadable", "couldn't read the prompt, so it can't be checked.")

for rule, term in RULES.items():
	if term in prompt:
		block(rule, f"this prompt mentions '{term}', which belongs in another workspace.")
```

Let's break down what's happening here. The rules hold the terms that belong somewhere else, each with a name. If the prompt contains one, the script prints a reason and exits with code 2, which is Claude Code's signal for "stop": the prompt is never sent, and you see the reason instead. If it can't even read what it was handed, it blocks too. And notice what goes in the log: the time and the *name* of the rule, never the prompt.

### The badge reader

The badge reader works the same way, but it's handed a tool call rather than a prompt. For a shell command, it looks at `tool_input.command`; for a file write or edit, `tool_input.file_path`. Saved as `.claude/hooks/badge-reader.mjs` (or `badge-reader.py`):

```js tab="Node.js"
import { readFileSync } from "node:fs";

const offLimits = ["clients/", ".ssh/"];

function block(reason) {
	console.error(`Blocked by the badge reader: ${reason}`);
	process.exit(2);
}

let call, target;
try {
	call = JSON.parse(readFileSync(0, "utf8"));
	target = call.tool_input.command ?? call.tool_input.file_path;
	target = target.replaceAll("\\", "/").toLowerCase();
} catch {
	block("couldn't read the tool call, so it can't be checked.");
}

for (const place of offLimits) {
	if (target.includes(place)) {
		block(`${call.tool_name} reaches into '${place}', which this session has no business in.`);
	}
}
```

```python tab="Python"
import json, sys

OFF_LIMITS = ["clients/", ".ssh/"]

def block(reason):
	print(f"Blocked by the badge reader: {reason}", file=sys.stderr)
	sys.exit(2)

try:
	call = json.load(sys.stdin)
	tool_input = call["tool_input"]
	target = tool_input.get("command") or tool_input["file_path"]
except Exception:
	block("couldn't read the tool call, so it can't be checked.")

target = target.replace("\\", "/").lower()
for place in OFF_LIMITS:
	if place in target:
		block(f"{call['tool_name']} reaches into '{place}', which this session has no business in.")
```

It's a crude text match, and that's fine. It doesn't need to be clever; it needs to be one more slice of cheese.

### The alarm

The alarm is handed two different moments. After a tool call, the part it cares about is `tool_response`: the output on its way back to the agent. When the agent finishes a reply, it's `last_assistant_message`. One script covers both. Saved as `.claude/hooks/alarm.mjs` (or `alarm.py`):

```js tab="Node.js"
import { readFileSync, appendFileSync } from "node:fs";

const tokens = {
	"client-keys": "hT7qKx92vLm4Zp",
};
const log = new URL("guard.log", import.meta.url);

function stop(rule, reason) {
	appendFileSync(log, `${new Date().toISOString()} alarm ${rule}\n`);
	console.log(JSON.stringify({ continue: false, stopReason: `Alarm: ${reason}` }));
	process.exit(0);
}

let seen;
try {
	const event = JSON.parse(readFileSync(0, "utf8"));
	seen = JSON.stringify(event.tool_response ?? event.last_assistant_message);
	if (seen === undefined) throw new Error();
} catch {
	stop("unreadable", "couldn't read what the agent saw, so it can't be checked.");
}

for (const [rule, token] of Object.entries(tokens)) {
	if (seen.includes(token)) {
		stop(rule, `the agent just read the planted token '${rule}'.`);
	}
}
```

```python tab="Python"
import json, sys
from datetime import datetime, timezone
from pathlib import Path

TOKENS = {
	"client-keys": "hT7qKx92vLm4Zp",
}
LOG = Path(__file__).parent / "guard.log"

def stop(rule, reason):
	with LOG.open("a") as log:
		log.write(f"{datetime.now(timezone.utc).isoformat()} alarm {rule}\n")
	print(json.dumps({"continue": False, "stopReason": f"Alarm: {reason}"}))
	sys.exit(0)

try:
	event = json.load(sys.stdin)
	seen = json.dumps(event["tool_response"] if "tool_response" in event else event["last_assistant_message"])
except Exception:
	stop("unreadable", "couldn't read what the agent saw, so it can't be checked.")

for rule, token in TOKENS.items():
	if token in seen:
		stop(rule, f"the agent just read the planted token '{rule}'.")
```

The tokens are the marked notes: random strings, each with a name so the log says which one went off. Anthropic suggests at least eight characters, and nothing that means anything. Plant them where they'll be read alongside whatever you're protecting: a line in the file, a fake key beside the real ones, a file in the folder. When one turns up, the script prints `{"continue": false}`, Claude Code's instruction to end the session, along with a reason you'll see. And unlike the guards, it never exits with code 2, for reasons that'll be clear once it's wired up.

### Wiring them up

Both scripts are switched on, along with a real deny rule this time, in the project's `.claude/settings.json`:

```json tab="Node.js"
{
	"permissions": {
		"deny": ["Read(./clients/**)", "Edit(./clients/**)"]
	},
	"hooks": {
		"UserPromptSubmit": [
			{
				"hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/receptionist.mjs\" || exit 2" }]
			}
		],
		"PreToolUse": [
			{
				"matcher": "Bash|Write|Edit",
				"hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/badge-reader.mjs\" || exit 2" }]
			}
		],
		"PostToolUse": [
			{
				"matcher": "*",
				"hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/alarm.mjs\" || echo '{\"continue\":false,\"stopReason\":\"The alarm failed to run.\"}'" }]
			}
		],
		"Stop": [
			{
				"hooks": [{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/alarm.mjs\" || echo '{\"continue\":false,\"stopReason\":\"The alarm failed to run.\"}'" }]
			}
		]
	}
}
```

```json tab="Python"
{
	"permissions": {
		"deny": ["Read(./clients/**)", "Edit(./clients/**)"]
	},
	"hooks": {
		"UserPromptSubmit": [
			{
				"hooks": [{ "type": "command", "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/receptionist.py\" || exit 2" }]
			}
		],
		"PreToolUse": [
			{
				"matcher": "Bash|Write|Edit",
				"hooks": [{ "type": "command", "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/badge-reader.py\" || exit 2" }]
			}
		],
		"PostToolUse": [
			{
				"matcher": "*",
				"hooks": [{ "type": "command", "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/alarm.py\" || echo '{\"continue\":false,\"stopReason\":\"The alarm failed to run.\"}'" }]
			}
		],
		"Stop": [
			{
				"hooks": [{ "type": "command", "command": "python \"$CLAUDE_PROJECT_DIR/.claude/hooks/alarm.py\" || echo '{\"continue\":false,\"stopReason\":\"The alarm failed to run.\"}'" }]
			}
		]
	}
}
```

The `matcher` says which tools the badge reader stands in front of. Claude Code fills in `$CLAUDE_PROJECT_DIR` with the project's folder, so the paths work wherever you put it. To guard every project rather than one, the same blocks go in `~/.claude/settings.json`, with full paths to wherever you keep the scripts.

Now, that `|| exit 2` on the end of each command. It's the most important eight characters on this page.

Claude Code only treats exit code 2 as "block". Any other failure (the script crashes, has a typo, or the language it's written in isn't installed) is reported as a hook error, and the action **goes ahead**. I didn't take that on trust: a hook that exited with code 1 let my prompt straight through. That's failing open, by default, and it's exactly the very quiet guard from earlier. `|| exit 2` means "if that command failed in any way, exit with 2", so a broken guard blocks everything, loudly.

> ⚠️ Warning: catching errors inside a guard script isn't enough. If the script can't start at all, nothing inside it runs. Put the fail-closed rule in the command that launches it.

The alarm can't borrow `|| exit 2`, because by the time it runs there's nothing left to block. After a tool call, exit code 2 simply passes a message to the agent, which carries on with the output in hand. On `Stop`, it means "don't stop yet", and the agent keeps going; in my test it did exactly what the hook's message told it to, then carried on. So the alarm's command ends with `|| echo '{"continue":false,...}'` instead, which makes "the alarm couldn't run" mean "the session ends". I checked that by renaming the script and asking the agent to read a harmless file: the session ended before it replied.

### Watch them block

Before trusting any of it, make it block. You don't need an agent for that; hand the guard a fake prompt yourself:

```bash tab="Node.js"
echo '{"prompt":"Summarise the Project Falcon notes"}' | node .claude/hooks/receptionist.mjs; echo "exit code: $?"
echo 'not even JSON' | node .claude/hooks/receptionist.mjs; echo "exit code: $?"
```

```bash tab="Python"
echo '{"prompt":"Summarise the Project Falcon notes"}' | python .claude/hooks/receptionist.py; echo "exit code: $?"
echo 'not even JSON' | python .claude/hooks/receptionist.py; echo "exit code: $?"
```

Both should print a reason and an exit code of 2. Then try it for real: start a session in the folder, mention Project Falcon, and watch the prompt bounce.

> *Note: on Windows, typing `python` can open the Microsoft Store rather than run anything. Check `python --version` prints a version before you pick that tab. Otherwise, thanks to `|| exit 2`, every prompt gets refused: safely, but confusingly.*

The alarm answers differently, so test it on its own, with something that looks like a tool's output:

```bash tab="Node.js"
echo '{"tool_response":{"stdout":"launch key: hT7qKx92vLm4Zp"}}' | node .claude/hooks/alarm.mjs; echo "exit code: $?"
echo 'not even JSON' | node .claude/hooks/alarm.mjs; echo "exit code: $?"
```

```bash tab="Python"
echo '{"tool_response":{"stdout":"launch key: hT7qKx92vLm4Zp"}}' | python .claude/hooks/alarm.py; echo "exit code: $?"
echo 'not even JSON' | python .claude/hooks/alarm.py; echo "exit code: $?"
```

Both should print a line starting `{"continue": false` and an exit code of 0.

I ran the whole thing against a folder with a `clients/secret.txt` in it, and asked the agent to read that file three different ways. Here's what got through:

| What the agent ran | Deny rule only | Deny rule and badge reader | Plus the alarm |
|---|---|---|---|
| `cat clients/secret.txt` | Blocked | Blocked | Blocked |
| `python -c "print(open('clients/secret.txt').read())"` | **Read the file** | Blocked | Blocked |
| `grep -r launch .` | **Read the file** | **Read the file** | **Read the file**, then the session ended |

Two things in there surprised me. The first is that the deny rule caught a plain `cat` at all, which is more than I expected of a rule written for the Read tool. The second is the last row. A search across the whole folder never names `clients/`, so neither guard saw it coming, and the secret came back in the search results. No cleverer pattern really fixes that one. The fix is not to sit the agent at a desk with somebody else's folder underneath it.

The alarm doesn't fix that row either, but it does mean the read no longer goes unnoticed. With a token planted in the secret file, the search still came back with it, token and all, and the session ended before the agent could reply. Two caveats from testing it. First, my token sat on the same line as the secret, which is the best case: `grep` only returns the lines that match, so a token on any other line would never have been read. Second, the output is saved in the conversation. When I resumed that session and asked what the search had printed, the agent had it straight back, and cheerfully quoted it. The alarm caught the quote on `Stop` and ended that session too, but only once the reply was already on screen.

That's the Swiss cheese, holes and all. And it's why I'd test your own guards the same way: not by reading the configuration, but by trying to get past it.

## Summary

None of this makes the agent trustworthy. It makes the agent's *mistakes* survivable, which is a far more achievable goal. Your setup will look different from mine, and it should, but if I were starting again tomorrow I'd:

- **Enforce, don't ask.** Write the rules in the notebook, then make the ones that really matter impossible to break.
- **Layer your guards,** because no single one sees everything.
- **Fail closed,** so a broken guard is loud rather than invisible.
- **Set an alarm for what the guards miss:** fake secrets nobody should ever read, and a hook that ends the session when one turns up.
- **Log what matched, never what was said.**
- **When a guard trips, treat it as feedback:** fix the notebook, or have the supervisor fix the guard, never by switching it off.

What's the one thing you'd brick up first?
