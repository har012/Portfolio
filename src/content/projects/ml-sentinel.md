---
title: "ML Sentinel"
subtitle: "Looking again"
category: "Model monitoring"
role: "Developer of a monitoring framework for a synthetic milling-machine failure classifier."
question: "What can a changed prediction tell us?"
description: "A change in predicted risk gives an operator a reason to investigate. Outcomes arrive later, and only then can we count missed failures."
order: 2
---

## The problem

A change in predicted risk gives an operator a reason to investigate. Outcomes arrive later, and only then can we count missed failures.

## My contribution

I separated input drift, changes in predictions and delayed labels. A reviewer can inspect distributions and reopen incidents.

## A technical decision

I used separate data slices to fit a 96-tree random forest, select its threshold, establish a reference and evaluate its predictions.

## Result and limits

Across 2,000 held-out records, the saved evaluation detected 28 of 39 failures with eight false positives. In a separate stable-batch resampling experiment, the calibrated alert rule fired on one of 60 batches and the reference rule on nine.

