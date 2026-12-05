---
title: "React 2048"
subtitle: "One move, four tiles"
category: "Game mechanics"
role: "Developer of a React implementation of 2048."
question: "Can a tile merge twice in one move?"
description: "Four adjacent twos expose a tiny rule with a visible effect on the board."
order: 6
---

## The problem

Four adjacent twos expose a tiny rule with a visible effect on the board.

## My contribution

I separated grid logic from rendering and implemented keyboard and swipe input.

## A technical decision

Each original tile may contribute to one merge per move. My grid tests check positions, score changes and legal moves in all four directions.

## Result and limits

Moving [2, 2, 2, 2] left produces [4, 4, empty, empty]. Newly formed fours stay put until the next turn.

