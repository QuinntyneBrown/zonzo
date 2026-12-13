# 16 · Retry missing summaries

## Introduction

You’ve got one summary and two gaps. Can Zonzo finish just the missing ones?

## Two events left

Open the library in Chrome and check the count on Summarize. This sample has three visible events and two still need summaries. If you only want to retry one, narrow the results first.

## Retry a smaller batch

The batch processor gets the matching events that still need work. It uses the original listing facts for each on-device prompt. A fresh model conversation keeps one event’s reply separate from the next.

## Select pending records

The key check is at the bottom. Every time the feed updates, it takes the visible matches and excludes records already marked processed. Both untouched listings and earlier failures are eligible when you select Summarize again.

## A second chance

Within a run, Zonzo gives an incorrectly formatted answer one chance to be corrected. If that fails too, the original card stays readable. You can try again later, and the rest of the batch can continue.

## All three processed

In this simulated run, both remaining replies passed validation. All three cards now show summaries, so the button disappears. If yours still shows a number, look for an unavailable badge on the remaining cards.
