# 22 · Remove an event

## Introduction

How do you remove just one event without losing the rest of your plans?

## Read the event name

Find Paint Night in the Zonzo library. Use the delete button on that card and read the title in the confirmation dialog. If you picked the wrong listing, choose Cancel. No change has been made yet.

## One card in storage

Each event has its own entry in Chrome’s local extension storage. Its source address identifies the record. That lets the interface remove one event even if two shows have similar titles.

## Wait for confirmation

The handler looks up the title for the question you see. It passes a deletion action to the confirmation dialog. Only a positive answer runs that action against the selected source address.

## What gets deleted

Choose Delete and the record goes away, including any bookmark or saved AI summary attached to it. Chrome tells the other open Zonzo views which entry changed. The original listing on the web stays where it was.

## Two events remain

Two sample events remain. If all you want to do is take something off your shortlist, toggle its bookmark instead. Deleting a card has no undo, though you can scan an available listing again.
