---
title: Meet the clerk at the filing cupboard
searchTitle: "Stopping parallel AI agents overwriting each other's work"
description: Run more than one AI agent on a project and they'll quietly overwrite each other. The fix I built routes every write through one door, and it turns out a door is the perfect place to check a lot more than that.
pubDate: 2026-12-16
tags: [ai, claude, workflow]
series: ai-new-starter
---

At the end of [the last post](/many-desks/) I'd hired a whole floor of AI new starters, one per desk, each with their own notebook pages and their own keys. Which left one obvious question hanging: what happens when two of them reach for the same file at the same time?

Because once you've got one agent doing useful work, the next step feels obvious. Run two. Or four. It feels like hiring, and for about a day, it is. Then you notice a change you watched being made has quietly vanished, because another session saved over it.

## The lost update

This isn't an AI problem. It's one of the oldest problems in computing, and it's got a name: the *lost update*.

Picture two new starters given the same report to fix. Each takes a photocopy back to their desk, makes their changes, and files their copy back in the cupboard. Whoever files last wins. The other's changes aren't merged, aren't flagged, and aren't anywhere. Nobody's told. Both of them think they did their job.

Agents make it worse, in three ways:

- **They're fast.** Two sessions can read, change and save the same file within seconds of each other.
- **They don't check.** An agent doesn't ask whether a file has changed since it last looked. It saves what it has.
- **They rewrite generously.** Asked to change one line, an agent will often write out the whole file, so it can undo a colleague's work in a part of the file it never meant to touch.

Having watched many a junior developer get a merge conflict wrong and wipe out an afternoon of their own (or someone else's) work, I already knew to keep a close eye on how AI sessions interact. There are a couple of ways to tackle it. The first I tried was letting the sessions talk to each other. Two of them messaged back and forth like a pair of chatty Cathys for about two hours before I finally asked them both what they were doing. Between them they'd essentially agreed a new spec, damn near a new project, and neither could tell me what I'd originally asked for without reading the transcript back.

So, if they can't be trusted to talk to one another, they need to talk to something else.

## Meet the clerk

That something else is a clerk, stood at the filing cupboard. New starters no longer get to wander up and take or file whatever they like. Everything goes through the clerk, in two steps.

**Signing files out.** A new starter tells the clerk which files they need to work on. The clerk hands over working copies with a ticket that says, in effect, "this is version 2 of these documents". Anyone else can sign out the same files; they get version 2 as well.

**Handing them back.** When they've finished, the new starter hands back their updated copies, ready to become version 3. If nobody else has beaten them to it, the clerk files the lot in one go. But if someone has: "Nope. Someone already gave me a version 3. Here it is. Have a rethink about what you were going to change, and come back to me with version 4." Nothing gets filed, and the new starter redoes their changes on top of the newer version, rather than over the top of it.

Mildly annoying for the new starter. Nobody's work disappears.

Behind the metaphor, the clerk is a small program on my machine: an *MCP server*, which is an add-on that gives the agent new tools. Here there are two, and they're the two steps above. Signing out is called *staging*; handing back is called *landing*. A few details make it trustworthy:

- **The "version" on the ticket is really a *hash*:** a short fingerprint calculated from a file's contents. Change a single character and the fingerprint changes. It doesn't care about timestamps, so a file "saved" with identical contents hasn't changed, and a confused clock can't fool it.
- **It's all or nothing.** A change that touches five files lands as five files or not at all, never three of them with two left behind.
- **It only files where it's told it may.** The program refuses to start without a list of folders it's allowed to write in.

## Confession: I didn't build it for that

Here's the thing. Stopping overwrites is a lovely benefit, but it isn't why the clerk exists.

One of my side projects is a mod for a game, built in its own development environment: Arma Reforger's Workbench. Workbench watches the project's files, and every time one changes, it recompiles. That's fine when a human saves a file every few minutes. It is *not* fine when an agent changes eleven files in nine seconds. Workbench wants one compile per batch of changes, and an agent writing files one after another gives it a dozen half-finished batches in a row.

So the clerk's first job was simply timing. The agent signs out the files it needs, works on its copies for as long as it likes, and hands the whole batch back in one go when it's finished. One change on disk, one compile, everybody happy.

If that sounds niche, it's less so than you'd think. Anything that watches files and rebuilds on every change has the same problem: development servers that hot-reload (this blog's own included), game engines that reimport assets whenever one changes, test runners in watch mode, and code editors re-indexing a project. Workbench just happens to be the one that falls over loudly.

The overwrite protection came along almost for free. With all the writes already queuing at the clerk, checking the version while they waited was easy.

## A door is a checkpoint

And that's the real lesson, the one I didn't see coming: **once every write goes through one door, that door is the best place in the building to check things.** So the clerk has picked up a few more jobs.

**The clerk nags.** I don't want comments in my code unless they explain something the code can't. It's written in the notebook, in no uncertain terms. And yet, once a long session's sheet of A4 has been summarised a few times, that rule is exactly the sort of thing that falls out. So now, when an agent tries to land a code file with a fresh comment in it, the clerk sends it straight back with a sternly worded note along the lines of "are you *sure* you need that? Because you've been told a thousand times." It's the same idea as [the guards](/three-guards/): a rule that kept being forgotten becomes a check that can't be.

**The clerk redirects.** My mod has localisation files: the text the game shows players, kept in several files whose indexes have to agree with each other. Getting that right means remembering a fiddly set of rules across multiple files, every single time. I could write those rules in the notebook and hope every new starter follows them perfectly. Instead, the clerk flatly refuses to file anything that touches a localisation file, and points the agent at a separate tool built to do exactly that job, correctly, every time. Translations don't go in the cupboard; take them to the translation desk.

That one generalises well. **When a job has fiddly rules spanning several files, don't teach every new starter. Build a desk that does it properly, and send them there.**

**Next, the clerk proofreads.** The direction I'm heading in is to make the clerk run the same kind of deterministic checks a build server would, before anything lands: does the code still pass its static analysis, and, if you're feeling brave, do the tests still pass? A change that fails never reaches the cupboard at all, so the agent finds out while it's still sat at the desk with everything in its head, rather than three tasks later.

> ⚠️ Warning: every check you add at the door is a check every change has to pass. Keep them fast and deterministic, or the clerk becomes the *queue* everyone's stuck in.

## Closing the side doors

None of this works if the agent can walk round the clerk. So the agent's own built-in ways of writing files are bricked up with deny rules, exactly as in the guards post. The clerk isn't a polite suggestion. It's the one door left open.

> ⚠️ Warning: allow one direct write "just this once" and every one of those checks is gone. A second way in will get used, usually at the worst possible moment.

Day after day, session after session, I added new memories, new skills, and strongly worded feedback to Anthropic that Claude was ignoring all the rules I'd laid down for it. I'd given it the filing clerk, told it what the clerk does and why, and Claude kept finding new ways into the filing cupboard. Honestly, it felt malicious, like Claude was trying to "hack my system". That's not how AI works though; you've asked it to "do *x*" and when it tried, something that is not you says "not like that", so Claude obediently finds another way to do *x*. It is trying to be helpful, and we can't control what it decides should and should not live on the A4.

So, not only do we close the side doors; we set an alarm on the door handles.

## The alarm

Every time the clerk files something, it keeps a record of exactly what it filed. So if a file in the cupboard ever changes and the clerk *didn't* file that change, something has come in through a window. When that happens, the alarm goes off: every session stops, and stays stopped until a human has been to look.

The beauty of it is that the alarm doesn't care *how* the change got in. I don't have to predict every window a helpful new starter might climb through; I only have to notice that someone did. It even goes off when *I* edit a file by hand, which is mildly annoying and entirely correct. The alternative is an alarm that has to be told which humans count, and that's an alarm with a hole in it.

> ⚠️ Warning: an alarm that isn't watching anything looks exactly like a quiet building. Know exactly which doors and windows it covers.

## In practice

The real clerk runs to a few hundred lines, most of them the checks and the alarm. The heart of it, though, is small enough to show in full, and it works. Here's a toy clerk with the two tools from earlier, tested in both languages against Claude Code 2.1.335.

### The clerk

Install the MCP SDK into a `.claude/clerk` folder in your project (`npm install @modelcontextprotocol/sdk zod` there, or `pip install mcp`), then save this alongside it as `clerk.mjs` (or `clerk.py`):

```js tab="Node.js"
import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const roots = process.argv.slice(2).map((root) => resolve(root) + sep);
if (roots.length === 0) {
	console.error("The clerk needs at least one folder it may file in.");
	process.exit(1);
}

const versionOf = (path) => (existsSync(path) ? createHash("sha256").update(readFileSync(path)).digest("hex") : "new");
const allowed = (path) => roots.some((root) => resolve(path).startsWith(root));
const reply = (value) => ({ content: [{ type: "text", text: JSON.stringify(value, null, 2) }] });

const clerk = new McpServer({ name: "clerk", version: "1.0.0" }, {
	instructions: "This clerk is the only way to change files here. Sign files out with stage_files, then hand them back with land_files. Never write files any other way, the shell included.",
});

clerk.registerTool("stage_files", {
	description: "Sign files out before changing them. Returns each file's content and the version you'll need to land it.",
	inputSchema: { paths: z.array(z.string()) },
}, async ({ paths }) => reply(paths.map((path) => ({
	path,
	version: versionOf(path),
	content: existsSync(path) ? readFileSync(path, "utf8") : "",
}))));

clerk.registerTool("land_files", {
	description: "Hand changed files back, each with the version you signed it out at. They all land, or none do.",
	inputSchema: { files: z.array(z.object({ path: z.string(), version: z.string(), content: z.string() })) },
}, async ({ files }) => {
	const refused = files.filter((file) => !allowed(file.path)).map((file) => file.path);
	if (refused.length) return reply({ landed: false, reason: "I don't file there.", refused });
	const moved = files.filter((file) => versionOf(file.path) !== file.version).map((file) => file.path);
	if (moved.length) return reply({ landed: false, reason: "Someone got there first. Stage these again and redo your change on top.", moved });
	for (const file of files) writeFileSync(`${file.path}.landing`, file.content);
	for (const file of files) renameSync(`${file.path}.landing`, file.path);
	return reply({ landed: true, files: files.map((file) => file.path) });
});

await clerk.connect(new StdioServerTransport());
```

```python tab="Python"
import hashlib, os, sys
from pathlib import Path
from pydantic import BaseModel
from mcp.server import MCPServer

roots = [Path(root).resolve() for root in sys.argv[1:]]
if not roots:
	sys.exit("The clerk needs at least one folder it may file in.")

def version_of(path):
	return hashlib.sha256(Path(path).read_bytes()).hexdigest() if Path(path).exists() else "new"

def allowed(path):
	return any(Path(path).resolve().is_relative_to(root) for root in roots)

class Change(BaseModel):
	path: str
	version: str
	content: str

clerk = MCPServer("clerk", instructions="This clerk is the only way to change files here. Sign files out with stage_files, then hand them back with land_files. Never write files any other way, the shell included.")

@clerk.tool()
def stage_files(paths: list[str]) -> list[dict]:
	"""Sign files out before changing them. Returns each file's content and the version you'll need to land it."""
	return [{"path": p, "version": version_of(p), "content": Path(p).read_bytes().decode() if Path(p).exists() else ""} for p in paths]

@clerk.tool()
def land_files(files: list[Change]) -> dict:
	"""Hand changed files back, each with the version you signed it out at. They all land, or none do."""
	refused = [f.path for f in files if not allowed(f.path)]
	if refused:
		return {"landed": False, "reason": "I don't file there.", "refused": refused}
	moved = [f.path for f in files if version_of(f.path) != f.version]
	if moved:
		return {"landed": False, "reason": "Someone got there first. Stage these again and redo your change on top.", "moved": moved}
	for f in files:
		Path(f"{f.path}.landing").write_bytes(f.content.encode())
	for f in files:
		os.replace(f"{f.path}.landing", f.path)
	return {"landed": True, "files": [f.path for f in files]}

clerk.run()
```

Let's break down what's happening here. The folders the clerk may file in come in on the command line, and with none, it refuses to start. `stage_files` hands back each file's content along with its version: a hash of what's on disk, or `new` for a file that doesn't exist yet. `land_files` checks *every* file before it writes *any*: one outside the allowed folders, or one that's moved since it was signed out, and nothing lands. Only then does it write each file to a temporary copy and swap them all in, which is close enough to all-or-nothing for a toy. And the `instructions` tell every session that the clerk exists and is the only way in. That last line matters more than it looks.

### Hiring it

The project's `.mcp.json` tells Claude Code how to start the clerk:

```json tab="Node.js"
{
	"mcpServers": {
		"clerk": { "command": "node", "args": [".claude/clerk/clerk.mjs", "."] }
	}
}
```

```json tab="Python"
{
	"mcpServers": {
		"clerk": { "command": "python", "args": [".claude/clerk/clerk.py", "."] }
	}
}
```

And `.claude/settings.json` switches it on, lets its two tools run without asking, and takes the agent's own Edit and Write tools away:

```json
{
	"enabledMcpjsonServers": ["clerk"],
	"permissions": {
		"allow": ["mcp__clerk__stage_files", "mcp__clerk__land_files"],
		"deny": ["Edit", "Write", "NotebookEdit"]
	}
}
```

### Watch it say no

To see a lost update stopped, I had a session sign a file out, overwrite it from the shell as a stand-in colleague, then try to hand back its own change against the version it had signed out:

```json
{
	"landed": false,
	"reason": "Someone got there first. Stage these again and redo your change on top.",
	"moved": ["notes.txt"]
}
```

The colleague's change was still in the file afterwards. Asked to land a file in the folder above the project, the clerk said "I don't file there", and nothing was written. The real clerk goes one better on conflicts and hands the newer version straight back; the toy just says which files moved, which costs the new starter one more `stage_files`.

### The side door

Before I added the `instructions` line, my first test went exactly the way I described earlier. Asked to change one word in a file, the session reached for its built-in Edit tool, got refused by the deny rule, and went straight for `sed` in the shell. It never even looked for the clerk. With the line in, every session I tried staged and landed through the clerk without being told.

But that line is a request, and you know how I feel about requests by now. The deny rule shuts the agent's own editing tools; the shell is still a side door. A badge reader like the one in [the guards post](/three-guards/) can refuse the obvious shell writes, but there are more ways to write a file from a shell than any pattern will catch. Which is exactly why the alarm exists: this clerk already knows the version of everything it files, so a ledger of those, checked before every prompt, gets you most of the way there.

## Summary

What started as "please stop recompiling eleven times in nine seconds" turned into the most useful piece of my whole setup. If I were building it again tomorrow, I'd:

- **Give agents one way to write files,** and brick up the rest.
- **Land only if nothing moved,** and hand back the newer version when something did.
- **Batch the landing** whenever something downstream recompiles on each save.
- **Turn the rules that keep getting forgotten into checks at the door.**
- **Give fiddly, multi-file jobs a desk of their own.**
- **Alarm the cupboard,** so anything that skips the clerk stops everything until a human looks.

So what would your clerk check?
