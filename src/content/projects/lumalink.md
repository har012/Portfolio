---
title: "LumaLink"
subtitle: "A file across the gap"
category: "Offline file transfer"
role: "Developer exploring optical and Wi-Fi Direct transfers on Android."
question: "How much of a file actually arrives?"
description: "A screen can display animated QR codes quickly even as the receiving phone struggles to reconstruct the file."
order: 4
---

## The problem

A screen can display animated QR codes quickly even as the receiving phone struggles to reconstruct the file.

## My contribution

I worked on animated QR transfer, recovery and hash verification, with an explicitly selected, QR-authorized Wi-Fi Direct mode.

## A technical decision

I measure recovered bytes and verify the finished file. This makes the optical limit visible before switching modes.

## Result and limits

In simulation, a 12,345-byte file recovered in 30 of 30 trials. A separate 2 MB simulation exhausted its symbol budget. Physical-device reliability and throughput remain unverified.

