---
title: "Projects"
layout: projects
url: /projects/
date: 2026-11-13
description: "Atlas, RaidNav and something still under wraps: apps figueron builds after hours."
projects:
  - id: atlas
    name: "Atlas"
    tagline: "My whole life in one app, on iPhone and Mac."
    video: "/projects/atlas.mp4"
    poster: "/projects/atlas.jpg"
    verdict: "Honestly, it's way too good. I open it every single day."
    what:
      - "Atlas is where my days live: diary, habits, goals, training, certifications, CTFs and bug bounty, reading, cooking, finances, even the films and games I'm into. Fifteen modules, one place."
      - "It isn't a to-do list with extra tabs. It reads sleep, HRV, steps and training from Apple Health, turns them into fitness, fatigue and form, and runs an on-device correlation engine across every module, so it can point out what tends to go together in my weeks. It says *coincides with*, never *causes*."
      - "An AI agent can work with it too: a private bridge lets my agent read and update the library even with the app closed and the Mac switched off."
    facts: ["SwiftUI + SwiftData", "iPhone and native Mac", "iCloud sync", "Widgets", "HealthKit", "~79k lines of Swift"]
  - id: raidnav
    name: "RaidNav"
    tagline: "A copilot for adventure raids. So good I left it in my pocket."
    video: "/projects/raidnav.mp4"
    poster: "/projects/raidnav.jpg"
    verdict: "It ended up so overpowered that it took the fun out of the raid, so on race day I didn't use it."
    what:
      - "In a raid you get a paper map, a handful of controls worth different points and a time limit. RaidNav turns that into a plan."
      - "Photograph the race map and Claude reads the controls off it and lines the photo up over the real terrain. An offline network of every path and track within 80 km of Rivas, built from OpenStreetMap and elevation data, works out which controls to go for and in what order to score the most points before the cutoff."
      - "Then it navigates turn by turn, by voice, on foot or by bike, and replans from wherever you are when you go off route. Stuck on a riddle control? Ask the copilot."
      - "The catch: getting lost with a paper map is half the sport. With this in your hand there's nothing left to figure out, so it became the best app I never used."
    facts: ["SwiftUI + MapKit", "Offline routing graph", "Claude vision", "Voice navigation", "Run and bike profiles"]
---

Things I build after hours, mostly for myself. Two are finished. One is still under wraps.
