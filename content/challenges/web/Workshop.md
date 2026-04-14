---
title: "Workshop"
date: 2026-04-14T12:00:00
draft: false
owner: "web_figueron"
permissions: "-rwxr-xr-x"
filesize: "24KB"
icon: "terminal"
type: "file"
tags: ["web", "medium", "jku", "type-juggling"]
---

# Intro

This was a challenge, that @astharot and I solved together, from Pàlcam CyberGames 2026 created by @d3bo. It involved a PHP 7.4 REST API protected by JWT authentication. To get the flag, we needed to chain two vulnerabilities: a **JKU Header Injection** to forge valid JWT tokens, and a **PHP Type Juggling** bypass to escalate privileges to admin.

# First steps

Visiting the API root at {{<inlineCode>}}http://173.212.252.46:1911/{{</inlineCode>}} shows us the available endpoints:

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/api_root.png" width="700"
    alt="API root showing available endpoints">
</p>

The challenge description tells us we have demo credentials, so we start by logging in:

```bash
curl -s http://173.212.252.46:1911/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"demo"}'
```

This gives us a JWT token. Decoding it:

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_login.png" width="700"
    alt="Burp Suite showing login request and JWT response">
</p>

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/jwt_decoded.png" width="700"
    alt="Burp Suite showing login request and JWT response">
</p>

The algorithm is HS256. Trying to access {{<inlineCode>}}/private-area{{</inlineCode>}} with this token returns {{<inlineCode>}}{"error": "Access denied"}{{</inlineCode>}}, so we need to find a way to escalate.

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_access_denied.png" width="700"
    alt="Burp Suite showing Access denied on /private-area">
</p>

# The changelog hint

After poking around the different endpoints with the demo token, the interesting one is {{<inlineCode>}}/changelog{{</inlineCode>}}, with an interest log that says that **jku support** was recently added (which is a well-known JWT attack surface), so this is a strong hint that we can use it to forge tokens.

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/jku_supported.png" width="700"
    alt="Burp Suite showing Access denied on /private-area">
</p>

# JKU Header Injection

## Understanding the vulnerability

When a JWT header includes a {{<inlineCode>}}jku{{</inlineCode>}} (JWK Set URL) field, the server fetches the public key from that URL to verify the signature. If we can make the server fetch a JWKS from our own server, we can sign tokens with our own private key and the server will accept them.

## Finding the bypass

My first attempt was to set the {{<inlineCode>}}jku{{</inlineCode>}} to an external URL, but the server responded with:

```
{"error": "jku rejected: only URLs from http://127.0.0.1 are trusted"}
```

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_jku_rejected.png" width="700"
    alt="Burp Suite showing jku rejection error">
</p>

So there's an allowlist check. The thing is, this check is probably using {{<inlineCode>}}strpos(){{</inlineCode>}} instead of a strict comparison. This means we can bypass it using the HTTP userinfo syntax:

```
http://127.0.0.1:pass@yourip/keys.json
```

The {{<inlineCode>}}strpos(){{</inlineCode>}} check sees {{<inlineCode>}}http://127.0.0.1{{</inlineCode>}} in the URL and lets it through, but the HTTP client actually connects to {{<inlineCode>}}XXXXX.serveousercontent.com{{</inlineCode>}}, ignoring the part before the {{<inlineCode>}}@{{</inlineCode>}}.

## Forging the token with JWT Editor
 
Instead of writing a script from scratch, I used the **JWT Editor** extension in Burp Suite. This extension lets you generate RSA keys, build JWKS files, and sign forged tokens directly from the Repeater tab.
 
I generated a new RSA key pair from the JWT Editor Keys tab, and then exported the public key as a JWKS. I saved the {{<inlineCode>}}jwks.json{{</inlineCode>}} file locally.
 
<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_jwt_editor.png" width="700"
    alt="Burp Suite JWT Editor generating the RSA key and JWKS">
</p>

Then, I created a local file keys.json with that JWKS content:

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/keysFile.png" width="700"
    alt="JWKS file created with the public key from JWT Editor">
</p>
 
## Hosting the JWKS with serveo
 
To make the JWKS reachable from the target server, I hosted it locally and exposed it through [serveo](https://serveo.net/). First I started a simple HTTP server in the directory where I saved the {{<inlineCode>}}jwks.json{{</inlineCode>}} and then ran the serveo command to get a public URL:
 
<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/serveo_exposed.png" width="700"
    alt="serveo exposing the JWKS file to the internet">
</p>
 
With the JWKS hosted and the bypass URL ready, I forged a token from Burp's JWT Editor tab setting {{<inlineCode>}}"usr": "administrator"{{</inlineCode>}} and {{<inlineCode>}}"sub": "1"{{</inlineCode>}}, signed it with my RSA key, and sent it to {{<inlineCode>}}/inventory{{</inlineCode>}}. The server fetched my JWKS and accepted the signature, and returned the inventory data. 
 
<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_inventory_data.png" width="700"
    alt="Burp Suite showing inventory data with forged admin token">
</p>

Then I tried to access {{<inlineCode>}}/private-area{{</inlineCode>}} with the same token, but it returned {{<inlineCode>}}{"error": "Access denied"}{{</inlineCode>}}. The homepage said this needed special clearance so this was expected, but it meant there was another check we needed to bypass to get the flag.

<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_private_area_denied.png" width="700"
    alt="Burp Suite showing private area access denied">
</p>

# PHP Type Juggling

## Discovering the second vulnerability

After a lot of testing from different usernames, adding special categories to the json such as:

```json
{
  "usr": "administrator",
  "sub": "1",
  "role": "admin",
  "clearance": "special"
}
```

After trying more stuff that didn't work out, I noticed the server was running **PHP/7.4.33**. With the help of Gemini, I found that the server was vulnerable to a **PHP type juggling** bypass. In PHP 7.x, when comparing a boolean with a string using {{<inlineCode>}}=={{</inlineCode>}} (loose comparison), {{<inlineCode>}}true{{</inlineCode>}} equals any non-empty string:
 
```php
true == "admin"   // true in PHP 7.x
true === "admin"  // false (strict comparison)
```
 
This means that if we set {{<inlineCode>}}usr{{</inlineCode>}} to the boolean {{<inlineCode>}}true{{</inlineCode>}} in our JWT payload instead of the string {{<inlineCode>}}"admin"{{</inlineCode>}}, the loose comparison {{<inlineCode>}}$payload['usr'] == 'admin'{{</inlineCode>}} will evaluate to true and grant us access.


<p align="left">
    <img src="/assets/img/challengesImgs/Workshop/burp_flag.png" width="700"
    alt="Burp Suite showing 200 OK with the flag">
</p>


**Flag:** {{<inlineCode>}}SoterCTF{1fb24985e208058b28c708b2fe4ac251}{{</inlineCode>}}