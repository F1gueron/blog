---
title: "From a Reel to a Repo: Building the Bug Bounty Office"
date: 2026-12-01T08:00:00
draft: false
description: "How I turned Oddboro's pixel office into a Bug Bounty Office, where every program sleeps until a Claude Code session hunts it."
thread: "building"
line: "Every program is a person asleep in a dormitory, until a Claude Code session hunts it."
cover: "/assets/img/posts/bug-bounty-office-reel-to-repo/office-demo-poster.png"
coverAlt: "Pixel-art office with people asleep in a dormitory and others working in its rooms"
coverPos: "50% 29%"
tags: ["bug-bounty", "claude-code", "ai-agents", "pixel-art", "open-source"]
---

# TL;DR

> The plan: take Oddboro, an open-source pixel office for AI workers, and turn it into a Bug Bounty Office, where every program is a person asleep in a dormitory who gets up and walks to a room while a Claude Code session is hunting it.

# Background

The context: my bug-bounty hunts run as Claude Code sessions, and from the outside every terminal window looks the same. Then I saw an Instagram reel of a pixel office full of AI workers, and I wanted one. Not for AI workers, though. For my hunts.

So, with the help of Claude Code, I built one. Here it is, live:

<p align="left">
    <video autoplay loop muted playsinline controls preload="metadata" width="700" style="width: 100%; max-width: 700px; height: auto; border-radius: 8px;"
    poster="/assets/img/posts/bug-bounty-office-reel-to-repo/office-demo-poster.png"
    aria-label="Demo: people get out of bed, walk to their rooms and go back to bed">
        <source src="/assets/img/posts/bug-bounty-office-reel-to-repo/office-demo.mp4" type="video/mp4">
        <a href="/assets/img/posts/bug-bounty-office-reel-to-repo/office-demo.mp4">Download the mp4</a>.
    </video>
</p>

That's the office at 2x speed, on fake demo data: made-up programs and no real hunt (same for every screenshot with people in it). Everyone starts asleep. Then 10 people walk to SEARCH, 13 more spread over the rest of the building, and after a while they all go back to bed.

# What We Need

- A Mac. The Hack button needs Terminal.app and {{<inlineCode>}}lockf{{</inlineCode>}}, and the detector uses {{<inlineCode>}}ps{{</inlineCode>}} and {{<inlineCode>}}lsof{{</inlineCode>}}.
- Node 24 or later, and npm.
- Python 3.9 or later, standard library only. macOS's own {{<inlineCode>}}/usr/bin/python3{{</inlineCode>}} works.
- Claude Code, as {{<inlineCode>}}claude{{</inlineCode>}} on your PATH.
- A bug-bounty workspace with one folder per program.
- Your own music. Long story.

# Part 1: The Starting Point

I didn't start from zero. The base is [Oddboro](https://github.com/New-Altitude/Oddboro), by New Altitude, Inc., under the Apache-2.0 license. Its README sums it up: "AI workers called Odds work on a pixel-art floor, and where each one stands tells you what it is doing."

That last part is the whole idea. Bug Bounty Office is a fork of Oddboro at commit {{<inlineCode>}}d9551d3{{</inlineCode>}}, and it's not affiliated with or endorsed by New Altitude, Inc.

My code didn't invent the office, it just added a bug-bounty layer on top:

```
your workspace   → export.py → targets.json   → one person per program
claude processes → live.py   → who is hacking → people walk to rooms
Hack button      → Terminal: cd <workspace> && claude ... "<prompt>"
```

These people are not Odds, by the way. They start no AI runs of their own, they only show what our Claude Code sessions are doing.

# Part 2: Turning Programs Into People

First, we need people. That's {{<inlineCode>}}bugbounty/export.py{{</inlineCode>}}, and it's basically the office's guest list. It reads the workspace and writes {{<inlineCode>}}~/.bugbounty-office/targets.json{{</inlineCode>}}, with "Zero requests to any target," as its docstring says. The workspace looks like this:

```
<workspace>/
  CLAUDE.md          your rules for every hunt
  targets/
    <handle>/        one folder per program
      STATUS.md      optional: name, next step, what blocks it
      reports/       a .md here is a REPORTS job
      candidates/    a file here is a VERIFY job
```

A folder named like a handle is a program, and a program with nothing open is a SEARCH job.

Every program gets a bed, in handle order:

<p align="left">
    <img src="/assets/img/posts/bug-bounty-office-reel-to-repo/dormitory-asleep.png" width="700"
    alt="Demo people asleep in two dormitory wings">
</p>

Programs past the last bed stay off the floor, with just a console warning.

**Important**: Jobs never move anybody. They only decide where the Targets tab lists a program. A person gets up only for a live session.

# Part 3: Who Is Hacking Right Now?

Okay, now we've got people in beds. Next, we need to know when to wake them up.

This is where things got serious.

My first idea was to just read Claude Code's session files, but that failed against a real disk. Sessions keep getting writes after they stop, and a parent can wait silently for an hour while its subagents work.

So I made the second piece, {{<inlineCode>}}bugbounty/live.py{{</inlineCode>}}, ask the processes first. It goes in 4 steps:

1. **Alive**: A {{<inlineCode>}}claude{{</inlineCode>}} process (from {{<inlineCode>}}ps{{</inlineCode>}}) whose working folder (from {{<inlineCode>}}lsof{{</inlineCode>}}) is the workspace, a folder inside it, or a git worktree of it.
2. **Which program**: The session's prompt, matched against the Hack button's prompt pattern and any {{<inlineCode>}}programPatterns{{</inlineCode>}} we add. Otherwise, the program folders the session wrote to in the last 15 minutes, then the last hour.
3. **Which room**: The latest running subagent whose type we mapped to a room. Otherwise, SEARCH.
4. **Awake**: Some activity in the last 45 minutes. An open but quiet session is listed as {{<inlineCode>}}idle{{</inlineCode>}}, and its person sleeps.

Step 1 starts with one {{<inlineCode>}}ps{{</inlineCode>}} call:

```bash
# every process, with its start time and its full command line
ps -axww -o pid=,lstart=,args=
```

In step 2, reading a program's files doesn't count. It takes a write, an Agent call or a line in its request log (the optional {{<inlineCode>}}requestLog{{</inlineCode>}}). Why? Because opening a program's notes isn't hunting it.

And it only reads the structure of Claude Code's session files, like tool names and agent types. It never copies or prints the messages themselves.

Hover over a person and a tag shows its program, then something like {{<inlineCode>}}hacking · SEARCH{{</inlineCode>}}, or just {{<inlineCode>}}asleep{{</inlineCode>}}.

# Part 4: Walking to the Room

Out of the box there are 5 rooms: SEARCH, VERIFY (the library), REPORTS (the mail room), NEEDS MORE INFO and the DORMITORY. By default, every live hunt stands in SEARCH.

To fill the other rooms, we map our own Claude Code subagent types to them:

```json
{
  "agents": { "reviewer": "REPORTS" }
}
```

Now a session running a {{<inlineCode>}}reviewer{{</inlineCode>}} subagent stands in REPORTS. We can add rooms too: the plan has 4 more with seats waiting for our own agents, the lobby, the east workspace, the break room and the kitchen.

The demo video cheats a bit here: it fakes the detector's answers, so people walk to the other rooms too. That's what the floor looks like once we've mapped a few agents.

And nobody wanders. An Odd with nothing to do goes to bed. Why so strict? Because the moment people wander, where they stand stops meaning anything.

# Part 5: Ten in SEARCH, Five Everywhere Else

A hunt that walks to a full room and ends up standing in the corridor would be lying to us. So I added a test for it.

{{<inlineCode>}}targets-capacity.test.ts{{</inlineCode>}} gets 45 hunts out of bed at the same moment, from every wing of the dormitory: 10 for SEARCH and 5 for each of the other 7 rooms. Every hunt has to end up on a spot of its own, in its own room, with nobody left standing.

It runs in 4 setups, and all 4 pass.

Here's SEARCH with 10 demo hunts seated:

<p align="left">
    <img src="/assets/img/posts/bug-bounty-office-reel-to-repo/search-ten-hunts.png" width="700"
    alt="The SEARCH room with 10 demo hunts seated">
</p>

It has 12 seats: 10 for hunts, 1 for its Odd and 1 spare.

# Part 6: A Dormitory That Grows a Wing at a Time

The third piece is {{<inlineCode>}}bugbounty/gen_dorm.py{{</inlineCode>}}, and its docstring says it all: "Grow the office's DORMITORY to the west, one 28-bed wing at a time, so every target has a bed." The math is 2 lines:

```python
need = n + a.spare  # programs, plus 8 spare beds by default
wings = max(1, math.ceil(need / a.beds_per_wing))  # 28 beds per wing
```

So 3 programs get 1 wing, and 60 get 3. Past 12 wings, about 330 programs, it refuses.

Before writing anything, it runs {{<inlineCode>}}dorm-check.ts{{</inlineCode>}} to make sure every bed can be reached from the front door and every room keeps its seats. If not, nothing is written.

**Important**: Those plan files are tracked by git, and their wing count tells anybody roughly how many programs you hunt. So yeah, the dormitory is a bit too honest. Keep them out of your commits.

The plan in the repo has 2 wings, the fewest that seat the test's 45 hunts. Here it is, drawn straight from its floor plan:

<p align="left">
    <img src="/assets/img/posts/bug-bounty-office-reel-to-repo/office-floor-plan.png" width="700"
    alt="Floor plan render: two empty dormitory wings, the rooms and the street">
</p>

# Part 7: The Hack Button (and All the Ways It Says No)

Clicking a person opens their program's card in the Targets tab, with its jobs, its numbers and its next step. At the bottom sits the Hack button. It writes a small script and opens it in Terminal.app, and the script quotes every word:

```bash
cd '<workspace>' || exit 1
unset <21 variable names>
exec '/usr/bin/lockf' '-k' '-t' '5' \
  '<home>/.bugbounty-office/locks/<handle>.lock' \
  'claude' '--permission-mode' 'default' '<prompt>'
```

{{<inlineCode>}}cd{{</inlineCode>}} enters the workspace, or gives up. {{<inlineCode>}}unset{{</inlineCode>}} clears 21 variables a Claude Code session would hand on, like {{<inlineCode>}}CLAUDECODE{{</inlineCode>}}, so a hunt always runs on {{<inlineCode>}}~/.claude{{</inlineCode>}} with its {{<inlineCode>}}CLAUDE.md{{</inlineCode>}} files and auto-memory. And {{<inlineCode>}}lockf{{</inlineCode>}} runs {{<inlineCode>}}claude{{</inlineCode>}} under a lock for that program. The hunt is its own process, so it keeps running if the office stops.

Before anything opens, the office checks, and the first check that fails refuses the launch:

- **400** or **500** for an unknown handle or a broken config.
- **409** if a hunt the office started still holds the program's lock, or **503** if it can't check the lock.
- **409** if the detector, run right at the click, finds any session on the program, even an idle one, or **503** if the detector fails.
- **409** if the office launched the program less than 10 minutes ago.

My favorite line in the README: "Not knowing never lets a launch through."

Why so many ways to say no? Because the office itself never talks to a target, but the hunts it starts do. The Hack button is the one place where a click turns into traffic to a real program.

And if we follow the quick start, the button starts as a dry run: the example config sets {{<inlineCode>}}"terminal": false{{</inlineCode>}}, so it just shows us the whole line it would run.

# Part 8: A Name, a Beetle and No Music

Oddboro's license covers its code, not its name, so the fork needed a name of its own: Bug Bounty Office. It also needed a mark. I went with a gold beetle, for a bug bounty:

<p align="left">
    <img src="/assets/img/posts/bug-bounty-office-reel-to-repo/gold-beetle.png" width="256"
    alt="Gold pixel-art beetle, the Bug Bounty Office mark">
</p>

It's 15×14 pixels, and a 9×9 version hangs on the lobby sign:

<p align="left">
    <img src="/assets/img/posts/bug-bounty-office-reel-to-repo/lobby-sign.png" width="700"
    alt="The lobby sign with the gold beetle and BUG BOUNTY">
</p>

Then there's the music, the long story from the What We Need list. It's actually short: Oddboro's 25 tracks belong to New Altitude and sit outside the Apache license, so this fork ships none.

Bring your own: drop {{<inlineCode>}}.m4a{{</inlineCode>}} or {{<inlineCode>}}.mp3{{</inlineCode>}} files into {{<inlineCode>}}apps/office/static/audio/{{</inlineCode>}} and restart the office. Until then, the player says "No music yet" and all we get is the focus noise, a pink noise loop. Not exactly hacker-movie music (xD).

And since it's Apache-2.0, {{<inlineCode>}}MODIFICATIONS.md{{</inlineCode>}} lists every file that differs from Oddboro.

# Part 9: What Actually Worked (and What Didn't)

## Successes

The part I like most is what the office doesn't do:

- It never sends a request to a target. It reads files in the workspace and lists local processes.
- It never writes into the workspace.
- The rest of the office, inherited from Oddboro, connects out only for what we turn on, and {{<inlineCode>}}scripts/outbound.ts{{</inlineCode>}} lists every call.

## What Broke

Some things are still rough:

- **Mac only**: Anywhere else, the Hack button refuses with a 503 and says the hunt needs a Mac.
- **Everybody in SEARCH**: Until we map our own subagents, every hunt stands in the same room.
- **Fixture tests**: The detector's selftests use fake {{<inlineCode>}}ps{{</inlineCode>}} and {{<inlineCode>}}lsof{{</inlineCode>}} output, and no test covers the 10-minute repeat-launch guard.
- **Screenshots leak**: Hover tags show program handles, and the Targets tab header adds up the programs, jobs, earnings and reports.

That last one is why the demo in this post runs on fake data. My own office stays on my own screen.

# How to Actually Use This

The quick start works like this:

```bash
git clone https://github.com/F1gueron/bugbounty-office bugbounty-office
cd bugbounty-office
npm install --no-audit --no-fund
npm run sprites

mkdir -p ~/.config/bugbounty-office
cp bugbounty/config.example.json ~/.config/bugbounty-office/config.json
# Set "workspace" to your bug-bounty folder, and read the "launch" section.

bugbounty/start-office.sh
```

{{<inlineCode>}}start-office.sh{{</inlineCode>}} runs the exporter and the dormitory generator, starts the office if nothing answers, and opens {{<inlineCode>}}http://127.0.0.1:4500{{</inlineCode>}}. Two things before your first click:

- **Stop Oddboro first** if you run it too. This office uses its home, {{<inlineCode>}}~/.oddboro{{</inlineCode>}}, and its port, 4500.
- **In the first-run wizard**, choose the Main Street office, and leave out the Odd that sorts your email. Bug-bounty mail holds one-time codes.

To look around first, copy {{<inlineCode>}}bugbounty/example-workspace{{</inlineCode>}} out of the checkout and point {{<inlineCode>}}"workspace"{{</inlineCode>}} at the copy. It holds 3 made-up programs.

When you're ready, read the default launch prompt: *“/goal Find a valid, in-scope, reportable vulnerability in {handle}. Work only within the program's published scope and rules; notes live in {targetsDir}/{handle}/.”*

It starts with {{<inlineCode>}}/goal{{</inlineCode>}}, so trust your workspace in Claude Code once before your first Hack. Then flip {{<inlineCode>}}terminal{{</inlineCode>}} to {{<inlineCode>}}true{{</inlineCode>}}. The default permission mode is {{<inlineCode>}}default{{</inlineCode>}}, so Claude Code asks before it runs a command or edits a file, unless your settings already allow it. And the usual rule: only hunt programs whose rules you accepted, and only what's in scope.

If you spot a bug in the office itself, report it privately from the repo's Security tab.

# Wrap Up

And that's it, we went from a reel of a pixel office full of AI workers to a Bug Bounty Office where:

- Every program is a person asleep in the dormitory.
- A person gets up while a Claude Code session hunts that program, and walks to the room of what it's doing.
- SEARCH seats 10 at once and every other room at least 5, and a test proves it.
- The dormitory grows a wing at a time.
- The Hack button starts a hunt in Terminal, and says no whenever it isn't sure.

It's mostly Oddboro with a bug-bounty layer on top, and the Hack button only works on a Mac. But a glance at the floor tells me which programs are being hunted, which is all I wanted from that reel.

My next step? Hunting, obviously. Now I just get to watch it happen.

Files available at: [Figueron GitHub Bug Bounty Office](https://github.com/F1gueron/bugbounty-office)
