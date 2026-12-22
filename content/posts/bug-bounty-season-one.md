---
title: "How a Fresh Graduate Can Buy a Bike for His Ironman Using Bug Bounty"
date: 2026-11-13T09:00:00
draft: false
description: "Fresh out of university, I started bug bounty in July 2026 to pay for an Ironman bike. What the first months looked like, and why you should start too."
thread: "building"
line: "Four months, 212 reports and a workflow that now does the whole process."
tags: ["bug-bounty", "hackerone", "ai-agents", "career"]
---

# TL;DR

> In July 2026 I started bug bounty on HackerOne for a very noble reason: I needed to pay for an Ironman (and a bike). Four months and 212 submitted reports later I've been named Researcher of the Month by the DoD Cyber Crime Center, made the top 10 of new hackers worldwide on HackerOne and turned my notes into a multi-agent workflow that automates the whole process. This is how it went, minus the parts that would let you copy it (a hunter has to keep a few secrets 😉).

# Why I started

The honest answer is money. I had just finished my degree, I'm training for an Ironman in summer 2027, and between the race, the bike and everything around it, triathlon is not a cheap hobby. A friend who already did bug bounty kept telling me I should try it, so in July I finally listened.

I already had the basics from my pentesting job, CTFs and Hack The Box, but real programs are a different sport. In a CTF there is always a flag. In bug bounty there may be nothing to find, and when there is, someone else has often found it first.

# Train like it's a race

I didn't want to start by throwing scanners at production websites, so training came first and ran alongside the first reports:

- **PortSwigger's Web Security Academy, all of it.** By the end of July I had 271 of the 272 labs solved. The last one, a nasty request smuggling lab, fell on 19 August after a few more evenings.
- **Juice Shop and WebGoat** in August, to practise the same ideas on deliberately broken apps.
- **Reading disclosed reports.** HackerOne's public reports are the best free course there is: you see what real bugs look like, how good hunters write, and what programs actually pay for.

One thing I did from the first week turned out to be the most important decision of the whole season: **everything I learned went into a repository.** Every lab, every technique and every mistake became a note that my AI tooling could reuse.

# July and August: the first reports

My first report went out on 16 July. Four more followed before the month was over, and then August happened: **73 reports in a single month**, the busiest of the season.

Those weeks were about choosing where to hunt and learning what a triager wants to read. One of my early notes sums up the best advice I can give anyone starting out: *pick programs by what you're good at, not by the biggest bounty table.* The famous programs with huge payouts are also the most crowded ones.

Every single report taught me something about how to write the next one: lead with the impact, make the proof of concept impossible to misread, and never claim more than you can show.

August also brought the surprise of the season. Part of my hunting was on vulnerability disclosure programmes, the ones that pay in recognition instead of money, and the DoD Cyber Crime Center (DC3) and its Defense Industrial Base Vulnerability Disclosure Program named me **Researcher of the Month for August 2026**. I genuinely didn't expect it, and it's the reason I'd tell anyone starting out not to dismiss VDPs.

# September: from notes to agents

By September the notebook had grown into something else. On 8 September the workflow I'd been using informally became a proper system: **several agents, each with its own skills, working together on a target.** A few principles shaped it, and I don't mind sharing those:

- **The context that finds a bug is the worst one to judge it.** So something other than the hunter reviews every finding and tries to kill it before a real triager does. It has already stopped more than one report I would have happily sent.
- **Rules should be barriers, not reminders.** Staying in scope and following each programme's policy isn't left to good intentions. The workflow physically can't send a request where it shouldn't.
- **With dozens of programmes, choosing is the job.** Deciding where to spend the next hour matters more than any single technique.

That's as far as I'll go on how it works. The rest is the part that took months, and it's staying private.

Mid-September, my first report was triaged, resolved and paid on HackerOne. It wasn't a huge amount, but the feeling of a first bounty is something else.

# October: version 1.0

On 1 October I tagged version 1.0 of the workflow. My definition of 1.0 wasn't "finished". It was that **everything the system claims about itself is checked by a test that fails if it stops being true**. If you've ever trusted a tool that quietly lied to you, you'll understand why that matters.

In the middle of October, HackerOne put me in the **top 10 new hackers worldwide**, ranked by the reputation gained in the 90 days after a first valid report. Which also meant I officially stopped being a newbie.

The submitted reports tell the story better than I can:

<div class="bars" role="img" aria-label="Submitted reports per month: July 5, August 73, September 66, October 45, November 23 in the first twelve days">
  <div><span style="height: 7%"></span><b>5</b><i>Jul</i></div>
  <div class="max"><span style="height: 100%"></span><b>73</b><i>Aug</i></div>
  <div><span style="height: 90%"></span><b>66</b><i>Sep</i></div>
  <div><span style="height: 62%"></span><b>45</b><i>Oct</i></div>
  <div><span style="height: 32%"></span><b>23</b><i>Nov</i></div>
</div>

That's 212 reports in four months. The curve drops after August for two reasons: a good part of my time went into building the workflow, and from September on the reviewer started rejecting weak findings before they ever left. November is only twelve days old.

# Where it is now

Today the workflow automates the whole bug bounty process, end to end, and I spend my time on what it can't do yet and on making it better. It's the reason this blog now has a BC and an AC: everything in the archive was done by hand, before Claude, and this post is the first one written from the other side.

It stays private, but I'm happy to show it working if asked.

# If you're thinking about starting

Do it. Seriously. A few things I wish someone had told me in July:

- **Train first, then hunt.** The Web Security Academy is free and it's the best preparation there is.
- **Read disclosed reports every week.** Ten minutes a day is enough.
- **Pick programmes you understand**, not the ones with the biggest numbers.
- **Write everything down.** Your notes are your real tooling, with or without AI.
- **Expect duplicates and keep going.** Most reports won't pay at first, and that's normal. Push through until the private invitations arrive: that's when it really starts.
- **Respect the scope, always.** The rules aren't the obstacle, they're what makes this legal.
- **Don't skip VDPs.** No money, but they can open doors you didn't know existed.

Four months ago I was still doing labs. Now my agents hunt while I'm out on the bike. The best time to start was July. The second best is today.

# Wrap Up

Bug bounty started as a way to pay for a race and turned into the most interesting project I've worked on.

I won't lie, though: **the start is really frustrating.** Public programmes are crowded, reports come back as duplicates or informative, and for weeks it feels like everyone else got there first. But once a few valid reports land, the invitations to private programmes start arriving, and that changes everything: fewer hunters, fresher scope and teams that actually want to hear from you. Once you're in that loop of private invites, everything gets much better.

So if you start after reading this, hang in there through the first weeks, and tell me how your first report goes.
