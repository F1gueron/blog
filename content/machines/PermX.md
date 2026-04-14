---
layout: post
title: "Permx"
date: 2024-07-15T18:58:00
categories: [easy]
os: "linux"
tags: [CVE-2023-4220]
draft: false
owner: "rev_figueron"
permissions: "-rwxr-xr-x"
filesize: "24KB"
icon: "terminal"
type: "file"
---

<p>
    <a href="https://app.hackthebox.eu/machines/613">
        <img src="https://labs.hackthebox.com/storage/avatars/3ec233f1bf70b096a66f8a452e7cd52f.png" width="500"
        alt="Descripción">
    </a>
</p>

# Permx Writeup

## Table of Contents
1. [Service Enumeration](#1-service-enumeration)
2. [Web Recon](#2-web-recon)
3. [Lateral Movements](#3-lateral-movement)
4. [Privilege Escalation](#4-privilege-escalation)



## 1. Service Enumeration

As usual, we start with an Nmap scan to identify open ports and services.

We can see that there are two open ports: 22 and 80.

After looking a bit at the web at port 80 and not finding anything interesting, we decide to check for subdomains.


<p align="center">
    <img src="/assets/img/writeupImgs/permx/1_kPG-vqHHPPmhStyVeLo1Vw.webp" width="700"
    alt="Descripción">
</p>

## 2. Web Recon

At lms.permx.htb we find a login page hosted by Chamilo LMS. 

<p align="center">
    <img src="/assets/img/writeupImgs/permx/1_yUn0aOHIpWYmtTerQAki6g.webp" width="700"
    alt="Descripción">
</p>

We can try to find some default credentials to login, but this didn't work for me. After some time, I found [CVE-2023-4220](https://github.com/Ziad-Sakr/Chamilo-CVE-2023-4220-Exploit) which is a RFI with code execution that allows us to bypass the login page.

<p align="center">
    <img src="/assets/img/writeupImgs/permx/1_zRzdX7LTDjc0PcZGsz4YYA.webp" width="700"
    alt="Descripción">
</p>

Here we can see other reverse shells probably of other users that have exploited the vulnerability, so this is a good sign.

## 3. Lateral Movement

After getting a shell, we land as the user `www-data` and we can see that there is a user called `mtz` in the machine.
While looking for credentials or other type of information to get to the user `mtz`, we find a configuration file for the database that contains the password for the user `chamilo`.

<p align = "center">
    <img src="/assets/img/writeupImgs/permx/1_bEHcj5KwTeCeB-bNdyESRg.webp" width="700"
    alt="Descripción">
</p>

After diging a bit in the database, we find nothing, so we can try to use that password to login as the user `mtz` in the machine, and it works.

## 4. Privilege Escalation

When landing as `mtz`, after reading user.txt, we can see that `mtz` can run `sudo -l` without password.

<p align = "center">
    <img src="/assets/img/writeupImgs/permx/1_PR6uc4gbwr6SLn3ri1CYXA.webp" width="700"
    alt="Descripción">
</p>

Now, we just need a way of using acl.sh to escalate privileges. First, lets see what acl.sh does.

<p align = "center">
    <img src="/assets/img/writeupImgs/permx/1_EyUq65dwdHvkCJuWI5NrbA.webp" width="700"
    alt="Descripción">
</p>

This script is used to change permission of a file, so we can use it to change the permission of /etc/sudoers to give us sudo permissions.

We can achive this by creating a file and giving it a symbolic link to /etc/sudoers.

```bash
ln -s /etc/sudoers figueron
sudo /opt/acl.sh mtz rw /home/mtz/figueron
``` 

Now we can edit /etc/sudoers and add the following line to give us sudo permissions.

```bash
mtz ALL=(ALL) NOPASSWD: ALL
```

<p align = "center">
    <img src="/assets/img/writeupImgs/permx/1_heQymUPi-BqxBwC5ddIXvg.webp" width="700"
    alt="Descripción">
</p>

Done!!