---
title: "buffer_overflow_analysis.log"
date: 2024-03-20T14:00:00
draft: false
owner: "exploit_dev"
permissions: "-rwxr-xr-x"
filesize: "24KB"
icon: "terminal"
type: "file"
tags: heap
---

# Analysis Report

Se ha detectado una vulnerabilidad crítica en el buffer de memoria.

## Detalles técnicos

```c
char buffer[64];
gets(buffer); // Vulnerable
