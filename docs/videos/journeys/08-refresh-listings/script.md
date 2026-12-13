# 08 · Refresh listings

## Introduction

Jazz Night just moved from six to eight. What happens to your bookmark?

## A change of showtime

Here’s the original six o’clock show, already saved in Zonzo. Open the updated listing on blogTO in Chrome, click the extension in the toolbar and scan the page again.

## Refreshing a stored event

A scan writes the latest event facts into local storage. The important detail in this design is how Zonzo identifies an event. It uses the cleaned source address, so a change in showtime can still point to the same record.

## Match by source address

The repository builds a lookup of existing events. For each incoming address it finds the previous record and merges the new fields with the saved flag and bookmark time. A genuinely different address can create a separate card.

## What survives a refresh

The fresh scan replaces the old summary fields too. That prevents an earlier AI description from promising a six o’clock start. A late model reply from the old scan also has to pass a timestamp check before it can be written.

## A later start, still saved

Now Jazz Night shows eight, and the bookmark is still there. The same link gave us one updated card. Choose Summarize again if you want a new description based on the revised listing.
