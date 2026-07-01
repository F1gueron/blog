---
layout: post
title: "Planning"
date: 2025-06-04T09:00:00
categories: [easy]
os: "linux"
tags: [CVE-2024-9264]
draft: false
owner: "rev_figueron"
permissions: "-rwxr-xr-x"
filesize: "24KB"
icon: "terminal"
type: "file"
---
<p>
    <a href="https://app.hackthebox.com/machines/660">
        <img src="https://labs.hackthebox.com/storage/avatars/c9efb253e7d1d9b407113e11afdaa905.png" width="500"
        alt="UnderPass machine image">
    </a>
</p>

# UnderPass Writeup

## Table of Contents

1. [Service Enumeration](#1-service-enumeration)
2. [Web Recon](#2-web-recon)
3. [Grafana](#3-grafana)
4. [Privilege Escalation](#4-privilege-escalation)

## 1. Service Enumeration

We start with the usual `nmap` scan. Port 80 is open, so we add the hostname to `/etc/hosts` and navigate to the page.
<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 172350.png" width="700"
    alt="Nmap scan result">
</p>

## 2. Web Recon

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 123941.png" width="700"
    alt="Web recon screenshot">
</p>

The landing page displays some courses but no further information. Web scraping and subdomain enumeration are attempted.

Web scraping yields nothing useful, so we use `ffuf` to search for subdomains:

```bash
ffuf -u http://planning.htb -H "Host:FUZZ.planning.htb" -w /usr/share/seclists/Discovery/DNS/namelist.txt | grep -v 301
```

The scan finds a subdomain: `grafana.planning.htb`. We add it to `/etc/hosts` and visit it.

## 3. Grafana

Grafana is an open-source tool for visualizing and analyzing data from sources like Prometheus or MySQL. It allows building real-time dashboards and setting up alerts for metrics and logs, commonly used for monitoring systems and infrastructure.

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 123909.png" width="700"
    alt="Grafana dashboard">
</p>

Grafana is vulnerable to CVE-2024–9264, a remote code execution vulnerability exploitable by admin users. This machine gives us access to Grafana as an admin user, allowing us to exploit this vulnerability.

I used this exploit to gain access:

- [Nollium CVE-2024-9264 Exploit](https://github.com/nollium/CVE-2024-9264)

The exploit cannot run a typical reverse shell, so another method is needed to gain access.

After some research, I found that environment variables contain valuable information, including `GF_SECURITY_ADMIN_USER` and `GF_SECURITY_ADMIN_PASSWORD`, which are credentials for the `Enzo` user.

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 125750.png" width="700"
    alt="Environment variables with credentials">
</p>

So we login via SSH with the credentials

## 4. Privilege Escalation

After gaining access and reading the user flag, we look for privilege escalation vectors.

Initial enumeration with `sudo -l` yields nothing, so we run `linpeas` for deeper analysis.

`linpeas` finds an interesting file: `/opt/crontabs/crontab.db`, recently modified. We inspect it.

<p align="center">
    <img src="/assets/img/writeupImgs/planning/image.png" width="700"
    alt="crontab.db file">
</p>

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 131245.png" width="700"
    alt="crontab.db content">
</p>

The file contains a password, likely for the `root` user, but it does not work for direct login. We look for other services where this password might be valid.

Earlier, we found a service running on localhost port 8000. We redirect the port to our machine and try there.

```bash
ssh -L 8000:localhost:8000 enzo@10.10.11.68
```

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 131428.png" width="700"
    alt="Login to port 8000 service">
</p>

The password works!

We now have access to a web interface controlling cron jobs as root. We use it to run a Python server and download the root flag.

<p align="center">
    <img src="/assets/img/writeupImgs/planning/Captura de pantalla 2025-06-05 132007.png" width="700"
    alt="Root flag obtained">
</p>

Done!
