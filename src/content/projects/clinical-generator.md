---
title: "Clinical Discharge Summary Generator"
subtitle: "A draft with a paper trail"
category: "Document processing"
role: "Developer of a prototype for clinician-reviewed discharge drafts."
question: "What should a draft leave unresolved?"
description: "An outstanding investigation can disappear inside an otherwise fluent discharge summary."
order: 3
---

## The problem

An outstanding investigation can disappear inside an otherwise fluent discharge summary.

## My contribution

I built a pipeline for PDF text extraction, cached OCR fallback, structured fields, pending results and conflict traces.

## A technical decision

The executor preserves unknown fields and records tool errors, giving a reviewer a route back to the extraction step.

## Result and limits

This prototype produces drafts for clinician review. A dedicated review interface is proposed. The example on this site is fictional.

